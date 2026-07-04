const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

const secret = process.env.JWT_SECRET || 'rahasia';

exports.register = (req, res) => {
  const { name, email, password } = req.body;
  
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Semua field wajib diisi' });
  }

  // Check if email already exists
  User.findByEmail(email, (err, existing) => {
    if (err) return res.status(500).json(err);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Email sudah terdaftar!' });
    }

    const hashed = bcrypt.hashSync(password, 10);
    const newUser = { name, email, password: hashed, role: 'customer' };

    User.create(newUser, (err, result) => {
      if (err) return res.status(500).json(err);
      res.json({ message: 'User registered successfully', userId: result.insertId });
    });
  });
};

exports.login = (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email dan password wajib diisi' });
  }

  User.findByEmail(email, (err, results) => {
    if (err) return res.status(500).json(err);
    if (results.length === 0) {
      return res.status(400).json({ message: 'Email tidak ditemukan!' });
    }

    const user = results[0];
    const match = bcrypt.compareSync(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Password salah!' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      secret,
      { expiresIn: '1d' }
    );

    res.json({
      message: 'Login sukses',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  });
};

exports.getAll = (req, res) => {
  User.findAll((err, users) => {
    if (err) return res.status(500).json(err);
    res.json(users);
  });
};

exports.getOne = (req, res) => {
  User.findById(req.params.id, (err, users) => {
    if (err) return res.status(500).json(err);
    if (users.length === 0) return res.status(404).json({ message: 'User not found' });
    res.json(users[0]);
  });
};

exports.update = (req, res) => {
  // Hash password if updated
  const data = { ...req.body };
  if (data.password) {
    data.password = bcrypt.hashSync(data.password, 10);
  }

  User.update(req.params.id, data, (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'User updated' });
  });
};

exports.remove = (req, res) => {
  User.delete(req.params.id, (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'User deleted' });
  });
};
