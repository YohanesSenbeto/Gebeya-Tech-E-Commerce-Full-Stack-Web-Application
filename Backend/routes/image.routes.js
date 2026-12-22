const express = require('express');
const imageController = require('../controllers/image.controller');
const upload = require('../config/multer.config');
const { verifyToken, isAdmin } = require("../middlewares/auth.middleware");

const router = express.Router();

router.post('/api/uploadSingleImage', verifyToken, isAdmin, upload.single('image'), imageController.uploadSingleImage);
router.post('/api/uploadMultipleImages', verifyToken, isAdmin, upload.array('images',50), imageController.uploadMultipleImages);
router.get('/api/getAllImages', verifyToken, isAdmin, imageController.getAllImages);
//router.get('/api/getImageById/:id', imageController.getImageById);
router.delete('/api/DeleteImages/:id', verifyToken, isAdmin, imageController.deleteImageById);

module.exports = router;
