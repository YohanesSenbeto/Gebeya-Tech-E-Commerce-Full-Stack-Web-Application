const path = require("node:path");
const fs = require("node:fs/promises");
require("dotenv").config({ path: path.resolve(__dirname, "../.env.local") });

const mysql = require("mysql2/promise");
const { PrismaClient } = require("@prisma/client");

async function main() {
  if (!process.env.DATABASE_URL || !process.env.LEGACY_MYSQL_URL) {
    throw new Error("Set DATABASE_URL and LEGACY_MYSQL_URL in Frontend/.env.local");
  }

  const source = await mysql.createConnection(process.env.LEGACY_MYSQL_URL);
  const prisma = new PrismaClient();
  try {
    const [legacyUsers] = await source.query(`
      SELECT users.*, user_roles.user_role_id, user_roles.role_name
      FROM users
      LEFT JOIN user_roles ON users.user_id = user_roles.user_id
    `);
    const [legacyProducts] = await source.query(`
      SELECT products.*, categories.category_name AS category
      FROM products
      LEFT JOIN categories ON products.category_id = categories.category_id
    `);
    const [legacyOrders] = await source.query("SELECT * FROM orders");
    const [legacyItems] = await source.query("SELECT * FROM order_items");

    const usersByLegacyId = new Map();
    for (const legacy of legacyUsers) {
      const email = String(legacy.email).trim().toLowerCase();
      let user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        user = await prisma.user.create({
          data: {
            legacyId: Number(legacy.user_id),
            full_name: legacy.full_name,
            username: legacy.username,
            email,
            password: legacy.password,
            gender: legacy.gender || null,
            phone: legacy.phone || null,
            active_user: Number(legacy.active_user ?? 1),
            user_role_id: Number(legacy.user_role_id ?? 1),
            role_name: legacy.role_name || "customer",
            created_at: legacy.created_at ? new Date(legacy.created_at) : new Date(),
          },
        });
      }
      usersByLegacyId.set(Number(legacy.user_id), user.id);
    }

    const productsByLegacyId = new Map();
    for (const legacy of legacyProducts) {
      const legacyId = Number(legacy.product_id);
      let product = await prisma.product.findFirst({ where: { legacyId } });
      if (!product) {
        product = await prisma.product.create({
          data: {
            legacyId,
            product_name: legacy.product_name || "Unnamed product",
            description: legacy.description || "",
            category: legacy.category || "",
            image_url: legacy.image_url || "",
            price: Number(legacy.price || 0),
            stock: Number(legacy.stock || 0),
            status: legacy.status || "active",
            tags: legacy.tags || "",
            created_at: legacy.created_at ? new Date(legacy.created_at) : new Date(),
          },
        });
      }
      const legacyImage = String(legacy.image_url || "");
      const uploadMatch = legacyImage.match(/^\/?uploads\/([^/\\]+)$/i);
      if (uploadMatch) {
        const imagePath = path.resolve(__dirname, "../../Backend/uploads", uploadMatch[1]);
        try {
          const data = await fs.readFile(imagePath);
          const extension = path.extname(imagePath).toLowerCase();
          const mimeType = {
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".png": "image/png",
            ".webp": "image/webp",
            ".gif": "image/gif",
          }[extension];
          if (mimeType && data.length <= 4_000_000) {
            const image = await prisma.image.create({
              data: {
                productId: product.id,
                originalName: path.basename(imagePath),
                mimeType,
                data: data.toString("base64"),
              },
            });
            product = await prisma.product.update({
              where: { id: product.id },
              data: { image_url: `/api/images/${image.id}` },
            });
          }
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
        }
      }
      productsByLegacyId.set(legacyId, product);
    }

    const itemsByOrderId = new Map();
    for (const item of legacyItems) {
      const key = Number(item.order_id);
      const product = productsByLegacyId.get(Number(item.product_id));
      if (!itemsByOrderId.has(key)) itemsByOrderId.set(key, []);
      if (product) {
        itemsByOrderId.get(key).push({
          product_id: product.id,
          quantity: Number(item.quantity),
          price: Number(item.price || product.price),
        });
      }
    }

    for (const legacy of legacyOrders) {
      const legacyId = String(legacy.order_id);
      const idempotencyKey = `legacy-order:${legacyId}`;
      const exists = await prisma.order.findUnique({ where: { idempotencyKey } });
      if (exists) continue;
      const oldUserId = Number(legacy.user_id ?? legacy.customer_id);
      await prisma.order.create({
        data: {
          idempotencyKey,
          userId: usersByLegacyId.get(oldUserId) || null,
          total_amount: Number(legacy.total_amount || 0),
          status: legacy.status || "pending",
          order_items: itemsByOrderId.get(Number(legacy.order_id)) || [],
          created_at: legacy.created_at ? new Date(legacy.created_at) : new Date(),
        },
      });
    }

    console.log(
      `Imported users: ${usersByLegacyId.size}; products: ${productsByLegacyId.size}; orders: ${legacyOrders.length}`,
    );
  } finally {
    await source.end();
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("MySQL to MongoDB migration failed:", error);
  process.exitCode = 1;
});
