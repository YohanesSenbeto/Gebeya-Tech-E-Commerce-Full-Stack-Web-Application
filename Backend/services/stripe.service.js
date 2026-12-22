const Stripe = require("stripe");
const Order = require("../models/Order");
const { query } = require("../config/db.config");
require("dotenv").config();

const stripe = Stripe(process.env.STRIPE_KEY);

const createCheckoutSession = async (data) => {
    if (!Array.isArray(data.cartItems) || data.cartItems.length === 0) {
        throw new Error("Cart is empty");
    }

    const lineItems = [];
    const cartItems = [];

    for (const item of data.cartItems) {
        const productId = Number(item.product_id);
        const quantity = Number(item.quantity);
        if (!Number.isInteger(productId) || productId <= 0 ||
            !Number.isInteger(quantity) || quantity <= 0) {
            throw new Error("Invalid cart item");
        }

        const products = await query(
            "SELECT product_id, product_name, description, image_url, price, stock FROM products WHERE product_id = ?",
            [productId]
        );
        const product = products[0];
        if (!product) {
            throw new Error(`Unknown product: ${productId}`);
        }
        if (Number(product.stock) < quantity) {
            throw new Error(`Insufficient stock for product: ${productId}`);
        }

        const unitAmount = Math.round(Number(product.price) * 100);
        if (!Number.isInteger(unitAmount) || unitAmount < 0) {
            throw new Error("Invalid product price");
        }

        cartItems.push({
            product_id: product.product_id,
            qty: quantity,
        });
        lineItems.push({
            price_data: {
                currency: "usd",
                product_data: {
                    name: product.product_name,
                    images: product.image_url ? [product.image_url] : [],
                    description: product.description || undefined,
                    metadata: { id: String(product.product_id) },
                },
                unit_amount: unitAmount,
            },
            quantity,
        });
    }

    const customer = await stripe.customers.create({
        metadata: {
            userId: data.userId,
            cart: JSON.stringify(cartItems),
        },
    });

    const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        shipping_address_collection: {
            allowed_countries: ["US","ET"],
        },
        shipping_options: [
            {
                shipping_rate_data: {
                    type: "fixed_amount",
                    fixed_amount: {
                        amount: 0,
                        currency: "usd",
                    },
                    display_name: "Free shipping",
                    delivery_estimate: {
                        minimum: {
                            unit: "business_day",
                            value: 5,
                        },
                        maximum: {
                            unit: "business_day",
                            value: 7,
                        },
                    },
                },
            },
            {
                shipping_rate_data: {
                    type: "fixed_amount",
                    fixed_amount: {
                        amount: 1500,
                        currency: "usd",
                    },
                    display_name: "Next day air",
                    delivery_estimate: {
                        minimum: {
                            unit: "business_day",
                            value: 1,
                        },
                        maximum: {
                            unit: "business_day",
                            value: 1,
                        },
                    },
                },
            },
        ],
        phone_number_collection: {
            enabled: true,
        },
        line_items: lineItems,
        mode: "payment",
        customer: customer.id,
        success_url: `${process.env.CLIENT_URL}/checkout-success`,
        cancel_url: `${process.env.CLIENT_URL}/cart`,
    });

    return session;
};

const createOrder = async (customer, data) => {
    const items = JSON.parse(customer.metadata.cart);
    if (data.payment_status !== "paid") {
        return;
    }

    const products = items.map((item) => ({
        productId: item.product_id,
        quantity: item.qty,
    }));

    const orderData = {
        userId: customer.metadata.userId,
        customerId: data.customer,
        paymentIntentId: data.payment_intent,
        products,
        subtotal: data.amount_subtotal,
        total: data.amount_total,
        shipping: data.customer_details,
        payment_status: data.payment_status,
    };

    try {
        const savedOrder = await Order.findOneAndUpdate(
            { paymentIntentId: data.payment_intent },
            { $setOnInsert: orderData },
            { upsert: true, new: true }
        );
        console.log("Processed Order:", savedOrder);
    } catch (err) {
        console.log(err);
    }
};

const handleWebhook = async (req) => {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
        throw new Error("STRIPE_WEBHOOK_SECRET is not configured");
    }

    const signature = req.headers["stripe-signature"];
    let event;
    try {
        event = stripe.webhooks.constructEvent(
            req.body,
            signature,
            webhookSecret
        );
    } catch (err) {
        throw new Error(
            `Webhook signature verification failed: ${err.message}`
        );
    }

    const data = event.data.object;
    const eventType = event.type;

    if (eventType === "checkout.session.completed") {
        const customer = await stripe.customers.retrieve(data.customer);
        await createOrder(customer, data);
    }
};

module.exports = {
    createCheckoutSession,
    handleWebhook,
};
