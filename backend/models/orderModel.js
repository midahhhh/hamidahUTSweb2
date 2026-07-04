const db = require('../config/db');

const Order = {
  create: (orderData, callback) => {
    const sql = 'INSERT INTO orders SET ?';
    db.query(sql, orderData, callback);
  },
  createItem: (itemData, callback) => {
    const sql = 'INSERT INTO order_items SET ?';
    db.query(sql, itemData, callback);
  },
  findByUserId: (userId, callback) => {
    const sql = 'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC';
    db.query(sql, [userId], callback);
  },
  findAll: (callback) => {
    const sql = 'SELECT o.*, u.name as customer_email_name FROM orders o JOIN users u ON o.user_id = u.id ORDER BY o.created_at DESC';
    db.query(sql, callback);
  },
  findItemsByOrderId: (orderId, callback) => {
    const sql = `
      SELECT oi.*, p.name as product_name, p.image as product_image
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `;
    db.query(sql, [orderId], callback);
  }
};

module.exports = Order;
