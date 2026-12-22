// Import the express module
const express = require("express");
// Call the router method from express to create the router
const router = express.Router();
// Import the login controller
const userController = require("../controllers/user.controller");
const { verifyToken, isAdmin } = require("../middlewares/auth.middleware");
// Create a route to handle the login request on post
router.get("/api/getAllUsers", verifyToken, isAdmin, userController.getAllUsers);
// Export the router
module.exports = router;