// Cart management
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let products = []; // Will be fetched from API later

// Get discounted price
function getDiscountedPrice(product) {
  if (product.discount && product.discount > 0) {
    return Math.round(product.price * (1 - product.discount / 100));
  }
  return product.price;
}

// Update cart count
function updateCartCount() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  document.getElementById('cart-count').textContent = count;
}

// Add to cart
function addToCart(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;

  const discountedPrice = getDiscountedPrice(product);
  const cartItem = { ...product, discountedPrice, quantity: 1 };

  const existing = cart.find(item => item.id === productId);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push(cartItem);
  }
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
}

// Fetch products from API
async function fetchProducts() {
  try {
    const response = await fetch('/api/products');
    products = await response.json();
    renderProducts(products);
  } catch (error) {
    console.error('Failed to fetch products:', error);
    // Fallback to static (INR prices, discounts)
    const staticProducts = [
      { id: 1, name: 'Roasted Almond', price: 1650, discount: 15, image: 'https://images.unsplash.com/photo-1585471987954-9d73303d87fc?w=400&h=300&fit=crop', description: 'Delicious roasted almond dark chocolate.' },
      { id: 2, name: 'Dark Chocolate', price: 1320, discount: 20, image: 'https://images.unsplash.com/photo-1577968897966-f58d12a664b3?w=400&h=300&fit=crop', description: 'Pure dark chocolate for health benefits.' },
      { id: 3, name: 'Milk Chocolate', price: 1080, discount: 15, image: 'https://images.unsplash.com/photo-1542787711-ce3bb6bd2c04?w=400&h=300&fit=crop', description: 'Creamy milk chocolate treat.' },
      { id: 4, name: 'Hazelnut Praline', price: 1900, discount: 20, image: 'https://images.unsplash.com/photo-1549876865-3dd959f586ee?w=400&h=300&fit=crop', description: 'Crunchy hazelnut praline filled chocolate.' }
    ];
    products = staticProducts;
    renderProducts(products);
  }
}

// Filter and search products
function filterProducts(productsList) {
  const typeFilter = document.getElementById('type-filter')?.value || '';
  const searchQuery = document.getElementById('search-input')?.value.toLowerCase() || '';

  return productsList.filter(product => {
    const matchesType = !typeFilter || product.type === typeFilter;
    const matchesSearch = !searchQuery || 
      product.name.toLowerCase().includes(searchQuery) || 
      product.description.toLowerCase().includes(searchQuery);
    return matchesType && matchesSearch;
  });
}

// Render products
function renderProducts(productsList) {
  const container = document.getElementById('products-container');
  if (!container) return;

  const filtered = filterProducts(productsList);
  container.innerHTML = filtered.map(product => {
    const discounted = getDiscountedPrice(product);
    const showDiscount = product.discount && product.discount > 0;
    return `
      <div class="product-card">
        <span class="type-badge">${product.type}</span>
        <img src="${product.image}" alt="${product.name}" loading="lazy">
        <h3>${product.name}</h3>
        <div class="price-group">
          ${showDiscount ? `<span class="original-price">₹${product.price.toLocaleString('en-IN')}</span>` : ''}
          <span class="price">₹${discounted.toLocaleString('en-IN')}</span>
          ${showDiscount ? `<span class="discount-tag">${product.discount}% off</span>` : ''}
        </div>
        <p>${product.description}</p>
        <button class="add-to-cart" data-id="${product.id}">Add to Cart</button>
      </div>
    `;
  }).join('');

  // Update results count
  const count = filtered.length;
  const resultsEl = document.querySelector('.shop-results-count');
  if (resultsEl) resultsEl.textContent = `${count} products`;

  // Add event listeners
  document.querySelectorAll('.add-to-cart').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const productId = parseInt(e.target.dataset.id);
      addToCart(productId);
    });
  });
}

// Filter event listeners
function initFilters() {
  const typeFilter = document.getElementById('type-filter');
  const searchInput = document.getElementById('search-input');
  const clearBtn = document.getElementById('clear-filters');

  if (typeFilter) {
    typeFilter.addEventListener('change', () => renderProducts(products));
  }
  if (searchInput) {
    searchInput.addEventListener('input', () => renderProducts(products));
  }
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (typeFilter) typeFilter.value = '';
      if (searchInput) searchInput.value = '';
      renderProducts(products);
    });
  }
}

// Toggle cart modal
function toggleCart() {
  let modal = document.getElementById('cart-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'cart-modal';
    modal.className = 'cart-modal';
    modal.innerHTML = `
      <div class="cart-modal-content">
        <h2>Shopping Cart</h2>
        <div id="cart-items"></div>
        <p id="cart-total">Total: ₹0</p>
        
        <!-- Checkout Form -->
        <form id="checkout-form" style="display:none;">
          <h3>Shipping Details</h3>
          <div class="form-group">
            <label for="customer-name">Full Name *</label>
            <input type="text" id="customer-name" required>
          </div>
          <div class="form-group">
            <label for="customer-email">Email *</label>
            <input type="email" id="customer-email" required>
          </div>
          <div class="form-group">
            <label for="customer-address">Delivery Address *</label>
            <textarea id="customer-address" rows="3" required></textarea>
          </div>
          <div class="form-group">
            <label for="customer-phone">Phone (optional)</label>
            <input type="tel" id="customer-phone">
          </div>
        </form>
        
        <button class="checkout-btn" id="proceed-checkout-btn" style="display:none;">Proceed to Checkout</button>
        <button class="close-btn" onclick="toggleCart()">Close</button>
      </div>
    `;
    document.body.appendChild(modal);
  }
  modal.style.display = modal.style.display === 'flex' ? 'none' : 'flex';
  if (modal.style.display === 'flex') renderCart();
}

// Render cart items
function renderCart() {
  const itemsEl = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');
  const checkoutBtn = document.getElementById('proceed-checkout-btn');
  const checkoutForm = document.getElementById('checkout-form');
  if (!itemsEl || !totalEl || !checkoutBtn || !checkoutForm) return;

  if (cart.length === 0) {
    itemsEl.innerHTML = '<p>Your cart is empty</p>';
    totalEl.textContent = 'Total: ₹0';
    checkoutBtn.style.display = 'none';
    checkoutForm.style.display = 'none';
    return;
  }

  itemsEl.innerHTML = cart.map(item => {
    const lineTotal = item.discountedPrice * item.quantity;
    const showDiscount = item.discount && item.discount > 0;
    return `
      <div class="cart-item">
        <span>${item.name} x${item.quantity}</span>
        <div>
          ${showDiscount ? `<span class="original-price small">₹${(item.price * item.quantity).toLocaleString('en-IN')} </span>` : ''}
          <span>₹${lineTotal.toLocaleString('en-IN')}</span>
          ${showDiscount ? `<span class="discount-tag small">${item.discount}% off</span>` : ''}
        </div>
      </div>
    `;
  }).join('');

  const total = cart.reduce((sum, item) => sum + (item.discountedPrice * item.quantity), 0);
  totalEl.textContent = `Total: ₹${total.toLocaleString('en-IN')}`;
  checkoutBtn.textContent = `Proceed to Checkout - ₹${total.toLocaleString('en-IN')}`;
  checkoutBtn.style.display = 'block';
  checkoutForm.style.display = 'block';
  checkoutBtn.onclick = () => {
    const proceedBtn = document.getElementById('proceed-checkout-btn');
    proceedBtn.textContent = 'Place Order';
    proceedBtn.onclick = performCheckout;
  };
}

// Show checkout form step
function showCheckoutForm() {
  const form = document.getElementById('checkout-form');
  const proceedBtn = document.getElementById('proceed-checkout-btn');
  form.scrollIntoView({ behavior: 'smooth' });
}

// Perform checkout with form data
async function performCheckout() {
  const form = document.getElementById('checkout-form');
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const formData = {
    name: document.getElementById('customer-name').value,
    email: document.getElementById('customer-email').value,
    address: document.getElementById('customer-address').value,
    phone: document.getElementById('customer-phone').value || ''
  };

  if (cart.length === 0) return;

  try {
    const total = cart.reduce((sum, item) => sum + (item.discountedPrice * item.quantity), 0);
    const response = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cart, total, customer: formData })
    });

    if (response.ok) {
      showSuccessToast(`Order placed successfully! Thank you ${formData.name}. Delivery to ${formData.address.substring(0,30)}...`);
      cart = [];
      localStorage.removeItem('cart');
      updateCartCount();
      toggleCart();
    } else {
      alert('Checkout failed. Please try again.');
    }
  } catch (error) {
    console.error('Checkout error:', error);
    alert('Checkout failed. Please check if server is running.');
  }
}

// Checkout function (legacy - kept for now)
async function checkout() {
  performCheckout();
}
  if (cart.length === 0) return;

  try {
    const total = cart.reduce((sum, item) => sum + (item.discountedPrice * item.quantity), 0);
    const response = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cart, total })
    });

    if (response.ok) {
      showSuccessToast('Order placed successfully with discounts applied! Thank you for your purchase.');
      cart = [];
      localStorage.removeItem('cart');
      updateCartCount();
      toggleCart(); // Close modal
    } else {
      alert('Checkout failed. Please try again.');
    }
  } catch (error) {
    console.error('Checkout error:', error);
    alert('Checkout failed. Please check if server is running.');
  }
}

// Show success toast
function showSuccessToast(message) {
  let toast = document.getElementById('success-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'success-toast';
    toast.className = 'success-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.style.opacity = '1';
  toast.style.transform = 'translateY(0)';
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-20px)';
  }, 3000);
}

// Init
// Mobile menu toggle
function initMobileMenu() {
  const toggle = document.getElementById('mobile-menu-toggle');
  const nav = document.getElementById('main-nav');
  
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    const isExpanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', !isExpanded);
    nav.classList.toggle('nav-open');
    
    // Overlay
    let overlay = document.getElementById('nav-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'nav-overlay';
      overlay.className = 'nav-overlay';
      document.body.appendChild(overlay);
    }
    overlay.classList.toggle('active');
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  await fetchProducts();
  updateCartCount();
  initFilters();
  initMobileMenu();

  // Cart toggle
  document.querySelector('.cart-toggle')?.addEventListener('click', toggleCart);
});

