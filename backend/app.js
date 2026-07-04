require('dotenv').config();
const express = require('express');
const cors = require('cors');
const app = express();

// Middleware
app.use(cors()); // Allow all cross-origin requests for local testing and deployment
app.use(express.json());

// Routes
const userRoutes = require('./routes/userRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');

app.use('/api', userRoutes);
app.use('/api', productRoutes);
app.use('/api', orderRoutes);

// Base route for health check
app.get('/', (req, res) => {
  res.json({ message: 'Crasco Shop API is running successfully!' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
