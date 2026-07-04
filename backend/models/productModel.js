const db = require('../config/db');

const Product = {
  create: (data, callback) => {
    const sql = 'INSERT INTO products SET ?';
    db.query(sql, data, callback);
  },
  findAll: (callback) => {
    const sql = 'SELECT * FROM products';
    db.query(sql, callback);
  },
  findById: (id, callback) => {
    const sql = 'SELECT * FROM products WHERE id = ?';
    db.query(sql, [id], callback);
  },
  update: (id, data, callback) => {
    const sql = 'UPDATE products SET ? WHERE id = ?';
    db.query(sql, [data, id], callback);
  },
  delete: (id, callback) => {
    const sql = 'DELETE FROM products WHERE id = ?';
    db.query(sql, [id], callback);
  }
};

module.exports = Product;
