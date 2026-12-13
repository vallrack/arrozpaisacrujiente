(function () {
  'use strict';

  const FALLBACK_DATA = {
    restaurant: {
      name: 'Arroz Paisa Crujiente',
      tagline: 'Arma tu pedido aquí en segundos y envíalo directo a nuestro WhatsApp oficial sin intermediarios ni recargos.',
      whatsapp: '573009982777',
      currency: 'COP',
      deliveryNote: 'El costo del domicilio se confirma según tu sector al recibir el pedido.'
    },
    promotions: [],
    categories: [
      { id: 'platos', name: 'Platos Fuertes' },
      { id: 'especiales', name: 'Especiales & Salchipapas' },
      { id: 'bebidas', name: 'Bebidas' }
    ],
    products: [
      {
        id: 'demo-1',
        name: 'Arroz Paisa - EXPRESS',
        description: 'Porción personal de nuestro arroz paisa tradicional con madurito, maicitos y chicharrón crujiente.',
        price: 18000,
        categoryId: 'platos',
        categoryName: 'Platos Fuertes',
        imageUrl: ''
      }
    ]
  };

  let menuData = FALLBACK_DATA;
  let activeCategory = 'ALL';
  let searchTerm = '';
  let cart = loadSavedCart();
  let spotlightProducts = [];
  let spotlightIdx = 0;
  let spotlightTimer = null;
  let modalProduct = null;
  let modalQty = 1;

  // DOM refs
  const scrollProgressEl = document.getElementById('scroll-progress');
  const topbarEl = document.getElementById('topbar');
  const brandNameEl = document.getElementById('brand-name');
  const heroTaglineEl = document.getElementById('hero-tagline');
  const heroSpotlightImgEl = document.getElementById('hero-spotlight-img');
  const heroSpotlightTagEl = document.getElementById('hero-spotlight-tag');
  const heroSpotlightCatEl = document.getElementById('hero-spotlight-cat');
  const heroSpotlightTitleEl = document.getElementById('hero-spotlight-title');
  const heroSpotlightPriceEl = document.getElementById('hero-spotlight-price');
  const heroSpotlightAddEl = document.getElementById('hero-spotlight-add');

  const footerDeliveryNoteEl = document.getElementById('footer-delivery-note');
  const footerYearEl = document.getElementById('footer-year');
  const categoryTabsEl = document.getElementById('category-tabs');
  const productsGridEl = document.getElementById('products-grid');
  const searchInputEl = document.getElementById('search-input');
  const promosSectionEl = document.getElementById('promos-section');
  const promosGridEl = document.getElementById('promos-grid');

  const cartCountBadgeEl = document.getElementById('cart-count-badge');
  const floatingCartBarEl = document.getElementById('floating-cart-bar');
  const floatingCartCountEl = document.getElementById('floating-cart-count');
  const floatingCartTotalEl = document.getElementById('floating-cart-total');
  const floatingWaBtnEl = document.getElementById('floating-wa-btn');

  const cartBackdropEl = document.getElementById('cart-backdrop');
  const cartDrawerEl = document.getElementById('cart-drawer');
  const openCartBtnEl = document.getElementById('open-cart-btn');
  const floatingOpenCartEl = document.getElementById('floating-open-cart');
  const closeCartBtnEl = document.getElementById('close-cart-btn');

  const productModalBackdropEl = document.getElementById('product-modal-backdrop');
  const closeModalBtnEl = document.getElementById('close-modal-btn');
  const modalProdMediaEl = document.getElementById('modal-prod-media');
  const modalProdCatEl = document.getElementById('modal-prod-cat');
  const modalProdTitleEl = document.getElementById('modal-prod-title');
  const modalProdDescEl = document.getElementById('modal-prod-desc');
  const modalProdPriceEl = document.getElementById('modal-prod-price');
  const modalQtyDecEl = document.getElementById('modal-qty-dec');
  const modalQtyValEl = document.getElementById('modal-qty-val');
  const modalQtyIncEl = document.getElementById('modal-qty-inc');
  const modalAddBtnEl = document.getElementById('modal-add-btn');
  const modalWaBtnEl = document.getElementById('modal-wa-btn');

  const cartEmptyEl = document.getElementById('cart-empty');
  const cartItemsListEl = document.getElementById('cart-items-list');
  const checkoutFormEl = document.getElementById('checkout-form');
  const drawerFooterEl = document.getElementById('drawer-footer');
  const drawerSubtotalEl = document.getElementById('drawer-subtotal');
  const drawerDeliveryHintEl = document.getElementById('drawer-delivery-hint');
  const sendWaBtnEl = document.getElementById('send-wa-btn');
  const clearCartBtnEl = document.getElementById('clear-cart-btn');
  const addressFieldEl = document.getElementById('address-field');
  const custNameEl = document.getElementById('cust-name');
  const custAddressEl = document.getElementById('cust-address');
  const custNotesEl = document.getElementById('cust-notes');
  const formErrorEl = document.getElementById('form-error');
  const toastEl = document.getElementById('toast');

  function formatCOP(val) {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0
    }).format(Number(val) || 0);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getCategoryEmoji(catName) {
    const c = (catName || '').toLowerCase();
    if (c.includes('cerveza')) return '🍺';
    if (c.includes('gaseosa') || c.includes('bebida') || c.includes('jugo')) return '🥤';
    if (c.includes('rápida') || c.includes('rapida') || c.includes('hamburg') || c.includes('salchi')) return '🍔';
    if (c.includes('fuerte') || c.includes('carne') || c.includes('pollo')) return '🍽️';
    return '🍚';
  }

  function getWaNumber() {
    return (menuData.restaurant && menuData.restaurant.whatsapp) || '573009982777';
  }

  function buildWaLink(text) {
    return `https://wa.me/${encodeURIComponent(getWaNumber())}?text=${encodeURIComponent(text)}`;
  }

  function loadSavedCart() {
    try {
      const raw = localStorage.getItem('apc_web_cart');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem('apc_web_cart', JSON.stringify(cart));
    } catch {}
  }

  function restoreCustomerFields() {
    try {
      const saved = JSON.parse(localStorage.getItem('apc_web_customer') || '{}');
      if (saved.name && custNameEl) custNameEl.value = saved.name;
      if (saved.address && custAddressEl) custAddressEl.value = saved.address;
    } catch {}
  }

  function saveCustomerFields() {
    try {
      localStorage.setItem('apc_web_customer', JSON.stringify({
        name: custNameEl ? custNameEl.value.trim() : '',
        address: custAddressEl ? custAddressEl.value.trim() : ''
      }));
    } catch {}
  }

  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 2200);
  }

  function bounceCartUI() {
    [openCartBtnEl, floatingCartBarEl].forEach(el => {
      if (!el) return;
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
    });
  }

  function updateStaticWaLinks() {
    const num = getWaNumber();
    const links = [
      { id: 'header-wa-btn', text: 'Hola, quiero hacer una consulta o pedido.' },
      { id: 'hero-wa-btn', text: 'Hola Arroz Paisa Crujiente, quiero hacer un pedido.' },
      { id: 'footer-wa-btn', text: 'Hola, quisiera hacer una consulta o pedido.' },
      { id: 'floating-wa-btn', text: 'Hola, quiero hacer un pedido.' }
    ];
    links.forEach(item => {
      const el = document.getElementById(item.id);
      if (el) {
        el.href = `https://wa.me/${encodeURIComponent(num)}?text=${encodeURIComponent(item.text)}`;
      }
    });
  }

  function startHeroSpotlight() {
    clearInterval(spotlightTimer);
    spotlightProducts = (menuData.products || []).filter(p => p.imageUrl && p.imageUrl.trim() !== '');
    if (spotlightProducts.length === 0) {
      if (heroSpotlightAddEl) heroSpotlightAddEl.classList.add('hidden');
      return;
    }

    const applySpotlight = (prod) => {
      if (!prod) return;
      if (heroSpotlightImgEl) {
        heroSpotlightImgEl.style.opacity = '0.4';
        setTimeout(() => {
          heroSpotlightImgEl.src = prod.imageUrl;
          heroSpotlightImgEl.alt = prod.name;
          heroSpotlightImgEl.style.opacity = '1';
        }, 160);
      }
      if (heroSpotlightTagEl) heroSpotlightTagEl.textContent = 'Recomendado';
      if (heroSpotlightCatEl) heroSpotlightCatEl.textContent = prod.categoryName || 'Carta';
      if (heroSpotlightTitleEl) heroSpotlightTitleEl.textContent = prod.name;
      if (heroSpotlightPriceEl) heroSpotlightPriceEl.textContent = formatCOP(prod.price);
      if (heroSpotlightAddEl) {
        heroSpotlightAddEl.classList.remove('hidden');
        heroSpotlightAddEl.onclick = () => addToCart(prod, 1);
      }
    };

    applySpotlight(spotlightProducts[0]);
    if (spotlightProducts.length > 1) {
      spotlightTimer = setInterval(() => {
        spotlightIdx = (spotlightIdx + 1) % spotlightProducts.length;
        applySpotlight(spotlightProducts[spotlightIdx]);
      }, 4200);
    }
  }

  function renderPromotions() {
    const promos = Array.isArray(menuData.promotions) ? menuData.promotions : [];
    if (promos.length === 0) {
      promosSectionEl.classList.add('hidden');
      return;
    }
    promosSectionEl.classList.remove('hidden');
    promosGridEl.innerHTML = promos.map(p => {
      const promoText = p.codigoCupon
        ? `Hola, quiero aplicar el cupón ${p.codigoCupon} (${p.nombre}) en mi pedido.`
        : `Hola, me interesa la promoción: ${p.nombre}.`;
      return `
        <div class="promo-card">
          <span class="promo-badge">${escapeHtml(p.badge || 'PROMO')}</span>
          <h4>${escapeHtml(p.nombre)}</h4>
          ${p.descripcion ? `<p>${escapeHtml(p.descripcion)}</p>` : ''}
          <a class="promo-wa-link" href="${buildWaLink(promoText)}" target="_blank" rel="noopener">
            <i class="fab fa-whatsapp"></i> Pedir con esta promo <i class="fas fa-arrow-right"></i>
          </a>
        </div>
      `;
    }).join('');
  }

  function renderCategoryTabs() {
    const categories = Array.isArray(menuData.categories) ? menuData.categories : [];
    const buttons = [
      `<button type="button" class="cat-tab ${activeCategory === 'ALL' ? 'active' : ''}" data-cat="ALL">Todos (${menuData.products.length})</button>`
    ];

    categories.forEach(cat => {
      const count = menuData.products.filter(p => p.categoryId === cat.id || p.categoryName === cat.name).length;
      if (count > 0) {
        const isActive = activeCategory === cat.id;
        buttons.push(
          `<button type="button" class="cat-tab ${isActive ? 'active' : ''}" data-cat="${escapeHtml(cat.id)}">${escapeHtml(cat.name)} (${count})</button>`
        );
      }
    });

    categoryTabsEl.innerHTML = buttons.join('');
    categoryTabsEl.querySelectorAll('.cat-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCategory = btn.getAttribute('data-cat') || 'ALL';
        renderCategoryTabs();
        renderProducts();
      });
    });
  }

  function getCartQty(productId) {
    const found = cart.find(i => i.id === productId);
    return found ? found.quantity : 0;
  }

  function addToCart(product, count = 1) {
    const existing = cart.find(i => i.id === product.id);
    if (existing) {
      existing.quantity += count;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: Number(product.price) || 0,
        quantity: count
      });
    }
    saveCart();
    renderProducts();
    renderCart();
    bounceCartUI();
    showToast(`✅ ${count > 1 ? count + 'x ' : ''}${product.name} agregado`);
  }

  function updateCartQty(productId, delta) {
    const idx = cart.findIndex(i => i.id === productId);
    if (idx === -1) return;
    cart[idx].quantity += delta;
    if (cart[idx].quantity <= 0) {
      cart.splice(idx, 1);
    }
    saveCart();
    renderProducts();
    renderCart();
    if (delta > 0) bounceCartUI();
  }

  function openProductModal(prod) {
    modalProduct = prod;
    modalQty = 1;
    const emoji = getCategoryEmoji(prod.categoryName);

    if (prod.imageUrl) {
      modalProdMediaEl.innerHTML = `<img src="${escapeHtml(prod.imageUrl)}" alt="${escapeHtml(prod.name)}" onerror="this.parentElement.innerHTML='<div class=\\'product-placeholder\\'>${emoji}<span>${escapeHtml(prod.categoryName || 'Carta')}</span></div>'" />`;
    } else {
      modalProdMediaEl.innerHTML = `<div class="product-placeholder">${emoji}<span>${escapeHtml(prod.categoryName || 'Carta')}</span></div>`;
    }

    modalProdCatEl.textContent = prod.categoryName || 'Carta';
    modalProdTitleEl.textContent = prod.name;
    modalProdDescEl.textContent = prod.description || 'Preparado al momento con ingredientes frescos.';
    updateModalQtyUI();

    productModalBackdropEl.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function updateModalQtyUI() {
    if (!modalProduct) return;
    modalQtyValEl.textContent = String(modalQty);
    modalProdPriceEl.textContent = formatCOP((Number(modalProduct.price) || 0) * modalQty);
    const singleMsg = `Hola, quiero pedir ${modalQty}x ${modalProduct.name} (${formatCOP((Number(modalProduct.price) || 0) * modalQty)}).`;
    modalWaBtnEl.href = buildWaLink(singleMsg);
  }

  function closeProductModal() {
    productModalBackdropEl.classList.add('hidden');
    if (!cartDrawerEl.classList.contains('open')) {
      document.body.style.overflow = '';
    }
    modalProduct = null;
  }

  function renderProducts() {
    const term = searchTerm.trim().toLowerCase();
    const list = (menuData.products || []).filter(p => {
      if (activeCategory !== 'ALL' && p.categoryId !== activeCategory) return false;
      if (term) {
        const nameMatch = (p.name || '').toLowerCase().includes(term);
        const descMatch = (p.description || '').toLowerCase().includes(term);
        const catMatch = (p.categoryName || '').toLowerCase().includes(term);
        return nameMatch || descMatch || catMatch;
      }
      return true;
    });

    if (list.length === 0) {
      productsGridEl.innerHTML = `
        <div class="loading-box">
          <div style="font-size:2.4rem;margin-bottom:8px;">🍽️</div>
          <p>No encontramos platos que coincidan con tu búsqueda.</p>
        </div>
      `;
      return;
    }

    productsGridEl.innerHTML = list.map((prod, idx) => {
      const qty = getCartQty(prod.id);
      const emoji = getCategoryEmoji(prod.categoryName);
      const quickMsg = `Hola, quiero pedir 1x ${prod.name} (${formatCOP(prod.price)}).`;
      const delayMs = Math.min(idx, 12) * 45;
      const imgHtml = prod.imageUrl
        ? `<img src="${escapeHtml(prod.imageUrl)}" alt="${escapeHtml(prod.name)}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=\\'product-placeholder\\'>${emoji}<span>${escapeHtml(prod.categoryName || 'Carta')}</span></div>'" />`
        : `<div class="product-placeholder">${emoji}<span>${escapeHtml(prod.categoryName || 'Carta')}</span></div>`;

      const actionHtml = qty > 0
        ? `
          <div class="qty-control">
            <button type="button" class="qty-btn" data-action="dec" data-id="${escapeHtml(prod.id)}" aria-label="Restar">−</button>
            <span class="qty-val">${qty}</span>
            <button type="button" class="qty-btn" data-action="inc" data-id="${escapeHtml(prod.id)}" aria-label="Sumar">+</button>
          </div>
        `
        : `
          <button type="button" class="btn-add-cart" data-action="add" data-id="${escapeHtml(prod.id)}">
            <i class="fas fa-plus"></i> Agregar
          </button>
        `;

      return `
        <article class="product-card" style="animation-delay:${delayMs}ms">
          <div class="product-img-wrap" data-quickview="${escapeHtml(prod.id)}">
            ${imgHtml}
            <span class="product-cat-badge">${escapeHtml(prod.categoryName || 'Carta')}</span>
            <span class="product-zoom-hint"><i class="fas fa-expand-alt"></i></span>
          </div>
          <div class="product-body">
            <h3 class="product-title" data-quickview="${escapeHtml(prod.id)}">${escapeHtml(prod.name)}</h3>
            <p class="product-desc">${escapeHtml(prod.description || 'Preparado al momento con ingredientes frescos.')}</p>
            <div class="product-price-row">
              <span class="product-price">${formatCOP(prod.price)}</span>
            </div>
            <div class="product-actions">
              ${actionHtml}
              <a href="${buildWaLink(quickMsg)}" target="_blank" rel="noopener" class="btn-direct-wa" title="Pedir directo por WhatsApp">
                <i class="fab fa-whatsapp"></i> Pedir
              </a>
            </div>
          </div>
        </article>
      `;
    }).join('');

    productsGridEl.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        const action = btn.getAttribute('data-action');
        const prod = menuData.products.find(p => p.id === id);
        if (!prod) return;
        if (action === 'add' || action === 'inc') addToCart(prod, 1);
        if (action === 'dec') updateCartQty(id, -1);
      });
    });

    productsGridEl.querySelectorAll('[data-quickview]').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-quickview');
        const prod = menuData.products.find(p => p.id === id);
        if (prod) openProductModal(prod);
      });
    });
  }

  function renderCart() {
    const totalQty = cart.reduce((acc, item) => acc + item.quantity, 0);
    const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

    cartCountBadgeEl.textContent = String(totalQty);
    floatingCartCountEl.textContent = `${totalQty} ${totalQty === 1 ? 'producto' : 'productos'}`;
    floatingCartTotalEl.textContent = formatCOP(subtotal);
    drawerSubtotalEl.textContent = formatCOP(subtotal);

    if (totalQty > 0) {
      floatingCartBarEl.classList.remove('hidden');
      floatingWaBtnEl.classList.add('hidden');
      cartEmptyEl.classList.add('hidden');
      checkoutFormEl.classList.remove('hidden');
      drawerFooterEl.classList.remove('hidden');
    } else {
      floatingCartBarEl.classList.add('hidden');
      floatingWaBtnEl.classList.remove('hidden');
      cartEmptyEl.classList.remove('hidden');
      checkoutFormEl.classList.add('hidden');
      drawerFooterEl.classList.add('hidden');
    }

    cartItemsListEl.innerHTML = cart.map(item => `
      <div class="cart-item">
        <div class="cart-item-info">
          <strong>${escapeHtml(item.name)}</strong>
          <span>${formatCOP(item.price * item.quantity)} (${formatCOP(item.price)} c/u)</span>
        </div>
        <div class="cart-item-controls">
          <button type="button" class="mini-btn" data-cart-act="dec" data-id="${escapeHtml(item.id)}">−</button>
          <span style="min-width:20px;text-align:center;font-weight:800;">${item.quantity}</span>
          <button type="button" class="mini-btn" data-cart-act="inc" data-id="${escapeHtml(item.id)}">+</button>
          <button type="button" class="mini-btn remove" data-cart-act="rem" data-id="${escapeHtml(item.id)}" title="Quitar">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </div>
    `).join('');

    cartItemsListEl.querySelectorAll('[data-cart-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const act = btn.getAttribute('data-cart-act');
        if (act === 'inc') updateCartQty(id, 1);
        if (act === 'dec') updateCartQty(id, -1);
        if (act === 'rem') {
          cart = cart.filter(i => i.id !== id);
          saveCart();
          renderProducts();
          renderCart();
        }
      });
    });
  }

  function openCart() {
    cartBackdropEl.classList.remove('hidden');
    cartDrawerEl.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    cartBackdropEl.classList.add('hidden');
    cartDrawerEl.classList.remove('open');
    if (productModalBackdropEl.classList.contains('hidden')) {
      document.body.style.overflow = '';
    }
  }

  function getSelectedRadio(name, fallback) {
    const el = document.querySelector(`input[name="${name}"]:checked`);
    return el ? el.value : fallback;
  }

  function updateAddressVisibility() {
    const modality = getSelectedRadio('modality', 'Domicilio');
    if (modality === 'Domicilio') {
      addressFieldEl.classList.remove('hidden');
      drawerDeliveryHintEl.classList.remove('hidden');
    } else {
      addressFieldEl.classList.add('hidden');
      drawerDeliveryHintEl.classList.add('hidden');
    }
  }

  function showFormError(msg) {
    formErrorEl.textContent = msg;
    formErrorEl.classList.remove('hidden');
  }

  function hideFormError() {
    formErrorEl.textContent = '';
    formErrorEl.classList.add('hidden');
  }

  function handleSendOrder() {
    hideFormError();

    if (cart.length === 0) {
      showFormError('Agrega al menos un producto antes de enviar el pedido.');
      return;
    }

    const modality = getSelectedRadio('modality', 'Domicilio');
    const payment = getSelectedRadio('payment', 'Efectivo');
    const name = custNameEl.value.trim();
    const address = custAddressEl.value.trim();
    const notes = custNotesEl.value.trim();

    if (!name) {
      showFormError('Por favor escribe tu nombre completo.');
      custNameEl.focus();
      return;
    }

    if (modality === 'Domicilio' && !address) {
      showFormError('Por favor escribe la dirección y barrio para el domicilio.');
      custAddressEl.focus();
      return;
    }

    saveCustomerFields();

    const subtotal = cart.reduce((acc, i) => acc + i.price * i.quantity, 0);
    const itemsLines = cart
      .map(i => `• ${i.quantity}x ${i.name} — ${formatCOP(i.price * i.quantity)}`)
      .join('\n');

    const lines = [
      '🛒 *PEDIDO WEB - ARROZ PAISA CRUJIENTE*',
      '',
      `👤 *Cliente:* ${name}`,
      `📍 *Modalidad:* ${modality}`,
      ...(modality === 'Domicilio' ? [`🏠 *Dirección:* ${address}`] : []),
      `💳 *Pago:* ${payment}`,
      '',
      '📋 *Productos:*',
      itemsLines,
      ...(notes ? ['', `📝 *Notas:* ${notes}`] : []),
      '',
      `💰 *Subtotal productos:* ${formatCOP(subtotal)}`
    ];

    if (modality === 'Domicilio') {
      lines.push('🛵 _Quedo atento al costo del domicilio y confirmación._');
    }

    const url = buildWaLink(lines.join('\n'));
    window.open(url, '_blank', 'noopener');
  }

  // Scroll listeners
  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollProgressEl && docHeight > 0) {
      scrollProgressEl.style.width = `${Math.min(100, (scrollTop / docHeight) * 100)}%`;
    }
    if (topbarEl) {
      topbarEl.classList.toggle('scrolled', scrollTop > 12);
    }
  }, { passive: true });

  // Event listeners
  if (searchInputEl) {
    searchInputEl.addEventListener('input', (e) => {
      searchTerm = e.target.value || '';
      renderProducts();
    });
  }

  if (openCartBtnEl) openCartBtnEl.addEventListener('click', openCart);
  if (floatingOpenCartEl) floatingOpenCartEl.addEventListener('click', openCart);
  if (closeCartBtnEl) closeCartBtnEl.addEventListener('click', closeCart);
  if (cartBackdropEl) cartBackdropEl.addEventListener('click', closeCart);

  if (closeModalBtnEl) closeModalBtnEl.addEventListener('click', closeProductModal);
  if (productModalBackdropEl) {
    productModalBackdropEl.addEventListener('click', (e) => {
      if (e.target === productModalBackdropEl) closeProductModal();
    });
  }
  if (modalQtyDecEl) {
    modalQtyDecEl.addEventListener('click', () => {
      if (modalQty > 1) { modalQty--; updateModalQtyUI(); }
    });
  }
  if (modalQtyIncEl) {
    modalQtyIncEl.addEventListener('click', () => {
      modalQty++; updateModalQtyUI();
    });
  }
  if (modalAddBtnEl) {
    modalAddBtnEl.addEventListener('click', () => {
      if (modalProduct) {
        addToCart(modalProduct, modalQty);
        closeProductModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeProductModal();
      closeCart();
    }
  });

  document.querySelectorAll('input[name="modality"]').forEach(radio => {
    radio.addEventListener('change', updateAddressVisibility);
  });

  if (sendWaBtnEl) sendWaBtnEl.addEventListener('click', handleSendOrder);

  if (clearCartBtnEl) {
    clearCartBtnEl.addEventListener('click', () => {
      cart = [];
      saveCart();
      renderProducts();
      renderCart();
      hideFormError();
    });
  }

  async function init() {
    if (footerYearEl) footerYearEl.textContent = String(new Date().getFullYear());
    restoreCustomerFields();
    updateAddressVisibility();

    try {
      const res = await fetch(`./menu-data.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.products)) {
          menuData = json;
        }
      }
    } catch (err) {
      console.warn('Usando datos de respaldo del menú:', err);
    }

    if (menuData.restaurant) {
      if (brandNameEl && menuData.restaurant.name) brandNameEl.textContent = menuData.restaurant.name;
      if (heroTaglineEl && menuData.restaurant.tagline) heroTaglineEl.textContent = menuData.restaurant.tagline;
      if (footerDeliveryNoteEl && menuData.restaurant.deliveryNote) footerDeliveryNoteEl.textContent = menuData.restaurant.deliveryNote;
    }

    updateStaticWaLinks();
    startHeroSpotlight();
    renderPromotions();
    renderCategoryTabs();
    renderProducts();
    renderCart();
  }

  init();
})();
