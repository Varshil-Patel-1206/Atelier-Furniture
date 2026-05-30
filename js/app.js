const storageKey = "furniture_cart";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
});

const formatMoney = (value) => currencyFormatter.format(value);

const formatSize = (size) => {
  if (!size) {
    return "";
  }
  const parts = size.split("x").map((part) => Number(part.trim()));
  if (!parts.length || parts.some((value) => Number.isNaN(value))) {
    return size;
  }
  const cmParts = parts.map((value) => Math.round(value * 2.54));
  return `${cmParts.join(" x ")} cm`;
};

const buildMediaStyle = (product) => {
  if (product.image) {
    return `background: url('${product.image}') center/cover no-repeat;`;
  }
  return `background: linear-gradient(135deg, ${product.color}, #8794a6)`;
};

const getProductById = (id) => PRODUCTS.find((item) => item.id === id);

const getCart = () => {
  const raw = localStorage.getItem(storageKey);
  if (!raw) {
    return { items: {} };
  }
  try {
    return JSON.parse(raw);
  } catch (error) {
    return { items: {} };
  }
};

const saveCart = (cart) => {
  localStorage.setItem(storageKey, JSON.stringify(cart));
};

// ---- Order storage ----
const ordersKey = "furniture_orders";

const getOrders = () => {
  const raw = localStorage.getItem(ordersKey);
  if (!raw) return [];
  try { return JSON.parse(raw); } catch { return []; }
};

const saveOrders = (orders) => {
  localStorage.setItem(ordersKey, JSON.stringify(orders));
};

const getCartCount = () => {
  const cart = getCart();
  return Object.values(cart.items).reduce((total, qty) => total + qty, 0);
};

const updateCartCount = () => {
  const badge = document.getElementById("cart-count");
  if (badge) {
    badge.textContent = getCartCount();
  }
};

const addToCart = (id, qty = 1) => {
  const cart = getCart();
  const current = cart.items[id] || 0;
  cart.items[id] = current + qty;
  saveCart(cart);
  updateCartCount();
};

const updateCartItem = (id, qty) => {
  const cart = getCart();
  if (qty <= 0) {
    delete cart.items[id];
  } else {
    cart.items[id] = qty;
  }
  saveCart(cart);
  updateCartCount();
};

const renderProductCard = (product) => {
  const wrapper = document.createElement("div");
  wrapper.className = "product-card";
  wrapper.dataset.id = String(product.id);
  wrapper.innerHTML = `
    <div class="product-media" style="${buildMediaStyle(product)}">
      ${product.image ? "" : product.name.split(" ")[0]}
    </div>
    <div>
      <h3>${product.name}</h3>
      <p class="muted">${product.material} · ${product.category}</p>
    </div>
    <div class="product-meta">
      <strong>${formatMoney(product.price)}</strong>
      <span class="muted">${product.rating.toFixed(1)} ★</span>
    </div>
    <div class="product-actions">
      <button class="btn primary" data-action="add-to-cart" data-id="${product.id}">Add to cart</button>
      <a class="btn ghost" href="product.html?id=${product.id}">View</a>
    </div>
  `;
  return wrapper;
};

const setupNav = () => {
  const toggle = document.getElementById("nav-toggle");
  const nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      nav.classList.toggle("open");
    });
  }
};

const handleForm = (formId, messageId, successText) => {
  const form = document.getElementById(formId);
  const message = document.getElementById(messageId);
  if (!form || !message) {
    return;
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const email = formData.get("email");
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      message.textContent = "Please enter a valid email.";
      return;
    }
    message.textContent = successText;
    form.reset();
  });
};

const setupFeatured = () => {
  const grid = document.getElementById("featured-grid");
  if (!grid) {
    return;
  }
  PRODUCTS.slice(0, 4).forEach((product) => {
    grid.appendChild(renderProductCard(product));
  });
};

const setupShop = () => {
  const grid = document.getElementById("product-grid");
  const searchInput = document.getElementById("search-input");
  const categoryFilter = document.getElementById("category-filter");
  const sortFilter = document.getElementById("sort-filter");
  const modal = document.getElementById("quick-view");
  const modalContent = document.getElementById("quick-view-content");
  const pagination = document.getElementById("pagination");

  const perPage = 12;
  let currentPage = 1;

  if (!grid || !searchInput || !categoryFilter || !sortFilter) {
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const initialQuery = params.get("q");
  if (initialQuery) {
    searchInput.value = initialQuery;
  }

  const openModal = (productId) => {
    if (!modal || !modalContent) {
      return;
    }
    const product = getProductById(productId);
    if (!product) {
      return;
    }
    modalContent.innerHTML = `
      <div class="product-detail">
        <div class="media" style="${buildMediaStyle(product)}">
          ${product.image ? "" : product.name}
        </div>
        <div>
          <p class="label">${product.category}</p>
          <h2>${product.name}</h2>
          <p class="muted">${product.material} · ${formatSize(product.size)}</p>
          <p>${product.description}</p>
          <div class="product-meta">
            <strong>${formatMoney(product.price)}</strong>
            <span class="muted">${product.rating.toFixed(1)} ★</span>
          </div>
          <div class="product-actions">
            <button class="btn primary" data-action="add-to-cart" data-id="${product.id}">Add to cart</button>
            <a class="btn ghost" href="product.html?id=${product.id}">View full</a>
          </div>
        </div>
      </div>
    `;
    modal.setAttribute("aria-hidden", "false");
  };

  const renderPagination = (totalItems) => {
    if (!pagination) {
      return;
    }
    const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
    currentPage = Math.min(currentPage, totalPages);
    pagination.innerHTML = "";

    const prevButton = document.createElement("button");
    prevButton.className = "page-btn";
    prevButton.textContent = "Prev";
    prevButton.disabled = currentPage === 1;
    prevButton.addEventListener("click", () => {
      currentPage -= 1;
      render();
    });
    pagination.appendChild(prevButton);

    for (let page = 1; page <= totalPages; page += 1) {
      const pageButton = document.createElement("button");
      pageButton.className = "page-btn" + (page === currentPage ? " active" : "");
      pageButton.textContent = String(page);
      pageButton.addEventListener("click", () => {
        currentPage = page;
        render();
      });
      pagination.appendChild(pageButton);
    }

    const nextButton = document.createElement("button");
    nextButton.className = "page-btn";
    nextButton.textContent = "Next";
    nextButton.disabled = currentPage === totalPages;
    nextButton.addEventListener("click", () => {
      currentPage += 1;
      render();
    });
    pagination.appendChild(nextButton);
  };

  const render = () => {
    const search = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;
    const sort = sortFilter.value;

    let results = PRODUCTS.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(search) ||
        product.material.toLowerCase().includes(search);
      const matchesCategory = category === "all" || product.category === category;
      return matchesSearch && matchesCategory;
    });

    if (sort === "price-asc") {
      results = results.sort((a, b) => a.price - b.price);
    }
    if (sort === "price-desc") {
      results = results.sort((a, b) => b.price - a.price);
    }
    if (sort === "rating") {
      results = results.sort((a, b) => b.rating - a.rating);
    }

    const totalItems = results.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
    if (currentPage > totalPages) {
      currentPage = 1;
    }

    const startIndex = (currentPage - 1) * perPage;
    const pageItems = results.slice(startIndex, startIndex + perPage);

    grid.innerHTML = "";
    pageItems.forEach((product) => grid.appendChild(renderProductCard(product)));
    renderPagination(totalItems);
  };

  [searchInput, categoryFilter, sortFilter].forEach((input) => {
    input.addEventListener("input", () => {
      currentPage = 1;
      render();
    });
    input.addEventListener("change", () => {
      currentPage = 1;
      render();
    });
  });

  grid.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }

    const action = target.dataset.action;
    const id = Number(target.dataset.id);
    if (action === "add-to-cart") {
      addToCart(id);
      return;
    }

    const card = target.closest(".product-card");
    if (card && modal) {
      const cardId = Number(card.dataset.id);
      openModal(cardId);
    }
  });

  if (modal) {
    modal.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }
      if (target.dataset.action === "add-to-cart") {
        addToCart(Number(target.dataset.id));
        return;
      }
      if (target.dataset.action === "close-modal" || target === modal) {
        modal.setAttribute("aria-hidden", "true");
      }
    });
  }

  render();
};

const setupProductDetail = () => {
  const detail = document.getElementById("product-detail");
  if (!detail) {
    return;
  }
  const params = new URLSearchParams(window.location.search);
  const id = Number(params.get("id")) || PRODUCTS[0].id;
  const product = getProductById(id) || PRODUCTS[0];

  detail.innerHTML = `
    <div class="media" style="${buildMediaStyle(product)}">
      ${product.image ? "" : product.name}
    </div>
    <div>
      <p class="label">${product.category}</p>
      <h1>${product.name}</h1>
      <p class="muted">${product.material} · ${formatSize(product.size)}</p>
      <p>${product.description}</p>
      <div class="product-meta">
        <strong>${formatMoney(product.price)}</strong>
        <span class="muted">${product.rating.toFixed(1)} ★</span>
      </div>
      <div class="product-actions">
        <button class="btn primary" data-action="add-to-cart" data-id="${product.id}">Add to cart</button>
        <a class="btn ghost" href="shop.html">Back to shop</a>
      </div>
    </div>
  `;

  detail.addEventListener("click", (event) => {
    const target = event.target;
    if (target instanceof HTMLElement && target.dataset.action === "add-to-cart") {
      addToCart(Number(target.dataset.id));
    }
  });

  const related = document.getElementById("related-grid");
  if (related) {
    PRODUCTS.filter((item) => item.id !== product.id)
      .slice(0, 4)
      .forEach((item) => related.appendChild(renderProductCard(item)));
  }
};

const setupCartPage = () => {
  const itemsEl = document.getElementById("cart-items");
  const summaryEl = document.getElementById("cart-summary");
  if (!itemsEl || !summaryEl) {
    return;
  }

  const render = () => {
    const cart = getCart();
    const entries = Object.entries(cart.items);
    itemsEl.innerHTML = "";

    if (!entries.length) {
      itemsEl.innerHTML = "<p class=\"muted\">Your cart is empty. Visit the shop to add pieces.</p>";
      summaryEl.innerHTML = "";
      updateCartCount();
      return;
    }

    let subtotal = 0;
    entries.forEach(([id, qty]) => {
      const product = getProductById(Number(id));
      if (!product) {
        return;
      }
      subtotal += product.price * qty;
      const row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML = `
        <div class="cart-media" style="${buildMediaStyle(product)}">
          ${product.image ? "" : product.name.split(" ")[0]}
        </div>
        <div>
          <h4>${product.name}</h4>
          <p class="muted">${product.material} · ${product.category}</p>
          <div class="qty-controls">
            <button class="btn" data-action="dec" data-id="${product.id}">-</button>
            <span>${qty}</span>
            <button class="btn" data-action="inc" data-id="${product.id}">+</button>
          </div>
        </div>
        <div>
          <strong>${formatMoney(product.price * qty)}</strong>
          <button class="btn ghost" data-action="remove" data-id="${product.id}">Remove</button>
        </div>
      `;
      itemsEl.appendChild(row);
    });

    summaryEl.innerHTML = `
      <h3>Summary</h3>
      <p class="muted">Subtotal: ${formatMoney(subtotal)}</p>
      <p class="muted">Delivery: ${formatMoney(subtotal * 0.05)}</p>
      <p><strong>Total: ${formatMoney(subtotal * 1.05)}</strong></p>
      <a class="btn primary" href="checkout.html">Checkout</a>
    `;
    updateCartCount();
  };

  itemsEl.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    const id = Number(target.dataset.id);
    const cart = getCart();
    const current = cart.items[id] || 0;

    if (target.dataset.action === "inc") {
      updateCartItem(id, current + 1);
      render();
    }
    if (target.dataset.action === "dec") {
      updateCartItem(id, current - 1);
      render();
    }
    if (target.dataset.action === "remove") {
      updateCartItem(id, 0);
      render();
    }
  });

  render();
};

/* ============================================================
   CHECKOUT PAGE
   ============================================================ */

const setupCheckoutPage = () => {
  const form = document.getElementById("checkout-form");
  if (!form) return; // not on checkout page

  // ---- Render order summary sidebar ----
  const summaryItemsEl = document.getElementById("summary-items");
  const summaryTotalsEl = document.getElementById("summary-totals");

  const renderSummary = () => {
    const cart = getCart();
    const entries = Object.entries(cart.items);
    if (!summaryItemsEl || !summaryTotalsEl) return;

    if (!entries.length) {
      summaryItemsEl.innerHTML = "<p class=\"muted\">Your cart is empty.</p>";
      summaryTotalsEl.innerHTML = "";
      return;
    }

    let subtotal = 0;
    summaryItemsEl.innerHTML = "";
    entries.forEach(([id, qty]) => {
      const product = getProductById(Number(id));
      if (!product) return;
      subtotal += product.price * qty;
      const item = document.createElement("div");
      item.className = "summary-item";
      item.innerHTML = `
        <div class="summary-item-media" style="${buildMediaStyle(product)}">
          ${product.image ? "" : product.name.split(" ")[0]}
        </div>
        <div class="summary-item-info">
          <div class="summary-item-name">${product.name}</div>
          <div class="summary-item-qty">Qty: ${qty}</div>
        </div>
        <div class="summary-item-price">${formatMoney(product.price * qty)}</div>
      `;
      summaryItemsEl.appendChild(item);
    });

    const delivery = subtotal * 0.05;
    const total = subtotal + delivery;
    summaryTotalsEl.innerHTML = `
      <div class="summary-divider"></div>
      <div class="summary-row"><span>Subtotal</span><span>${formatMoney(subtotal)}</span></div>
      <div class="summary-row"><span>Delivery (5%)</span><span>${formatMoney(delivery)}</span></div>
      <div class="summary-row total"><span>Total</span><span>${formatMoney(total)}</span></div>
    `;
  };

  renderSummary();

  // ---- Validation helpers (must be before payment method switching) ----
  const setError = (fieldName, message) => {
    const errEl = document.getElementById("err-" + fieldName);
    const input = form.querySelector(`[name="${fieldName}"]`);
    if (errEl) errEl.textContent = message;
    if (input) {
      if (message) input.classList.add("invalid");
      else         input.classList.remove("invalid");
    }
  };

  const clearError = (fieldName) => setError(fieldName, "");

  const getValue = (name) => {
    const el = form.querySelector(`[name="${name}"]`);
    return el ? el.value.trim() : "";
  };

  // ---- Payment method switching ----
  const cardFields = document.getElementById("card-fields");
  const upiFields  = document.getElementById("upi-fields");
  const codNotice  = document.getElementById("cod-notice");

  const showPaymentFields = (method) => {
    cardFields.style.display = method === "card" ? "" : "none";
    upiFields.style.display  = method === "upi"  ? "" : "none";
    codNotice.style.display  = method === "cod"  ? "" : "none";
    
    // Clear errors from other payment methods when switching
    if (method !== "card") {
      clearError("cardName");
      clearError("cardNumber");
      clearError("cardExpiry");
      clearError("cardCvv");
    }
    if (method !== "upi") {
      clearError("upiId");
    }
  };

  form.querySelectorAll('input[name="paymentMethod"]').forEach((radio) => {
    radio.addEventListener("change", () => showPaymentFields(radio.value));
  });
  showPaymentFields("card"); // default

  // ---- Input formatters ----
  const cardNumberInput = document.getElementById("co-card-number");
  if (cardNumberInput) {
    cardNumberInput.addEventListener("input", () => {
      let raw = cardNumberInput.value.replace(/\D/g, "").slice(0, 16);
      cardNumberInput.value = raw.match(/.{1,4}/g)?.join(" ") || raw;
    });
  }

  const expiryInput = document.getElementById("co-card-expiry");
  if (expiryInput) {
    expiryInput.addEventListener("input", () => {
      let raw = expiryInput.value.replace(/\D/g, "").slice(0, 4);
      if (raw.length >= 3) raw = raw.slice(0, 2) + "/" + raw.slice(2);
      expiryInput.value = raw;
    });
  }

  // Real-time: clear error as user types
  form.querySelectorAll("input, select").forEach((el) => {
    el.addEventListener("input", () => {
      if (el.name) clearError(el.name);
    });
    el.addEventListener("change", () => {
      if (el.name) clearError(el.name);
    });
  });

  const validate = () => {
    let ok = true;

    // -- Contact --
    if (!getValue("firstName")) {
      setError("firstName", "First name is required."); ok = false;
    }
    if (!getValue("lastName")) {
      setError("lastName", "Last name is required."); ok = false;
    }
    const email = getValue("email");
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError("email", "Enter a valid email address."); ok = false;
    }
    const phone = getValue("phone");
    if (!phone || !/^[+]?[\d\s\-()]{7,15}$/.test(phone)) {
      setError("phone", "Enter a valid phone number."); ok = false;
    }

    // -- Shipping --
    if (!getValue("address")) {
      setError("address", "Street address is required."); ok = false;
    }
    if (!getValue("city")) {
      setError("city", "City is required."); ok = false;
    }
    if (!getValue("state")) {
      setError("state", "Please select a state."); ok = false;
    }
    const pincode = getValue("pincode");
    if (!pincode || !/^\d{6}$/.test(pincode)) {
      setError("pincode", "Enter a valid 6-digit PIN code."); ok = false;
    }

    // -- Payment --
    const method = getValue("paymentMethod");
    
    // Validate ONLY the selected payment method
    if (method === "card") {
      if (!getValue("cardName")) {
        setError("cardName", "Name on card is required."); ok = false;
      }
      const cardNum = getValue("cardNumber").replace(/\s/g, "");
      if (!cardNum || !/^\d{16}$/.test(cardNum)) {
        setError("cardNumber", "Enter a valid 16-digit card number."); ok = false;
      }
      const expiry = getValue("cardExpiry");
      if (!expiry || !/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
        setError("cardExpiry", "Use MM/YY format."); ok = false;
      } else {
        const [mm, yy] = expiry.split("/").map(Number);
        const now = new Date();
        const expDate = new Date(2000 + yy, mm - 1, 1);
        if (expDate < new Date(now.getFullYear(), now.getMonth(), 1)) {
          setError("cardExpiry", "Card has expired."); ok = false;
        }
      }
      const cvv = getValue("cardCvv");
      if (!cvv || !/^\d{3,4}$/.test(cvv)) {
        setError("cardCvv", "Enter a valid CVV (3-4 digits)."); ok = false;
      }
    } else if (method === "upi") {
      const upiId = getValue("upiId");
      if (!upiId || !/^[a-zA-Z0-9._-]+@[a-zA-Z]{3,}$/.test(upiId)) {
        setError("upiId", "Enter a valid UPI ID (e.g. name@upi)."); ok = false;
      }
    } else if (method === "cod") {
      // COD requires no additional validation
    }

    // -- Terms --
    const terms = form.querySelector("#co-terms");
    if (!terms || !terms.checked) {
      setError("terms", "You must accept the terms to continue."); ok = false;
    }

    return ok;
  };

  // ---- Form submit ----
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    
    // Check if cart is empty
    const cart = getCart();
    const cartEntries = Object.entries(cart.items);
    if (!cartEntries.length) {
      alert("Your cart is empty. Please add items before placing an order.");
      return;
    }
    
    if (!validate()) return;

    const btn = document.getElementById("place-order-btn");
    btn.disabled = true;
    btn.textContent = "Processing\u2026";

    // Simulate network delay
    setTimeout(() => {
      // Build order snapshot
      const cart = getCart();
      const entries = Object.entries(cart.items);
      let subtotal = 0;
      const orderItems = [];
      entries.forEach(([id, qty]) => {
        const product = getProductById(Number(id));
        if (!product) return;
        subtotal += product.price * qty;
        orderItems.push({
          id: product.id,
          name: product.name,
          material: product.material,
          category: product.category,
          price: product.price,
          qty,
          color: product.color,
          image: product.image || null
        });
      });
      const delivery = subtotal * 0.05;
      const total = subtotal + delivery;
      const orderId = "ATL-" + Math.random().toString(36).slice(2, 10).toUpperCase();

      const order = {
        id: orderId,
        date: new Date().toISOString(),
        status: "Processing",
        paymentMethod: getValue("paymentMethod"),
        customer: {
          firstName: getValue("firstName"),
          lastName: getValue("lastName"),
          email: getValue("email"),
          phone: getValue("phone"),
          address: getValue("address"),
          city: getValue("city"),
          state: getValue("state"),
          pincode: getValue("pincode")
        },
        items: orderItems,
        subtotal,
        delivery,
        total
      };

      // Persist order
      const orders = getOrders();
      orders.unshift(order);
      saveOrders(orders);

      // Clear cart
      saveCart({ items: {} });
      updateCartCount();

      // Show popup
      const popup = document.getElementById("order-popup");
      const popupOrderId = document.getElementById("popup-order-id");
      
      if (!popup) {
        console.error("Popup element not found!");
        alert("Order placed! Order ID: " + orderId);
        window.location.href = "orders.html";
        return;
      }
      
      if (popupOrderId) {
        popupOrderId.textContent = "Order ID: " + orderId;
      }
      
      popup.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";

      // Close popup handler
      const closePopup = () => {
        if (popup) {
          popup.setAttribute("aria-hidden", "true");
          document.body.style.overflow = "auto";
          form.reset();
          btn.disabled = false;
          btn.textContent = "Place Order";
        }
      };

      // Close button click
      const closeBtn = document.getElementById("popup-close");
      if (closeBtn) {
        closeBtn.addEventListener("click", closePopup);
      }

      // Close on clicking outside the card
      const outsideClickHandler = (e) => {
        if (e.target === popup) {
          closePopup();
          popup.removeEventListener("click", outsideClickHandler);
        }
      };
      popup.addEventListener("click", outsideClickHandler);

      // Close on ESC key
      const escHandler = (e) => {
        if (e.key === "Escape") {
          closePopup();
          document.removeEventListener("keydown", escHandler);
        }
      };
      document.addEventListener("keydown", escHandler);
    }, 1200);
  });
};

/* ============================================================
   ORDERS PAGE
   ============================================================ */

const setupOrdersPage = () => {
  const container = document.getElementById("orders-container");
  if (!container) return;

  const orders = getOrders();

  if (!orders.length) {
    container.innerHTML = `
      <div class="orders-empty">
        <div class="orders-empty-icon">📦</div>
        <h3>No orders yet</h3>
        <p class="muted">Once you place an order it will appear here.</p>
        <a href="shop.html" class="btn primary" style="margin-top:14px">Start Shopping</a>
      </div>
    `;
    return;
  }

  orders.forEach((order) => {
    const card = document.createElement("div");
    card.className = "order-card";
    const date = new Date(order.date).toLocaleDateString("en-IN", {
      day: "numeric", month: "long", year: "numeric"
    });
    const payLabel = order.paymentMethod === "card" ? "Card"
      : order.paymentMethod === "upi" ? "UPI"
      : "Cash on Delivery";

    const itemsHtml = order.items.map((item) => `
      <div class="order-item">
        <div class="order-item-media" style="${item.image
          ? `background:url('${item.image}') center/cover no-repeat`
          : `background:linear-gradient(135deg,${item.color},#8794a6)`}">
          ${item.image ? "" : item.name.split(" ")[0]}
        </div>
        <div class="order-item-info">
          <div class="order-item-name">${item.name}</div>
          <div class="order-item-meta">${item.material} &middot; Qty: ${item.qty}</div>
        </div>
        <div class="order-item-price">${formatMoney(item.price * item.qty)}</div>
      </div>
    `).join("");

    card.innerHTML = `
      <div class="order-card-header">
        <div>
          <p class="label">Order ID</p>
          <p class="order-id">${order.id}</p>
        </div>
        <div>
          <p class="label">Date</p>
          <p>${date}</p>
        </div>
        <div>
          <p class="label">Payment</p>
          <p>${payLabel}</p>
        </div>
        <div>
          <p class="label">Status</p>
          <span class="order-status-badge">${order.status}</span>
        </div>
        <div>
          <p class="label">Total</p>
          <strong>${formatMoney(order.total)}</strong>
        </div>
      </div>
      <div class="order-items-list">${itemsHtml}</div>
      <div class="order-card-footer">
        <span>📍 Deliver to ${order.customer.city}, ${order.customer.state} – ${order.customer.pincode}</span>
      </div>
    `;
    container.appendChild(card);
  });
};

const init = () => {
  setupNav();
  updateCartCount();
  handleForm("newsletter-form", "newsletter-message", "Thanks for subscribing.");
  handleForm("contact-form", "contact-message", "Message received. We will reply soon.");
  setupFeatured();
  setupShop();
  setupProductDetail();
  setupCartPage();
  setupCheckoutPage();
  setupOrdersPage();
};

document.addEventListener("DOMContentLoaded", init);
