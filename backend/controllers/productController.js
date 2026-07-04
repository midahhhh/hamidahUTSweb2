const Product = require('../models/productModel');

exports.getAllProducts = (req, res) => {
  Product.findAll((err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
};

exports.getProductById = (req, res) => {
  Product.findById(req.params.id, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0) return res.status(404).json({ message: 'Produk tidak ditemukan' });
    res.json(results[0]);
  });
};

exports.createProduct = (req, res) => {
  const { name, price, image, description, stock, category } = req.body;
  
  if (!name || !price || !image) {
    return res.status(400).json({ message: 'Nama, Harga, dan Gambar wajib diisi' });
  }

  const newProduct = {
    name,
    price: parseInt(price),
    image,
    description: description || '',
    stock: stock ? parseInt(stock) : 0,
    category: category || 'MAN'
  };

  Product.create(newProduct, (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ message: 'Produk berhasil ditambahkan', productId: result.insertId });
  });
};

exports.updateProduct = (req, res) => {
  const { name, price, image, description, stock, category } = req.body;
  
  const updatedData = {};
  if (name !== undefined) updatedData.name = name;
  if (price !== undefined) updatedData.price = parseInt(price);
  if (image !== undefined) updatedData.image = image;
  if (description !== undefined) updatedData.description = description;
  if (stock !== undefined) updatedData.stock = parseInt(stock);
  if (category !== undefined) updatedData.category = category;

  Product.update(req.params.id, updatedData, (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Produk berhasil diupdate' });
  });
};

exports.deleteProduct = (req, res) => {
  Product.delete(req.params.id, (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Produk berhasil dihapus' });
  });
};
