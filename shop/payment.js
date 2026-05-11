// ============================================================
//  PAYMENT.JS — 3-Step Checkout: Info → Bitcoin Payment → Done
// ============================================================

const Payment = (() => {

  let _state = {
    orderId:   '',
    robloxId:  '',
    discordId: '',
    email:     '',
    items:     [],
    total:     0,
    btcAmount: null,   // calculated from live rate
    btcRate:   null,   // USD per 1 BTC
  };

  let _timerInterval  = null;
  let _timerDeadline  = null;

  // ── Generate Order ID ──────────────────────────────────────
  function _genOrderId() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let id = 'VT-';
    for (let i = 0; i < 8; i++) id += chars[Math.floor(Math.random() * chars.length)];
    return id;
  }

  // ── Open checkout — Step 1 ─────────────────────────────────
  function openCheckout() {
    const items = Cart.getItems();
    if (items.length === 0) return;
    _clearTimer();
    _state = {
      orderId:   _genOrderId(),
      robloxId:  '',
      discordId: '',
      email:     '',
      items,
      total:     Cart.getTotal(),
      btcAmount: null,
      btcRate:   null,
    };
    _renderStep1();
    Modal.open();
    Cart.closeDrawer();
  }

  // ─────────────────────────────────────────────────────────
  //  STEP 1 — Your Info
  // ─────────────────────────────────────────────────────────
  function _renderStep1() {
    _setModalContent(`
      <div class="modal co-modal">
        <button class="modal-close" onclick="Modal.close()">✕</button>
        ${_steps(1)}
        <div class="modal-header">
          <h3>Your Details</h3>
          <p>We need these to deliver your items after payment.</p>
        </div>
        <div class="modal-body">
          ${_orderSummaryHtml()}
          <div class="form-divider"></div>
          <div class="form-group">
            <label class="form-label" for="co-roblox">🎮 Roblox Username or ID <span class="req">*</span></label>
            <input class="form-input" id="co-roblox" type="text"
              placeholder="e.g. Builderman or 156" value="${_state.robloxId}">
          </div>
          <div class="form-group">
            <label class="form-label" for="co-discord">💬 Discord Username or ID <span class="req">*</span></label>
            <input class="form-input" id="co-discord" type="text"
              placeholder="e.g. username or 123456789012345678" value="${_state.discordId}">
          </div>
          <div class="form-group">
            <label class="form-label" for="co-email">📧 Email <span class="optional">(optional — for receipt)</span></label>
            <input class="form-input" id="co-email" type="email"
              placeholder="you@example.com" value="${_state.email}">
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="Modal.close()">Cancel</button>
          <button class="btn btn-primary btn-lg" onclick="Payment._nextToPayment()">
            Continue to Payment →
          </button>
        </div>
      </div>`);
  }

  // ─────────────────────────────────────────────────────────
  //  Validate step 1 → step 2
  // ─────────────────────────────────────────────────────────
  async function _nextToPayment() {
    const roblox  = document.getElementById('co-roblox')?.value.trim();
    const discord = document.getElementById('co-discord')?.value.trim();
    const email   = document.getElementById('co-email')?.value.trim();

    if (!roblox)  { _shake('co-roblox');  Toast.show('⚠️ Please enter your Roblox username or ID', 'error'); return; }
    if (!discord) { _shake('co-discord'); Toast.show('⚠️ Please enter your Discord username or ID', 'error'); return; }

    _state.robloxId  = roblox;
    _state.discordId = discord;
    _state.email     = email;

    await _renderStep2();
  }

  // ─────────────────────────────────────────────────────────
  //  STEP 2 — Bitcoin Payment
  // ─────────────────────────────────────────────────────────
  async function _renderStep2() {
    const method = SHOP_CONFIG.paymentMethod;

    if (method === 'stripe') {
      _renderStripeStep();
      return;
    }

    // Bitcoin — fetch live BTC price first
    _setModalContent(`
      <div class="modal co-modal">
        <button class="modal-close" onclick="Modal.close()">✕</button>
        ${_steps(2)}
        <div class="modal-body" style="text-align:center;padding:60px 28px">
          <div class="btc-loading-spinner"></div>
          <p style="color:var(--text2);margin-top:16px;font-size:0.9rem">Fetching live BTC rate…</p>
        </div>
      </div>`);
    Modal.open();

    const rate = await _fetchBtcRate();
    if (!rate) {
      _setModalContent(`
        <div class="modal co-modal">
          <button class="modal-close" onclick="Modal.close()">✕</button>
          ${_steps(2)}
          <div class="modal-body" style="text-align:center;padding:40px 28px">
            <div style="font-size:2.5rem;margin-bottom:12px">⚠️</div>
            <h3>Rate Fetch Failed</h3>
            <p style="margin:10px 0 20px">Could not get live BTC price. Please try again.</p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" onclick="Payment._backToInfo()">← Back</button>
            <button class="btn btn-primary" onclick="Payment._nextToPayment()">Retry</button>
          </div>
        </div>`);
      return;
    }

    _state.btcRate   = rate;
    _state.btcAmount = parseFloat((_state.total / rate).toFixed(8));

    // Start 30-minute countdown
    _timerDeadline = Date.now() + (SHOP_CONFIG.bitcoin.timeoutMinutes * 60 * 1000);

    const addr    = SHOP_CONFIG.bitcoin.address;
    const btcAmt  = _state.btcAmount;
    const orderId = _state.orderId;

    // BIP21 URI for QR code
    const btcUri  = `bitcoin:${addr}?amount=${btcAmt}&label=${encodeURIComponent(orderId)}`;
    const qrUrl   = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(btcUri)}&bgcolor=0f0f1a&color=a78bfa&margin=12`;

    _setModalContent(`
      <div class="modal co-modal btc-modal">
        <button class="modal-close" onclick="Modal.close()">✕</button>
        ${_steps(2)}

        <div class="modal-header">
          <h3>Pay with Bitcoin</h3>
          <p>Send the <strong>exact amount</strong> to the address below</p>
        </div>

        <div class="modal-body">

          <!-- Delivery row -->
          <div class="delivery-info-row" style="margin-bottom:16px">
            <div class="di-item">
              <span class="di-icon">🎮</span>
              <div><div class="di-label">Roblox</div><div class="di-val">${_state.robloxId}</div></div>
            </div>
            <div class="di-item">
              <span class="di-icon">💬</span>
              <div><div class="di-label">Discord</div><div class="di-val">${_state.discordId}</div></div>
            </div>
          </div>

          <!-- Timer -->
          <div class="btc-timer-bar">
            <span class="btc-timer-icon">⏱</span>
            <span style="font-size:0.82rem;color:var(--text2)">Time remaining:</span>
            <span class="btc-timer-val" id="btc-timer">--:--</span>
            <div class="btc-timer-track"><div class="btc-timer-fill" id="btc-timer-fill"></div></div>
          </div>

          <!-- QR + Amount block -->
          <div class="btc-pay-block">
            <div class="btc-qr-wrap">
              <img src="${qrUrl}" alt="Bitcoin QR" class="btc-qr-img" width="160" height="160"
                   onerror="this.parentElement.innerHTML='<div class=\\'btc-qr-fallback\\'>📷<br><small>QR unavailable</small></div>'">
              <div class="btc-qr-label">Scan with any Bitcoin wallet</div>
            </div>

            <div class="btc-details">
              <!-- BTC Amount -->
              <div class="btc-field">
                <div class="btc-field-label">Amount (BTC)</div>
                <div class="btc-field-row">
                  <span class="btc-field-val" id="btc-amount-val">${btcAmt}</span>
                  <button class="btc-copy-btn" onclick="Payment._copy('${btcAmt}', 'BTC amount')">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                    Copy
                  </button>
                </div>
                <div class="btc-field-sub">≈ ${SHOP_CONFIG.currency}${_state.total.toFixed(2)} · 1 BTC = ${SHOP_CONFIG.currency}${rate.toLocaleString()}</div>
              </div>

              <!-- Address -->
              <div class="btc-field">
                <div class="btc-field-label">Bitcoin Address</div>
                <div class="btc-field-row">
                  <span class="btc-field-val btc-addr-val" id="btc-addr-val">${addr}</span>
                  <button class="btc-copy-btn" onclick="Payment._copy('${addr}', 'BTC address')">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                    Copy
                  </button>
                </div>
              </div>

              <!-- Order ID -->
              <div class="btc-field">
                <div class="btc-field-label">Order ID (include in tx note if supported)</div>
                <div class="btc-field-row">
                  <span class="btc-field-val" style="font-family:monospace;color:var(--accent2)">${orderId}</span>
                  <button class="btc-copy-btn" onclick="Payment._copy('${orderId}', 'Order ID')">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                    Copy
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Warning -->
          <div class="btc-warning">
            <span class="btc-warning-icon">⚠️</span>
            <span>Send <strong>only Bitcoin (BTC)</strong> to this address. Do not send BEP-20, ERC-20, or any other network — funds sent on the wrong network will be lost.</span>
          </div>

          <!-- Open in wallet -->
          <a href="${btcUri}" class="btc-wallet-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            Open in Bitcoin Wallet App
          </a>

        </div>

        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="Payment._backToInfo()">← Back</button>
          <button class="btn btn-primary btn-lg" id="confirm-order-btn"
            onclick="Payment._confirmOrder()">
            ✓ I've Sent the BTC
          </button>
        </div>
      </div>`);

    _startTimer();
  }

  // ─────────────────────────────────────────────────────────
  //  Stripe step (unchanged)
  // ─────────────────────────────────────────────────────────
  function _renderStripeStep() {
    const links = [...new Map(
      _state.items.filter(i => i.stripeLink).map(i => [i.id, i])
    ).values()];

    const paymentBody = links.length > 0
      ? `<div class="payment-method-card stripe-card">
          <div class="pmc-header">
            <span class="pmc-icon">💳</span>
            <div>
              <div class="pmc-title">Stripe — Secure Card Payment</div>
              <div class="pmc-sub">Click below to open Stripe's secure page</div>
            </div>
          </div>
          <div class="stripe-links">
            ${links.map(i => `
              <a href="${i.stripeLink}" target="_blank" rel="noopener"
                 class="stripe-pay-btn" onclick="Payment._onStripeClick()">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
                Pay ${SHOP_CONFIG.currency}${i.price.toFixed(2)} — <strong>${i.name}</strong>
              </a>`).join('')}
          </div>
          <p class="pmc-note">Each button opens Stripe in a new tab. After paying, click <strong>Confirm Order</strong>.</p>
        </div>`
      : `<div class="payment-method-card warning-card">
          <span class="pmc-icon">⚠️</span>
          <p>No Stripe links configured. Add <code>stripeLink</code> to products in <code>config.js</code>.</p>
        </div>`;

    _setModalContent(`
      <div class="modal co-modal">
        <button class="modal-close" onclick="Modal.close()">✕</button>
        ${_steps(2)}
        <div class="modal-header">
          <h3>Complete Payment</h3>
          <p>Order <strong style="color:var(--accent2)">${_state.orderId}</strong> · ${SHOP_CONFIG.currency}${_state.total.toFixed(2)}</p>
        </div>
        <div class="modal-body">
          <div class="delivery-info-row">
            <div class="di-item"><span class="di-icon">🎮</span><div><div class="di-label">Roblox</div><div class="di-val">${_state.robloxId}</div></div></div>
            <div class="di-item"><span class="di-icon">💬</span><div><div class="di-label">Discord</div><div class="di-val">${_state.discordId}</div></div></div>
          </div>
          <div class="form-divider"></div>
          ${paymentBody}
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="Payment._backToInfo()">← Back</button>
          <button class="btn btn-primary btn-lg" id="confirm-order-btn" onclick="Payment._confirmOrder()">
            ✓ Confirm Order
          </button>
        </div>
      </div>`);
  }

  function _onStripeClick() {
    setTimeout(() => {
      const btn = document.getElementById('confirm-order-btn');
      if (btn) { btn.textContent = "✓ I've Paid — Confirm Order"; btn.style.background = 'var(--green)'; btn.style.color = '#000'; }
    }, 1200);
  }

  function _backToInfo() {
    _clearTimer();
    _renderStep1();
  }

  // ─────────────────────────────────────────────────────────
  //  Confirm order → webhook → step 3
  // ─────────────────────────────────────────────────────────
  async function _confirmOrder() {
    _clearTimer();
    const btn = document.getElementById('confirm-order-btn');
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>&nbsp;Confirming…'; }

    const result = await _sendToDiscord(_state);
    _renderStep3(result);
  }

  // ─────────────────────────────────────────────────────────
  //  STEP 3 — Confirmation
  // ─────────────────────────────────────────────────────────
  function _renderStep3(webhookResult) {
    const isBtc = SHOP_CONFIG.paymentMethod === 'bitcoin';
    const statusHtml = webhookResult.ok
      ? `<div class="webhook-status ok">✅ Order received by our team — we'll reach out on Discord soon.</div>`
      : `<div class="webhook-status warn">⚠️ Please DM us on Discord with your Order ID if you don't hear back.</div>`;

    _setModalContent(`
      <div class="modal co-modal">
        ${_steps(3)}
        <div class="modal-body" style="text-align:center;padding:28px 28px 20px">
          <div class="success-burst">🎉</div>
          <h3 style="font-size:1.8rem;margin-bottom:8px;letter-spacing:-0.02em">Order Confirmed!</h3>
          <p style="margin-bottom:24px;color:var(--text2)">
            Thanks <strong style="color:var(--text)">${_state.robloxId}</strong>! We've received your order.
          </p>
          <div class="confirm-order-id">
            <div class="confirm-order-id-label">Order ID</div>
            <div class="confirm-order-id-val">${_state.orderId}</div>
          </div>
          <div class="confirm-details">
            <div class="cd-row"><span>Items</span><span>${_state.items.length} item${_state.items.length !== 1 ? 's' : ''}</span></div>
            <div class="cd-row"><span>Total</span><span>${SHOP_CONFIG.currency}${_state.total.toFixed(2)}${isBtc && _state.btcAmount ? ` / ${_state.btcAmount} BTC` : ''}</span></div>
            <div class="cd-row"><span>Deliver to</span><span>${_state.robloxId}</span></div>
            <div class="cd-row"><span>Contact via</span><span>${_state.discordId}</span></div>
            ${isBtc ? `<div class="cd-row"><span>BTC Address</span><span style="font-family:monospace;font-size:0.75rem">${SHOP_CONFIG.bitcoin.address.slice(0,12)}…</span></div>` : ''}
          </div>
          ${statusHtml}
          <p style="font-size:0.78rem;color:var(--text3);margin-top:14px">
            Expected delivery: 1–6 hours after payment confirms on-chain.
          </p>
        </div>
        <div class="modal-footer" style="justify-content:center;padding-bottom:28px">
          <button class="btn btn-primary btn-lg" style="min-width:160px"
            onclick="Modal.close(); Cart.clear();">Done 🎮</button>
        </div>
      </div>`);

    Cart.clear();
  }

  // ─────────────────────────────────────────────────────────
  //  Live BTC Rate — fetches from CoinGecko (no API key needed)
  // ─────────────────────────────────────────────────────────
  async function _fetchBtcRate() {
    const endpoints = [
      // CoinGecko free API
      { url: 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd', parse: d => d?.bitcoin?.usd },
      // Coinbase fallback
      { url: 'https://api.coinbase.com/v2/prices/BTC-USD/spot', parse: d => parseFloat(d?.data?.amount) },
    ];
    for (const ep of endpoints) {
      try {
        const res  = await fetch(ep.url, { signal: AbortSignal.timeout(6000) });
        const data = await res.json();
        const rate = ep.parse(data);
        if (rate && rate > 0) return rate;
      } catch (e) {
        console.warn('[BTC] Rate fetch failed:', e);
      }
    }
    return null;
  }

  // ─────────────────────────────────────────────────────────
  //  Countdown timer
  // ─────────────────────────────────────────────────────────
  function _startTimer() {
    _clearTimer();
    const totalMs = _timerDeadline - Date.now();
    _timerInterval = setInterval(() => {
      const remaining = _timerDeadline - Date.now();
      const timerEl = document.getElementById('btc-timer');
      const fillEl  = document.getElementById('btc-timer-fill');
      if (!timerEl) { _clearTimer(); return; }

      if (remaining <= 0) {
        _clearTimer();
        timerEl.textContent = '00:00';
        timerEl.style.color = 'var(--red)';
        if (fillEl) fillEl.style.width = '0%';
        Toast.show('⏰ Payment window expired. Please restart checkout.', 'error');
        return;
      }

      const mins = Math.floor(remaining / 60000);
      const secs = Math.floor((remaining % 60000) / 1000);
      timerEl.textContent = `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;

      const pct = Math.min(100, (remaining / totalMs) * 100);
      if (fillEl) {
        fillEl.style.width = pct + '%';
        fillEl.style.background = pct > 50 ? 'var(--accent)' : pct > 20 ? 'var(--gold)' : 'var(--red)';
      }
      if (remaining < 5 * 60000) timerEl.style.color = 'var(--red)';
      else if (remaining < 10 * 60000) timerEl.style.color = 'var(--gold)';
      else timerEl.style.color = 'var(--green)';
    }, 1000);
  }

  function _clearTimer() {
    if (_timerInterval) { clearInterval(_timerInterval); _timerInterval = null; }
  }

  // ─────────────────────────────────────────────────────────
  //  Copy to clipboard
  // ─────────────────────────────────────────────────────────
  function _copy(text, label) {
    navigator.clipboard.writeText(text).then(() => {
      Toast.show(`📋 ${label} copied!`);
    }).catch(() => {
      // fallback for non-https
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      Toast.show(`📋 ${label} copied!`);
    });
  }

  // ─────────────────────────────────────────────────────────
  //  Discord webhook
  // ─────────────────────────────────────────────────────────
  async function _sendToDiscord({ orderId, robloxId, discordId, email, items, total, btcAmount, btcRate }) {
    const webhook = SHOP_CONFIG.discordWebhook;
    if (!webhook || webhook.includes('YOUR_WEBHOOK')) {
      console.warn('[Payment] Discord webhook not configured.');
      return { ok: false, reason: 'not_configured' };
    }
    const itemList = items.map(i =>
      `• **${i.name}** — ${SHOP_CONFIG.currency}${i.price.toFixed(2)} *(${i.categoryName})*`
    ).join('\n');
    const btcInfo = btcAmount
      ? `${btcAmount} BTC ≈ ${SHOP_CONFIG.currency}${total.toFixed(2)} (rate: $${btcRate?.toLocaleString()})`
      : `${SHOP_CONFIG.currency}${total.toFixed(2)}`;
    const payload = {
      username: SHOP_CONFIG.siteName + ' Orders',
      embeds: [{
        title: `₿ New BTC Order — ${orderId}`,
        color: 0xf7931a, // Bitcoin orange
        fields: [
          { name: '👤 Roblox',    value: robloxId  || '—', inline: true  },
          { name: '💬 Discord',   value: discordId || '—', inline: true  },
          { name: '📧 Email',     value: email      || '—', inline: true  },
          { name: '₿ Payment',   value: btcInfo,            inline: false },
          { name: '📍 BTC Address', value: `\`${SHOP_CONFIG.bitcoin?.address || '—'}\``, inline: false },
          { name: '📦 Items',    value: itemList,            inline: false },
          { name: '⏰ Time',     value: new Date().toUTCString(), inline: false },
        ],
        footer: { text: SHOP_CONFIG.siteName + ' · Bitcoin Payment' },
        color: 0xf7931a,
      }]
    };
    try {
      const res = await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return { ok: res.ok, status: res.status };
    } catch (err) {
      console.error('[Payment] Webhook error:', err);
      return { ok: false, reason: 'network_error' };
    }
  }

  // ─────────────────────────────────────────────────────────
  //  Helpers
  // ─────────────────────────────────────────────────────────
  function _setModalContent(html) {
    document.getElementById('modal-content').innerHTML = html;
  }

  function _steps(current) {
    const steps = [{ n:1, label:'Your Info' }, { n:2, label:'Payment' }, { n:3, label:'Done' }];
    return `<div class="step-indicator">${
      steps.map((s, i) => {
        const st = s.n < current ? 'done' : s.n === current ? 'active' : 'idle';
        const line = i < steps.length - 1
          ? `<div class="step-line${s.n < current ? ' done' : ''}"></div>` : '';
        return `<div class="step-item ${st}">
          <div class="step-dot">${s.n < current ? '✓' : s.n}</div>
          <div class="step-label">${s.label}</div>
        </div>${line}`;
      }).join('')
    }</div>`;
  }

  function _orderSummaryHtml() {
    const rows = _state.items.map(i => `
      <div class="order-summary-item">
        <span>${i.name} <small style="color:var(--text3)">(${i.categoryName})</small></span>
        <span>${SHOP_CONFIG.currency}${i.price.toFixed(2)}</span>
      </div>`).join('');
    return `
      <div class="order-mini-summary">
        <div class="oms-header">
          <span style="font-weight:600;font-size:0.85rem">Order Summary</span>
          <span style="color:var(--text3);font-size:0.8rem">${_state.items.length} item${_state.items.length !== 1 ? 's' : ''}</span>
        </div>
        <div class="order-summary-items">${rows}</div>
        <div class="order-total-row">
          <span>Total</span>
          <span>${SHOP_CONFIG.currency}${_state.total.toFixed(2)}</span>
        </div>
      </div>`;
  }

  function _shake(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.borderColor = 'var(--red)';
    el.classList.add('shake');
    el.addEventListener('animationend', () => { el.classList.remove('shake'); el.style.borderColor = ''; }, { once: true });
  }

  return { openCheckout, _nextToPayment, _backToInfo, _confirmOrder, _onStripeClick, _copy };
})();