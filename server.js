const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.')); // Serve static files (HTML, CSS, JS, images)

// API Routes
app.get('/api/products', async (req, res) => {
  try {
    const data = await fs.readFile(path.join(__dirname, 'products.json'), 'utf8');
    const products = JSON.parse(data);
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: 'Failed to load products' });
  }
});

app.get('/api/cart', (req, res) => {
  // In-memory cart for simplicity (use database in production)
  res.json([]);
});

app.post('/api/cart', (req, res) => {
  // Add to cart logic
  console.log('Add to cart:', req.body);
  res.json({ success: true });
});

// New: Checkout endpoint
app.post('/api/checkout', async (req, res) => {
  try {
    const { cart, total, customer } = req.body;
    const orderId = Date.now();
    const order = {
      id: orderId,
      timestamp: new Date().toISOString(),
      customer: {
        name: customer?.name || 'Guest',
        email: customer?.email || '',
        address: customer?.address || '',
        phone: customer?.phone || ''
      },
      items: cart,
      subtotal: total,
      discount: cart.reduce((sum, item) => sum + ((item.price - item.discountedPrice) * item.quantity), 0),
      total: total,
      status: 'placed'
    };

    console.log(`🛒 NEW ORDER #${orderId}: ${customer?.name || 'Guest'} - ₹${total.toLocaleString('en-IN')}`);

    // Save to orders.json
    try {
      const ordersPath = path.join(__dirname, 'orders.json');
      let orders = [];
      try {
        const data = await fs.readFile(ordersPath, 'utf8');
        orders = JSON.parse(data);
      } catch (e) {
        // Create new file
      }
      orders.unshift(order); // Add to top (recent first)
      await fs.writeFile(ordersPath, JSON.stringify(orders, null, 2));
      console.log(`✅ Order ${orderId} saved. Total orders: ${orders.length}`);
    } catch (saveError) {
      console.warn('⚠️ Failed to save order:', saveError);
    }

    res.json({ 
      success: true, 
      orderId, 
      message: `Order #${orderId} confirmed! Thank you ${customer?.name || 'Customer'}.` 
    });
  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({ error: 'Checkout failed' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Frontend: http://localhost:${PORT}/index.html`);
});


