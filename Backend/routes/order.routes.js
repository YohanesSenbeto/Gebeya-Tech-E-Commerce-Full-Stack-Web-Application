// Import the express module
const express = require("express");
// Call the router method from express to create the router
const router = express.Router();
// Import the login controller
const orderControllers = require("../controllers/order.controller");
const { verifyToken, isAdmin } = require("../middlewares/auth.middleware");
// Create a route to handle the login request on post
router.post("/api/order", verifyToken, orderControllers.addOrder);
router.post("/api/getAllOrders", verifyToken, isAdmin, orderControllers.getAllOrders);
// Export the router
module.exports = router;
