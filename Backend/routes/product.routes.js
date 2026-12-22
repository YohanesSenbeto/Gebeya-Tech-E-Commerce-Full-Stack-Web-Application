// productRoutes.js
const express = require("express");
const router = express.Router();
const productController = require("../controllers/product.controller");
const { verifyToken, isAdmin } = require("../middlewares/auth.middleware");
router.get("/api/search", productController.searchProducts);
router.get("/api/suggestions", productController.getSuggestions);
router.post("/api/addProducts", verifyToken, isAdmin, productController.addProducts);
router.get("/api/getAllProducts", productController.getAllProducts);
module.exports = router;
