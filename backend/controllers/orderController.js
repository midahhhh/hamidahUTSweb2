const db = require('../config/db');
const Order = require('../models/orderModel');

// Promise wrapper for database queries to allow clean async/await
const queryAsync = (sql, params) => {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
};

exports.checkout = async (req, res) => {
  const { cust_name, cust_address, cust_phone, items } = req.body;
  const userId = req.user.id; // From protect middleware

  if (!cust_name || !cust_address || !cust_phone || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Data checkout tidak lengkap' });
  }

  const orderId = 'TX-' + Date.now();
  
  try {
    let total_price = 0;
    const processedItems = [];

    // 1. Validate products and calculate total price
    for (const item of items) {
      const productId = item.id || item.product_id;
      const qty = parseInt(item.qty || item.quantity || 1);

      const products = await queryAsync('SELECT * FROM products WHERE id = ?', [productId]);
      if (products.length === 0) {
        return res.status(404).json({ message: `Produk dengan ID ${productId} tidak ditemukan` });
      }

      const product = products[0];
      if (product.stock < qty) {
        return res.status(400).json({ message: `Stok produk ${product.name} tidak mencukupi (Tersedia: ${product.stock}, Diminta: ${qty})` });
      }

      const itemTotal = product.price * qty;
      total_price += itemTotal;

      processedItems.push({
        product_id: product.id,
        name: product.name,
        qty: qty,
        price: product.price,
        itemTotal: itemTotal
      });
    }

    // 2. Insert into orders table
    const orderData = {
      id: orderId,
      user_id: userId,
      cust_name,
      cust_address,
      cust_phone,
      total_price
    };
    await queryAsync('INSERT INTO orders SET ?', [orderData]);

    // 3. Insert order items and update product stocks
    for (const item of processedItems) {
      const orderItemData = {
        order_id: orderId,
        product_id: item.product_id,
        qty: item.qty,
        price: item.price
      };
      await queryAsync('INSERT INTO order_items SET ?', [orderItemData]);
      await queryAsync('UPDATE products SET stock = stock - ? WHERE id = ?', [item.qty, item.product_id]);
    }

    // 4. Generate WhatsApp notification link
    const ownerNumber = process.env.OWNER_WHATSAPP_NUMBER || '6281234567890';
    let detailBarangText = '';
    processedItems.forEach(item => {
      detailBarangText += `- ${item.name} (${item.qty}x) @ Rp ${item.price.toLocaleString('id-ID')}\n`;
    });

    const waText = `Halo Owner Crasco Shop, saya ingin melakukan pemesanan:\n\n` +
      `*ID Transaksi:* ${orderId}\n` +
      `*Nama Pembeli:* ${cust_name}\n` +
      `*Alamat:* ${cust_address}\n` +
      `*No HP:* ${cust_phone}\n\n` +
      `*Detail Barang:*\n${detailBarangText}\n` +
      `*Total Bayar:* Rp ${total_price.toLocaleString('id-ID')}\n\n` +
      `Mohon segera diproses ya. Terima kasih!`;

    const encodedText = encodeURIComponent(waText);
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${ownerNumber}&text=${encodedText}`;

    res.status(201).json({
      message: 'Checkout berhasil',
      orderId,
      totalPrice: total_price,
      whatsappUrl
    });

  } catch (error) {
    console.error('Checkout transaction error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan sistem saat checkout: ' + error.message });
  }
};

exports.getUserOrders = async (req, res) => {
  const userId = req.user.id;

  try {
    const orders = await queryAsync('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [userId]);
    
    // Fetch items for each order
    const ordersWithItems = [];
    for (const order of orders) {
      const items = await queryAsync(`
        SELECT oi.*, p.name as name, p.image as image
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = ?
      `, [order.id]);
      ordersWithItems.push({
        ...order,
        items
      });
    }

    res.json(ordersWithItems);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAllOrders = async (req, res) => {
  try {
    const sql = `
      SELECT o.*, u.name as customer_name, u.email as customer_email
      FROM orders o
      JOIN users u ON o.user_id = u.id
      ORDER BY o.created_at DESC
    `;
    const orders = await queryAsync(sql);
    
    const ordersWithItems = [];
    for (const order of orders) {
      const items = await queryAsync(`
        SELECT oi.*, p.name as name, p.image as image
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = ?
      `, [order.id]);
      ordersWithItems.push({
        ...order,
        items
      });
    }

    res.json(ordersWithItems);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
