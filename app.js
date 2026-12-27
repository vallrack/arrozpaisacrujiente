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
  let sortBy = 'featured';
  let itemsPerPage = 8;
  let currentPage = 1;
  let viewMode = 'grid'; // 'grid' | 'list'
  let cart = loadSavedCart();
  let spotlightProducts = [];
  let spotlightIdx = 0;
  let spotlightTimer = null;
  let modalProduct = null;
  let modalQty = 1;
  let gpsCoords = null;
  const openNoteIds = new Set();

  // DOM refs
  const scrollProgressEl = document.getElementById('scroll-progress');
  const topbarEl = document.getElementById('topbar');
  const scrollTopBtnEl = document.getElementById('scroll-top-btn');
  const brandNameEl = document.getElementById('brand-name');
  const heroTaglineEl = document.getElementById('hero-tagline');
  const statProductsCountEl = document.getElementById('stat-products-count');
  const heroSpotlightImgEl = document.getElementById('hero-spotlight-img');
  const heroSpotlightTagEl = document.getElementById('hero-spotlight-tag');
  const heroSpotlightCatEl = document.getElementById('hero-spotlight-cat');
  const heroSpotlightTitleEl = document.getElementById('hero-spotlight-title');
  const heroSpotlightPriceEl = document.getElementById('hero-spotlight-price');
  const heroSpotlightAddEl = document.getElementById('hero-spotlight-add');
  const heroNextSlideEl = document.getElementById('hero-next-slide');
  const spotlightProgressBarEl = document.getElementById('spotlight-progress-bar');

  const featuredSectionEl = document.getElementById('destacados');
  const featuredRailEl = document.getElementById('featured-rail');
  const featuredPrevEl = document.getElementById('featured-prev');
  const featuredNextEl = document.getElementById('featured-next');
  const featuredSidePrevEl = document.getElementById('featured-side-prev');
  const featuredSideNextEl = document.getElementById('featured-side-next');
  let featuredAutoTimer = null;
  let featuredPaused = false;

  const footerDeliveryNoteEl = document.getElementById('footer-delivery-note');
  const footerYearEl = document.getElementById('footer-year');
  const heroVisitPillEl = document.getElementById('hero-visit-pill');
  const heroVisitCountEl = document.getElementById('hero-visit-count');
  const footerVisitCountEl = document.getElementById('footer-visit-count');

  const categoryTabsEl = document.getElementById('category-tabs');
  const catalogSectionEl = document.getElementById('carta');
  const catalogCountEl = document.getElementById('catalog-count');
  const sortSelectEl = document.getElementById('sort-select');
  const perPageSelectEl = document.getElementById('per-page-select');
  const viewGridBtnEl = document.getElementById('view-grid-btn');
  const viewListBtnEl = document.getElementById('view-list-btn');
  const productsGridEl = document.getElementById('products-grid');
  const paginationBarEl = document.getElementById('pagination-bar');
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
  const cartUpsellEl = document.getElementById('cart-upsell');
  const cartUpsellListEl = document.getElementById('cart-upsell-list');
  const checkoutFormEl = document.getElementById('checkout-form');
  const drawerFooterEl = document.getElementById('drawer-footer');
  const drawerSubtotalEl = document.getElementById('drawer-subtotal');
  const drawerDeliveryHintEl = document.getElementById('drawer-delivery-hint');
  const sendWaBtnEl = document.getElementById('send-wa-btn');
  const clearCartBtnEl = document.getElementById('clear-cart-btn');
  const addressFieldEl = document.getElementById('address-field');
  const gpsBtnEl = document.getElementById('gps-btn');
  const gpsBadgeEl = document.getElementById('gps-badge');
  const gpsClearBtnEl = document.getElementById('gps-clear-btn');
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
    if (c.includes('cerveza')) return '<i class="fas fa-beer-mug-empty" aria-hidden="true"></i>';
    if (c.includes('gaseosa') || c.includes('bebida') || c.includes('jugo')) return '<i class="fas fa-bottle-water" aria-hidden="true"></i>';
    if (c.includes('rápida') || c.includes('rapida') || c.includes('hamburg') || c.includes('salchi')) return '<i class="fas fa-burger" aria-hidden="true"></i>';
    if (c.includes('fuerte') || c.includes('carne') || c.includes('pollo')) return '<i class="fas fa-utensils" aria-hidden="true"></i>';
    return '<i class="fas fa-bowl-rice" aria-hidden="true"></i>';
  }

  function getAvailableSedes() {
    const list = Array.isArray(menuData.sedes) ? menuData.sedes.filter(s => s && s.nombre) : [];
    if (list.length > 0) return list;
    return [{
      id: 'principal',
      codigo: 'PRINCIPAL',
      nombre: 'Sede Principal',
      direccion: '',
      telefono: '',
      whatsapp: (menuData.restaurant && menuData.restaurant.whatsapp) || '573009982777',
      esPrincipal: true
    }];
  }

  // Siempre inicia vacío para que el cliente elija obligatoriamente su sede
  let selectedSedeId = '';

  function requiresSedeSelection() {
    return getAvailableSedes().length > 1;
  }

  function getSelectedSede() {
    const sedes = getAvailableSedes();
    if (sedes.length <= 1) return sedes[0] || null;
    if (selectedSedeId) {
      const found = sedes.find(s => s.id === selectedSedeId || s.codigo === selectedSedeId);
      if (found) return found;
    }
    return null;
  }

  function promptSelectSede(context) {
    const headerWrap = document.getElementById('header-sede-wrap');
    const headerSelect = document.getElementById('header-sede-select');
    const cartSelect = document.getElementById('cust-sede');
    const target = context === 'cart' && cartSelect ? cartSelect : headerSelect;
    const wrap = context === 'cart' ? cartSelect : headerWrap;

    if (context === 'cart') {
      showFormError('Por favor seleccione la sede donde desea realizar su pedido.');
    } else {
      showToast('Seleccione la sede antes de continuar con tu pedido');
    }

    if (wrap) {
      wrap.classList.remove('sede-required-alert');
      void wrap.offsetWidth;
      wrap.classList.add('sede-required-alert');
      setTimeout(() => wrap.classList.remove('sede-required-alert'), 1800);
    }

    if (target) {
      if (context !== 'cart') {
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch {}
      }
      setTimeout(() => {
        try { target.focus(); } catch {}
      }, context === 'cart' ? 50 : 280);
    }
  }

  function getWaNumber() {
    const sede = getSelectedSede();
    return (sede && sede.whatsapp) || (menuData.restaurant && menuData.restaurant.whatsapp) || '573009982777';
  }

  function renderSedeSelector() {
    const field = document.getElementById('sede-field');
    const select = document.getElementById('cust-sede');
    const meta = document.getElementById('sede-meta');
    const headerWrap = document.getElementById('header-sede-wrap');
    const headerSelect = document.getElementById('header-sede-select');

    const sedes = getAvailableSedes();
    if (sedes.length <= 1) {
      selectedSedeId = sedes[0] ? sedes[0].id : '';
      if (field) field.classList.add('hidden');
      if (headerWrap) headerWrap.classList.add('hidden');
      return;
    }

    const active = getSelectedSede();
    const optionsHtml =
      `<option value="" ${!active ? 'selected' : ''}>Seleccione la sede...</option>` +
      sedes
        .map(s => `<option value="${s.id}" ${active && active.id === s.id ? 'selected' : ''}>${s.nombre}${s.esPrincipal ? ' (Principal)' : ''}</option>`)
        .join('');
    const shortOptionsHtml =
      `<option value="" ${!active ? 'selected' : ''}>Seleccione sede...</option>` +
      sedes
        .map(s => `<option value="${s.id}" ${active && active.id === s.id ? 'selected' : ''}>${s.nombre}</option>`)
        .join('');

    const updateMeta = (sedeObj) => {
      if (!meta) return;
      if (!sedeObj) {
        meta.textContent = 'Obligatorio: elige la sede antes de enviar tu pedido.';
        meta.classList.add('sede-meta-required');
      } else {
        meta.textContent = sedeObj.direccion ? sedeObj.direccion : `WhatsApp directo: ${getWaNumber()}`;
        meta.classList.remove('sede-meta-required');
      }
    };

    const applySelection = (nextId) => {
      selectedSedeId = nextId;
      const updated = getSelectedSede();
      if (select && select.value !== nextId) select.value = nextId;
      if (headerSelect && headerSelect.value !== nextId) headerSelect.value = nextId;
      updateMeta(updated);
      hideFormError();
      updateStaticWaLinks();
      // Re-renderizar tarjetas y promociones para que sus enlaces de WhatsApp apunten a la sede elegida
      renderPromotions();
      renderProducts(false);
      if (updated) {
        showToast(`Sede seleccionada: ${updated.nombre}`);
      }
    };

    if (field && select) {
      select.innerHTML = optionsHtml;
      updateMeta(active);
      field.classList.remove('hidden');
      select.onchange = () => applySelection(select.value);
    }

    if (headerWrap && headerSelect) {
      headerSelect.innerHTML = shortOptionsHtml;
      headerWrap.classList.remove('hidden');
      headerSelect.onchange = () => applySelection(headerSelect.value);
    }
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

  function spawnFlyBadge(sourceEl, count) {
    if (!sourceEl || typeof sourceEl.getBoundingClientRect !== 'function') return;
    const rect = sourceEl.getBoundingClientRect();
    const badge = document.createElement('div');
    badge.className = 'fly-badge';
    badge.textContent = `+${count}`;
    badge.style.left = `${rect.left + rect.width / 2}px`;
    badge.style.top = `${rect.top}px`;
    document.body.appendChild(badge);
    setTimeout(() => badge.remove(), 780);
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
    const activeSede = getSelectedSede();
    const sedeSuffix = requiresSedeSelection() && activeSede ? ` (Sede: ${activeSede.nombre})` : '';
    const links = [
      { id: 'header-wa-btn', text: `Hola, quiero hacer una consulta o pedido.${sedeSuffix}` },
      { id: 'hero-wa-btn', text: `Hola Arroz Paisa Crujiente, quiero hacer un pedido.${sedeSuffix}` },
      { id: 'footer-wa-btn', text: `Hola, quisiera hacer una consulta o pedido.${sedeSuffix}` },
      { id: 'floating-wa-btn', text: `Hola, quiero hacer un pedido.${sedeSuffix}` }
    ];
    links.forEach(item => {
      const el = document.getElementById(item.id);
      if (el) {
        el.href = `https://wa.me/${encodeURIComponent(num)}?text=${encodeURIComponent(item.text)}`;
      }
    });
  }

  // Interceptar cualquier botón de WhatsApp directo si aún no se ha seleccionado sede
  document.addEventListener('click', (e) => {
    const link = e.target && e.target.closest ? e.target.closest('a[href^="https://wa.me/"]') : null;
    if (!link) return;
    if (requiresSedeSelection() && !getSelectedSede()) {
      e.preventDefault();
      e.stopPropagation();
      promptSelectSede('page');
    }
  }, true);

  function restartSpotlightBar() {
    if (!spotlightProgressBarEl) return;
    spotlightProgressBarEl.classList.remove('animating');
    void spotlightProgressBarEl.offsetWidth;
    spotlightProgressBarEl.classList.add('animating');
  }

  function applySpotlight(prod) {
    if (!prod) return;
    if (heroSpotlightImgEl) {
      heroSpotlightImgEl.style.opacity = '0.35';
      heroSpotlightImgEl.style.transform = 'scale(0.96)';
      setTimeout(() => {
        heroSpotlightImgEl.src = prod.imageUrl;
        heroSpotlightImgEl.alt = prod.name;
        heroSpotlightImgEl.style.opacity = '1';
        heroSpotlightImgEl.style.transform = 'scale(1)';
      }, 170);
    }
    if (heroSpotlightTagEl) heroSpotlightTagEl.textContent = `Favorito ${spotlightIdx + 1}/${spotlightProducts.length}`;
    if (heroSpotlightCatEl) heroSpotlightCatEl.textContent = prod.categoryName || 'Carta';
    if (heroSpotlightTitleEl) heroSpotlightTitleEl.textContent = prod.name;
    if (heroSpotlightPriceEl) heroSpotlightPriceEl.textContent = formatCOP(prod.price);
    if (heroSpotlightAddEl) {
      heroSpotlightAddEl.classList.remove('hidden');
      heroSpotlightAddEl.onclick = () => addToCart(prod, 1, heroSpotlightAddEl);
    }
    restartSpotlightBar();
  }

  function startHeroSpotlight() {
    clearInterval(spotlightTimer);
    spotlightProducts = (menuData.products || []).filter(p => p.available !== false && p.imageUrl && p.imageUrl.trim() !== '');
    if (spotlightProducts.length === 0) {
      if (heroSpotlightAddEl) heroSpotlightAddEl.classList.add('hidden');
      if (heroNextSlideEl) heroNextSlideEl.classList.add('hidden');
      return;
    }

    if (heroNextSlideEl) heroNextSlideEl.classList.toggle('hidden', spotlightProducts.length <= 1);
    applySpotlight(spotlightProducts[spotlightIdx % spotlightProducts.length]);

    if (spotlightProducts.length > 1) {
      spotlightTimer = setInterval(() => {
        spotlightIdx = (spotlightIdx + 1) % spotlightProducts.length;
        applySpotlight(spotlightProducts[spotlightIdx]);
      }, 4200);
    }
  }

  function renderFeaturedBand() {
    if (!featuredSectionEl || !featuredRailEl) return;
    const withPhoto = (menuData.products || []).filter(p => p.available !== false && p.imageUrl && p.imageUrl.trim() !== '');
    if (withPhoto.length === 0) {
      featuredSectionEl.classList.add('hidden');
      return;
    }

    featuredSectionEl.classList.remove('hidden');
    featuredRailEl.innerHTML = withPhoto.slice(0, 12).map(prod => `
      <article class="featured-card" data-feat-view="${escapeHtml(prod.id)}">
        <div class="featured-card-img">
          <img src="${escapeHtml(prod.imageUrl)}" alt="${escapeHtml(prod.name)}" loading="lazy" />
          <span class="featured-card-badge">${escapeHtml(prod.categoryName || 'Especial')}</span>
        </div>
        <div class="featured-card-body">
          <h4>${escapeHtml(prod.name)}</h4>
          <div class="featured-card-foot">
            <span>${formatCOP(prod.price)}</span>
            <button type="button" class="featured-add-btn" data-feat-add="${escapeHtml(prod.id)}">
              <i class="fas fa-plus"></i> Agregar
            </button>
          </div>
        </div>
      </article>
    `).join('');

    featuredRailEl.querySelectorAll('[data-feat-add]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-feat-add');
        const prod = menuData.products.find(p => p.id === id);
        if (prod) addToCart(prod, 1, btn);
      });
    });

    featuredRailEl.querySelectorAll('[data-feat-view]').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-feat-view');
        const prod = menuData.products.find(p => p.id === id);
        if (prod) openProductModal(prod);
      });
    });

    startFeaturedAutoScroll();
  }

  function scrollFeatured(direction) {
    if (!featuredRailEl) return;
    const step = Math.max(260, Math.min(520, Math.floor(featuredRailEl.clientWidth * 0.75)));
    const maxScroll = featuredRailEl.scrollWidth - featuredRailEl.clientWidth;
    if (maxScroll <= 0) return;

    if (direction > 0) {
      if (featuredRailEl.scrollLeft + step >= maxScroll - 8) {
        // Si ya está al final, volver suavemente al inicio
        if (featuredRailEl.scrollLeft >= maxScroll - 12) {
          featuredRailEl.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
          featuredRailEl.scrollTo({ left: maxScroll, behavior: 'smooth' });
        }
      } else {
        featuredRailEl.scrollBy({ left: step, behavior: 'smooth' });
      }
    } else {
      if (featuredRailEl.scrollLeft <= 12) {
        featuredRailEl.scrollTo({ left: maxScroll, behavior: 'smooth' });
      } else {
        featuredRailEl.scrollBy({ left: -step, behavior: 'smooth' });
      }
    }
  }

  function startFeaturedAutoScroll() {
    clearInterval(featuredAutoTimer);
    if (!featuredRailEl) return;

    featuredAutoTimer = setInterval(() => {
      if (!featuredPaused) {
        scrollFeatured(1);
      }
    }, 3400);

    if (!featuredRailEl.dataset.carouselBound) {
      featuredRailEl.dataset.carouselBound = '1';
      featuredRailEl.addEventListener('mouseenter', () => { featuredPaused = true; });
      featuredRailEl.addEventListener('mouseleave', () => { featuredPaused = false; });
      featuredRailEl.addEventListener('touchstart', () => { featuredPaused = true; }, { passive: true });
      featuredRailEl.addEventListener('touchend', () => {
        setTimeout(() => { featuredPaused = false; }, 2000);
      }, { passive: true });

      [featuredPrevEl, featuredSidePrevEl].forEach(btn => {
        if (btn) btn.addEventListener('click', () => scrollFeatured(-1));
      });
      [featuredNextEl, featuredSideNextEl].forEach(btn => {
        if (btn) btn.addEventListener('click', () => scrollFeatured(1));
      });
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
        currentPage = 1;
        renderCategoryTabs();
        renderProducts(true);
      });
    });
  }

  function getCartQty(productId) {
    const found = cart.find(i => i.id === productId);
    return found ? found.quantity : 0;
  }

  function addToCart(product, count = 1, sourceEl = null) {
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
    renderProducts(false);
    renderCart();
    bounceCartUI();
    if (sourceEl) spawnFlyBadge(sourceEl, count);
    showToast(`${count > 1 ? count + 'x ' : ''}${product.name} agregado al pedido`);
  }

  function updateCartQty(productId, delta, sourceEl = null) {
    const idx = cart.findIndex(i => i.id === productId);
    if (idx === -1) return;
    cart[idx].quantity += delta;
    if (cart[idx].quantity <= 0) {
      cart.splice(idx, 1);
    }
    saveCart();
    renderProducts(false);
    renderCart();
    if (delta > 0) {
      bounceCartUI();
      if (sourceEl) spawnFlyBadge(sourceEl, 1);
    }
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
    const isAvailable = prod.available !== false;
    if (modalAddBtnEl) {
      modalAddBtnEl.disabled = !isAvailable;
      modalAddBtnEl.innerHTML = isAvailable
        ? '<i class="fas fa-shopping-bag"></i> Agregar al Pedido'
        : '<i class="fas fa-ban"></i> Agotado por hoy';
    }
    if (modalWaBtnEl) {
      modalWaBtnEl.style.display = isAvailable ? '' : 'none';
    }
    updateModalQtyUI();

    productModalBackdropEl.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function updateModalQtyUI() {
    if (!modalProduct) return;
    modalQtyValEl.textContent = String(modalQty);
    modalProdPriceEl.textContent = formatCOP((Number(modalProduct.price) || 0) * modalQty);
    const singleMsg = `Hola, quiero pedir ${modalQty}x ${modalProduct.name} (${formatCOP((Number(modalProduct.price) || 0) * modalQty)}) desde la web.`;
    modalWaBtnEl.href = buildWaLink(singleMsg);
  }

  function closeProductModal() {
    productModalBackdropEl.classList.add('hidden');
    if (!cartDrawerEl.classList.contains('open')) {
      document.body.style.overflow = '';
    }
    modalProduct = null;
  }

  function getFilteredAndSortedProducts() {
    const term = searchTerm.trim().toLowerCase();
    const filtered = (menuData.products || []).filter(p => {
      if (activeCategory !== 'ALL' && p.categoryId !== activeCategory) return false;
      if (term) {
        const nameMatch = (p.name || '').toLowerCase().includes(term);
        const descMatch = (p.description || '').toLowerCase().includes(term);
        const catMatch = (p.categoryName || '').toLowerCase().includes(term);
        return nameMatch || descMatch || catMatch;
      }
      return true;
    });

    const sorted = filtered.slice();
    if (sortBy === 'featured') {
      sorted.sort((a, b) => {
        const aPhoto = a.imageUrl && a.imageUrl.trim() ? 1 : 0;
        const bPhoto = b.imageUrl && b.imageUrl.trim() ? 1 : 0;
        if (bPhoto !== aPhoto) return bPhoto - aPhoto;
        return (a.name || '').localeCompare(b.name || '', 'es');
      });
    } else if (sortBy === 'price_asc') {
      sorted.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    } else if (sortBy === 'name_asc') {
      sorted.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'es'));
    }
    return sorted;
  }

  function renderPagination(totalItems, totalPages) {
    if (!paginationBarEl) return;
    if (totalPages <= 1 || totalItems === 0) {
      paginationBarEl.classList.add('hidden');
      paginationBarEl.innerHTML = '';
      return;
    }

    paginationBarEl.classList.remove('hidden');
    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
        pages.push(i);
      } else if (pages[pages.length - 1] !== '...') {
        pages.push('...');
      }
    }

    let html = `
      <button type="button" class="page-btn" data-page="${currentPage - 1}" ${currentPage === 1 ? 'disabled' : ''} aria-label="Página anterior">
        <i class="fas fa-chevron-left"></i> Anterior
      </button>
    `;

    pages.forEach(p => {
      if (p === '...') {
        html += `<span class="page-ellipsis">•••</span>`;
      } else {
        html += `<button type="button" class="page-btn ${p === currentPage ? 'active' : ''}" data-page="${p}">${p}</button>`;
      }
    });

    html += `
      <button type="button" class="page-btn" data-page="${currentPage + 1}" ${currentPage === totalPages ? 'disabled' : ''} aria-label="Página siguiente">
        Siguiente <i class="fas fa-chevron-right"></i>
      </button>
    `;

    paginationBarEl.innerHTML = html;
    paginationBarEl.querySelectorAll('.page-btn[data-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = parseInt(btn.getAttribute('data-page') || '1', 10);
        if (!target || target < 1 || target > totalPages || target === currentPage) return;
        currentPage = target;
        renderProducts(true);
        if (catalogSectionEl) {
          const topY = catalogSectionEl.getBoundingClientRect().top + window.scrollY - 76;
          window.scrollTo({ top: Math.max(0, topY), behavior: 'smooth' });
        }
      });
    });
  }

  function attachCard3DTilt() {
    if (!window.matchMedia || !window.matchMedia('(pointer: fine)').matches) return;
    productsGridEl.querySelectorAll('.product-card').forEach(card => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const px = (x / rect.width) * 100;
        const py = (y / rect.height) * 100;
        const rotY = ((x / rect.width) - 0.5) * 6;
        const rotX = ((y / rect.height) - 0.5) * -6;
        card.style.setProperty('--mx', `${px}%`);
        card.style.setProperty('--my', `${py}%`);
        card.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-5px)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  function renderProducts(animateCards = true) {
    const allFiltered = getFilteredAndSortedProducts();
    const totalItems = allFiltered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
    if (currentPage > totalPages) currentPage = totalPages;

    const startIdx = (currentPage - 1) * itemsPerPage;
    const pageList = allFiltered.slice(startIdx, startIdx + itemsPerPage);

    if (catalogCountEl) {
      if (totalItems === 0) {
        catalogCountEl.innerHTML = 'No hay platos que coincidan';
      } else {
        const from = startIdx + 1;
        const to = startIdx + pageList.length;
        catalogCountEl.innerHTML = `Mostrando <strong>${from}–${to}</strong> de <strong>${totalItems}</strong> platos · Página <strong>${currentPage}</strong> de ${totalPages}`;
      }
    }

    productsGridEl.classList.toggle('list-view', viewMode === 'list');

    if (animateCards) {
      productsGridEl.classList.remove('page-anim');
      void productsGridEl.offsetWidth;
      productsGridEl.classList.add('page-anim');
    } else {
      productsGridEl.classList.remove('page-anim');
    }

    if (pageList.length === 0) {
      productsGridEl.innerHTML = `
        <div class="loading-box">
          <div style="font-size:2rem;margin-bottom:8px;color:#b8a894;"><i class="fas fa-utensils"></i></div>
          <p>No encontramos platos que coincidan con tu búsqueda.</p>
        </div>
      `;
      renderPagination(0, 1);
      return;
    }

    productsGridEl.innerHTML = pageList.map((prod, idx) => {
      const qty = getCartQty(prod.id);
      const isAvailable = prod.available !== false;
      const emoji = getCategoryEmoji(prod.categoryName);
      const hasPhoto = Boolean(prod.imageUrl && prod.imageUrl.trim());
      const quickMsg = `Hola, quiero pedir 1x ${prod.name} (${formatCOP(prod.price)}) desde la web.`;
      const delayMs = animateCards ? Math.min(idx, 12) * 50 : 0;
      const cardAnimStyle = animateCards ? `animation-delay:${delayMs}ms` : 'opacity:1;animation:none';

      const imgHtml = hasPhoto
        ? `<img src="${escapeHtml(prod.imageUrl)}" alt="${escapeHtml(prod.name)}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=\\'product-placeholder\\'><i class=\\'fas fa-bowl-rice\\'></i><span>${escapeHtml(prod.categoryName || 'Carta')}</span></div>'" />`
        : `<div class="product-placeholder">${emoji}<span>${escapeHtml(prod.categoryName || 'Carta')}</span></div>`;

      const actionHtml = !isAvailable
        ? `<button type="button" class="btn-sold-out" disabled><i class="fas fa-ban"></i> Agotado por hoy</button>`
        : qty > 0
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
        <article class="product-card ${hasPhoto ? 'has-photo' : ''} ${!isAvailable ? 'out-of-stock' : ''}" style="${cardAnimStyle}">
          <div class="product-img-wrap" data-quickview="${escapeHtml(prod.id)}">
            ${imgHtml}
            <span class="product-cat-badge">${escapeHtml(prod.categoryName || 'Carta')}</span>
            ${!isAvailable ? '<span class="sold-out-badge">AGOTADO</span>' : ''}
            <span class="product-price-pill">${formatCOP(prod.price)}</span>
            <span class="product-zoom-hint"><i class="fas fa-expand-alt"></i></span>
          </div>
          <div class="product-body">
            <h3 class="product-title" data-quickview="${escapeHtml(prod.id)}">${escapeHtml(prod.name)}</h3>
            <p class="product-desc">${escapeHtml(prod.description || 'Preparado al momento con ingredientes frescos.')}</p>
            <div class="product-actions">
              ${actionHtml}
              ${isAvailable ? `
              <a href="${buildWaLink(quickMsg)}" target="_blank" rel="noopener" class="btn-direct-wa" title="Pedir directo por WhatsApp">
                <i class="fab fa-whatsapp"></i> Pedir
              </a>` : ''}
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
        if (action === 'add') addToCart(prod, 1, btn);
        if (action === 'inc') updateCartQty(id, 1, btn);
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

    attachCard3DTilt();
    renderPagination(totalItems, totalPages);
  }

  function isDrinkCategory(catName) {
    const c = (catName || '').toLowerCase();
    return c.includes('gaseosa') || c.includes('bebida') || c.includes('cerveza') || c.includes('jugo');
  }

  function renderCartUpsell() {
    if (!cartUpsellEl || !cartUpsellListEl) return;
    if (cart.length === 0) {
      cartUpsellEl.classList.add('hidden');
      return;
    }

    const cartIds = new Set(cart.map(i => i.id));
    const hasDrinkInCart = cart.some(i => {
      const p = (menuData.products || []).find(mp => mp.id === i.id);
      return p ? isDrinkCategory(p.categoryName) : false;
    });

    if (hasDrinkInCart) {
      cartUpsellEl.classList.add('hidden');
      return;
    }

    const drinkSuggestions = (menuData.products || [])
      .filter(p => p.available !== false && isDrinkCategory(p.categoryName) && !cartIds.has(p.id))
      .slice(0, 6);

    if (drinkSuggestions.length === 0) {
      cartUpsellEl.classList.add('hidden');
      return;
    }

    cartUpsellEl.classList.remove('hidden');
    cartUpsellListEl.innerHTML = drinkSuggestions.map(d => `
      <div class="upsell-card">
        <strong>${getCategoryEmoji(d.categoryName)} ${escapeHtml(d.name)}</strong>
        <div class="upsell-card-bottom">
          <span>${formatCOP(d.price)}</span>
          <button type="button" class="upsell-add-btn" data-upsell-id="${escapeHtml(d.id)}">+ Agregar</button>
        </div>
      </div>
    `).join('');

    cartUpsellListEl.querySelectorAll('[data-upsell-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-upsell-id');
        const prod = menuData.products.find(p => p.id === id);
        if (prod) addToCart(prod, 1, btn);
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

    cartItemsListEl.innerHTML = cart.map(item => {
      const hasNote = Boolean(item.note && item.note.trim());
      const showNoteInput = hasNote || openNoteIds.has(item.id);
      return `
        <div class="cart-item">
          <div class="cart-item-top">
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
          <div class="cart-item-note-row">
            <button type="button" class="cart-item-note-toggle" data-note-toggle="${escapeHtml(item.id)}">
              <i class="fas fa-pen"></i> ${showNoteInput ? 'Ocultar nota del plato' : 'Agregar nota (ej: sin cebolla)'}
            </button>
            ${showNoteInput ? `
              <input
                type="text"
                class="cart-item-note-input"
                data-note-input="${escapeHtml(item.id)}"
                value="${escapeHtml(item.note || '')}"
                placeholder="Ej: Sin maduro, poca salsa..."
                maxlength="90"
              />
            ` : ''}
          </div>
        </div>
      `;
    }).join('');

    cartItemsListEl.querySelectorAll('[data-cart-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const act = btn.getAttribute('data-cart-act');
        if (act === 'inc') updateCartQty(id, 1);
        if (act === 'dec') updateCartQty(id, -1);
        if (act === 'rem') {
          cart = cart.filter(i => i.id !== id);
          openNoteIds.delete(id);
          saveCart();
          renderProducts(false);
          renderCart();
        }
      });
    });

    cartItemsListEl.querySelectorAll('[data-note-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-note-toggle');
        if (openNoteIds.has(id)) openNoteIds.delete(id);
        else openNoteIds.add(id);
        renderCart();
      });
    });

    cartItemsListEl.querySelectorAll('[data-note-input]').forEach(input => {
      input.addEventListener('input', () => {
        const id = input.getAttribute('data-note-input');
        const item = cart.find(i => i.id === id);
        if (item) {
          item.note = input.value;
          saveCart();
        }
      });
    });

    renderCartUpsell();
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

    const activeSede = getSelectedSede();
    const sedes = getAvailableSedes();
    if (sedes.length > 1 && !activeSede) {
      promptSelectSede('cart');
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

    if (modality === 'Domicilio' && !address && !gpsCoords) {
      showFormError('Por favor escribe la dirección y barrio (o adjunta tu GPS) para el domicilio.');
      custAddressEl.focus();
      return;
    }

    saveCustomerFields();

    const subtotal = cart.reduce((acc, i) => acc + i.price * i.quantity, 0);
    const itemsLines = cart
      .map(i => {
        const noteStr = i.note && i.note.trim() ? ` (Nota: ${i.note.trim()})` : '';
        return `• ${i.quantity}x ${i.name} — ${formatCOP(i.price * i.quantity)}${noteStr}`;
      })
      .join('\n');

    const addressLabel = address || (gpsCoords ? 'Ver ubicación GPS adjunta' : '');
    const mapsUrl = gpsCoords ? `https://maps.google.com/?q=${gpsCoords.lat},${gpsCoords.lng}` : '';

    const lines = [
      '*PEDIDO WEB - ARROZ PAISA CRUJIENTE*',
      '',
      ...(sedes.length > 1 && activeSede ? [`*Sede:* ${activeSede.nombre}`] : []),
      `*Cliente:* ${name}`,
      `*Modalidad:* ${modality}`,
      ...(modality === 'Domicilio' ? [`*Dirección:* ${addressLabel}`] : []),
      ...(modality === 'Domicilio' && mapsUrl ? [`*Ubicación GPS:* ${mapsUrl}`] : []),
      `*Pago:* ${payment}`,
      '',
      '*Productos:*',
      itemsLines,
      ...(notes ? ['', `*Notas:* ${notes}`] : []),
      '',
      `*Subtotal productos:* ${formatCOP(subtotal)}`
    ];

    if (modality === 'Domicilio') {
      lines.push('_Quedo atento al costo del domicilio y confirmación._');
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
    if (scrollTopBtnEl) {
      scrollTopBtnEl.classList.toggle('hidden', scrollTop < 380);
    }
  }, { passive: true });

  if (scrollTopBtnEl) {
    scrollTopBtnEl.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  if (heroNextSlideEl) {
    heroNextSlideEl.addEventListener('click', () => {
      if (spotlightProducts.length <= 1) return;
      spotlightIdx = (spotlightIdx + 1) % spotlightProducts.length;
      startHeroSpotlight();
    });
  }

  if (searchInputEl) {
    searchInputEl.addEventListener('input', (e) => {
      searchTerm = e.target.value || '';
      currentPage = 1;
      renderProducts(true);
    });
  }

  if (sortSelectEl) {
    sortSelectEl.addEventListener('change', (e) => {
      sortBy = e.target.value || 'featured';
      currentPage = 1;
      renderProducts(true);
    });
  }

  if (perPageSelectEl) {
    perPageSelectEl.addEventListener('change', (e) => {
      itemsPerPage = Math.max(4, parseInt(e.target.value || '8', 10));
      currentPage = 1;
      renderProducts(true);
    });
  }

  if (viewGridBtnEl && viewListBtnEl) {
    viewGridBtnEl.addEventListener('click', () => {
      viewMode = 'grid';
      viewGridBtnEl.classList.add('active');
      viewListBtnEl.classList.remove('active');
      renderProducts(true);
    });
    viewListBtnEl.addEventListener('click', () => {
      viewMode = 'list';
      viewListBtnEl.classList.add('active');
      viewGridBtnEl.classList.remove('active');
      renderProducts(true);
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
        addToCart(modalProduct, modalQty, modalAddBtnEl);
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

  if (gpsBtnEl) {
    const resetGpsBtn = () => {
      gpsBtnEl.disabled = false;
      gpsBtnEl.innerHTML = '<i class="fas fa-location-crosshairs"></i> Usar mi GPS';
    };

    const onGpsSuccess = (pos) => {
      gpsCoords = {
        lat: Number(pos.coords.latitude.toFixed(6)),
        lng: Number(pos.coords.longitude.toFixed(6))
      };
      if (gpsBadgeEl) gpsBadgeEl.classList.remove('hidden');
      gpsBtnEl.disabled = false;
      gpsBtnEl.innerHTML = '<i class="fas fa-check"></i> GPS listo';
      hideFormError();
      showToast('Ubicación GPS adjuntada al pedido');
    };

    const onGpsFinalError = (err) => {
      resetGpsBtn();
      if (err && err.code === 1) {
        showFormError('Permiso de ubicación bloqueado. Activa "Ubicación" en el candado del navegador (o escribe tu dirección / comparte el pin por WhatsApp).');
      } else if (err && err.code === 2) {
        showFormError('Tu dispositivo no pudo obtener la ubicación. Verifica que el GPS esté encendido o escribe tu dirección y barrio.');
      } else if (err && err.code === 3) {
        showFormError('La señal GPS tardó demasiado. Escribe tu dirección y barrio o compártela luego en WhatsApp.');
      } else {
        showFormError('No pudimos obtener tu ubicación. Por favor escribe tu dirección y barrio.');
      }
    };

    gpsBtnEl.addEventListener('click', () => {
      if (!navigator.geolocation) {
        showFormError('Tu navegador no soporta ubicación GPS. Escribe tu dirección por favor.');
        return;
      }
      if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
        showFormError('El GPS requiere HTTPS (usa https://arrozpaisacrujiente.vercel.app) o escribe tu dirección y barrio.');
        return;
      }
      hideFormError();
      gpsBtnEl.disabled = true;
      gpsBtnEl.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Obteniendo...';

      // Intento 1: Alta precisión (rápido si hay buena señal GPS)
      navigator.geolocation.getCurrentPosition(
        onGpsSuccess,
        (err) => {
          // Si fue permiso denegado, no reintentar
          if (err && err.code === 1) {
            onGpsFinalError(err);
            return;
          }
          // Intento 2 automático: ubicación por Wi-Fi / red móvil (funciona bajo techo y en PC)
          gpsBtnEl.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Ajustando señal...';
          navigator.geolocation.getCurrentPosition(
            onGpsSuccess,
            onGpsFinalError,
            { enableHighAccuracy: false, timeout: 15000, maximumAge: 120000 }
          );
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    });
  }

  if (gpsClearBtnEl) {
    gpsClearBtnEl.addEventListener('click', () => {
      gpsCoords = null;
      if (gpsBadgeEl) gpsBadgeEl.classList.add('hidden');
      if (gpsBtnEl) gpsBtnEl.innerHTML = '<i class="fas fa-location-crosshairs"></i> Usar mi GPS';
    });
  }

  if (clearCartBtnEl) {
    clearCartBtnEl.addEventListener('click', () => {
      cart = [];
      openNoteIds.clear();
      saveCart();
      renderProducts(false);
      renderCart();
      hideFormError();
    });
  }

  function animateVisitCount(target) {
    const formatted = (n) => new Intl.NumberFormat('es-CO').format(n);
    if (heroVisitPillEl) heroVisitPillEl.classList.remove('hidden');

    const start = Math.max(0, target - 25);
    const duration = 650;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (target - start) * eased);
      if (heroVisitCountEl) heroVisitCountEl.textContent = formatted(current);
      if (footerVisitCountEl) footerVisitCountEl.textContent = formatted(current);
      if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  async function trackVisitCounter() {
    const SESSION_KEY = 'apc_visit_counted';
    const LOCAL_KEY = 'apc_visit_fallback';
    const NS = 'arrozpaisacrujiente';
    const KEY = 'visitas';

    let alreadyCounted = false;
    try {
      alreadyCounted = sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {}

    const endpoint = alreadyCounted
      ? `https://abacus.jasoncameron.dev/get/${NS}/${KEY}`
      : `https://abacus.jasoncameron.dev/hit/${NS}/${KEY}`;

    try {
      const res = await fetch(endpoint, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (typeof data?.value === 'number') {
          try {
            sessionStorage.setItem(SESSION_KEY, '1');
            localStorage.setItem(LOCAL_KEY, String(data.value));
          } catch {}
          animateVisitCount(data.value);
          return;
        }
      }
    } catch (_) {}

    try {
      const prev = parseInt(localStorage.getItem(LOCAL_KEY) || '0', 10) || 0;
      const next = alreadyCounted ? Math.max(1, prev) : prev + 1;
      localStorage.setItem(LOCAL_KEY, String(next));
      sessionStorage.setItem(SESSION_KEY, '1');
      animateVisitCount(next);
    } catch {}
  }

  async function init() {
    if (footerYearEl) footerYearEl.textContent = String(new Date().getFullYear());
    restoreCustomerFields();
    updateAddressVisibility();
    trackVisitCounter();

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

    if (statProductsCountEl && Array.isArray(menuData.products)) {
      statProductsCountEl.textContent = `+${menuData.products.length}`;
    }

    renderSedeSelector();
    updateStaticWaLinks();
    startHeroSpotlight();
    renderFeaturedBand();
    renderPromotions();
    renderCategoryTabs();
    renderProducts(true);
    renderCart();
  }

  init();
})();
