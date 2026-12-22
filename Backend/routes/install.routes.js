// Import the express module
const express = require("express");
// Call the router method from express to create the router
const router = express.Router();
// Import the install controller
const installController = require("../controllers/install.controller");
const { verifyToken, isAdmin } = require("../middlewares/auth.middleware");
// Create a route to handle the install request on get
router.get("/install", verifyToken, isAdmin, installController.install);
// Export the router
module.exports = router;
