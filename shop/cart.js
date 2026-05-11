// ============================================================
//  CART.JS — Shopping cart state & UI
// ============================================================

const Cart = (() => {
  let items = [];

  // ── State ─────────────────────────────────────────────────
  function getItems() { return [...items]; }
  function getCount() { return items.length; }
  function getTotal() { return items.reduce((sum, i) => sum + i.price, 0); }

  function add(product, categoryName) {
    // Allow duplicates (same item can be bought more than once)
    items.push({ ...product, categoryName, cartId: Date.now() + Math.random() });
    _save();
    _render();
    updateNavCount();
    Toast.show(`✅ Added "${product.name}" to cart`);
  }

  function remove(cartId) {
    items = items.filter(i => i.cartId !== cartId);
    _save();
    _render();
    updateNavCount();
  }

  function clear() {
    items = [];
    _save();
    _render();
    updateNavCount();
  }

  // ── Persistence (sessionStorage) ─────────────────────────
  function _save() {
    try { sessionStorage.setItem('vt_cart', JSON.stringify(items)); } catch(e) {}
  }
  function load() {
    try {
      const raw = sessionStorage.getItem('vt_cart');
      if (raw) items = JSON.parse(raw);
    } catch(e) {}
    _render();
    updateNavCount();
  }

  // ── Nav count ─────────────────────────────────────────────
  function updateNavCount() {
    const el = document.getElementById('cart-count');
    if (!el) return;
    el.textContent = getCount();
    el.style.display = getCount() === 0 ? 'none' : 'flex';
  }

  // ── Drawer render ─────────────────────────────────────────
  function _render() {
    const container = document.getElementById('cart-items');
    if (!container) return;

    if (items.length === 0) {
      container.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon">🛒</div>
          <p>Your cart is empty.<br>Add some items to get started!</p>
        </div>`;
      document.getElementById('checkout-btn').disabled = true;
      document.getElementById('cart-total-amount').textContent =
        SHOP_CONFIG.currency + '0.00';
      return;
    }

    document.getElementById('checkout-btn').disabled = false;
    document.getElementById('cart-total-amount').textContent =
      SHOP_CONFIG.currency + getTotal().toFixed(2);

    container.innerHTML = items.map(item => `
      <div class="cart-item">
        <img class="cart-item-img"
             src="${item.image || ''}"
             onerror="this.style.display='none'"
             alt="${item.name}">
        <div class="cart-item-info">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-cat">${item.categoryName}</div>
          <div class="cart-item-price">${SHOP_CONFIG.currency}${item.price.toFixed(2)}</div>
        </div>
        <button class="cart-item-remove" onclick="Cart.remove(${item.cartId})" title="Remove">✕</button>
      </div>
    `).join('');
  }

  // ── Drawer open/close ─────────────────────────────────────
  function openDrawer() {
    document.getElementById('cart-overlay').classList.add('open');
    document.getElementById('cart-drawer').classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeDrawer() {
    document.getElementById('cart-overlay').classList.remove('open');
    document.getElementById('cart-drawer').classList.remove('open');
    document.body.style.overflow = '';
  }

  return { getItems, getCount, getTotal, add, remove, clear, load, openDrawer, closeDrawer, updateNavCount };
})();