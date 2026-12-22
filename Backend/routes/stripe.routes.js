const express = require("express");
const stripeController = require("../controllers/stripe.controller");
const { verifyToken } = require("../middlewares/auth.middleware");

const router = express.Router();

router.post("/api/stripe/create-checkout-session", verifyToken, express.json(), stripeController.createCheckoutSession);

module.exports = router;
