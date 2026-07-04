const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { protect, isAdmin } = require('../middleware/authMiddleware');

router.post('/checkout', protect, orderController.checkout);
router.get('/orders', protect, orderController.getUserOrders);
router.get('/orders/all', protect, isAdmin, orderController.getAllOrders);

module.exports = router;
