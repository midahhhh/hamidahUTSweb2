const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { protect, isAdmin } = require('../middleware/authMiddleware');

router.get('/products', productController.getAllProducts);
router.get('/products/:id', productController.getProductById);

// Admin only endpoints for modifying products
router.post('/products', protect, isAdmin, productController.createProduct);
router.put('/products/:id', protect, isAdmin, productController.updateProduct);
router.delete('/products/:id', protect, isAdmin, productController.deleteProduct);

module.exports = router;
