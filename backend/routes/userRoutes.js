const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect, isAdmin } = require('../middleware/authMiddleware');

router.post('/register', userController.register);
router.post('/login', userController.login);

// Only admin can list, view, update, delete users via API
router.get('/users', protect, isAdmin, userController.getAll);
router.get('/users/:id', protect, isAdmin, userController.getOne);
router.put('/users/:id', protect, isAdmin, userController.update);
router.delete('/users/:id', protect, isAdmin, userController.remove);

module.exports = router;
