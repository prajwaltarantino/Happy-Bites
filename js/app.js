(() => {
  const $ = s => document.querySelector(s);
  const money = n => "₹" + n;

  let cart = JSON.parse(localStorage.hbCart || "{}");
  let cat = "All";
  let storeState = { ok: false, restaurantStatus: "CLOSED", stock: {}, products: {}, bogo: { status: "OFF" } };

  function getCategories() {
    return ["All", ...new Set(MENU.map(p => p.cat).filter(Boolean))];
  }

  function applyLiveMenu(data) {
    if (!data || !data.products) return;
    MENU.forEach(product => {
      const live = data.products[product.id];
      if (!live) return;
      if (live.name) product.name = live.name;
      if (live.price !== null && Number.isFinite(Number(live.price))) product.price = Number(live.price);
      if (live.desc !== undefined) product.desc = live.desc;
      if (live.cat) product.cat = live.cat;
    });
  }

  function save() {
    localStorage.hbCart = JSON.stringify(cart);
    renderCart();
  }

  function total() {
    return Object.values(cart).reduce(
      (sum, item) => sum + item.qty * item.price, 0
    );
  }

  function bogoActive(state = storeState) {
    const b = state.bogo || {};
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    return String(b.status || "OFF").toUpperCase() === "ON" &&
      String(b.type || "").toUpperCase() === "SAME_PRODUCT_FREE" &&
      !!b.startDate && !!b.endDate && today >= b.startDate && today <= b.endDate;
  }
  function freeQty(item, state = storeState) {
    if (!bogoActive(state)) return 0;
    const product = MENU.find(p => p.id === item.productId);
    const eligible = (state.bogo.eligibleCategories || []).map(x => String(x).trim().toLowerCase());
    if (!product || product.cat === "Combos" || !eligible.includes(String(product.cat).toLowerCase())) return 0;
    return Math.floor(item.qty / Math.max(1, Number(state.bogo.freeQuantity || 1)));
  }
  function bogoSavings(state = storeState) {
    return Object.values(cart).reduce((sum, item) => sum + freeQty(item, state) * item.price, 0);
  }

  const productImages = {
    "veg-burger": "Burger.webp", "chicken-burger": "Burger.webp",
    "paneer-sandwich": "Sandwich.webp", "corn-sandwich": "Sandwich.webp", "chicken-sandwich": "Sandwich.webp",
    "plain-bun": "bun maska.webp", "chocolate-bun": "chocolate-bun.webp",
    "gulkan-bun": "bun maska gulkan.webp", "jam-bun": "bun maska jam.webp",
    "veg-roll": "Rolls.webp", "paneer-roll": "Rolls.webp", "chicken-roll": "Rolls.webp",
    "veg-nuggets": "Nuggets.webp", "corn-nuggets": "Nuggets.webp", "chicken-nuggets": "Nuggets.webp",
    "fries": "French Fries.webp", "simelly": "Smiley.webp", "stars": "Stars.webp",
    "combo1": "Burger Combo.webp", "combo2": "Burger Combo.webp",
    "combo3": "sandwich Combo.webp", "combo4": "sandwich Combo.webp"
  };

  function render() {
    const cats = getCategories();
    if (cat !== "All" && !cats.includes(cat)) cat = "All";
    $("#filters").innerHTML = cats.map(c =>
      `<button class="${c === cat ? "active" : ""}"
      data-cat="${c}">${c}</button>`
    ).join("");

    $("#products").innerHTML = MENU
      .filter(p => cat === "All" || p.cat === cat)
      .map(p => ({ ...p, image: productImages[p.id] || "Burger.webp", available: storeState.stock[p.id] !== false }))
      .map(p => `
        <article class="card menu-row">
          <div class="menu-row-image">
            <img src="images/${p.image}" alt="${p.name}" loading="lazy"
              onerror="this.style.display='none';">
          </div>
          <div class="menu-row-info">
            <h3>${p.name}</h3>
            <p>${p.desc}</p>

            ${p.cat === "Combos"
              ? `<label class="muted menu-option">
                  Drink:
                  <select data-drink="${p.id}">
                    <option value="Coca-Cola">Coca-Cola</option>
                    <option value="Thums Up">Thums Up</option>
                  </select>
                </label>`
              : ""}

            ${["Burgers", "Sandwiches", "Combos"].includes(p.cat)
              ? `<label class="muted menu-option">
                  <input type="checkbox" data-cheese="${p.id}">
                  Extra cheese +₹15
                </label>`
              : ""}
          </div>
          <div class="menu-row-order">
            <b>${money(p.price)}</b>
            ${p.available ? "" : `<small class="stock-label">Out of stock</small>`}
            <button data-add="${p.id}" ${p.available && storeState.restaurantStatus === "OPEN" ? "" : "disabled"}>${p.available && storeState.restaurantStatus === "OPEN" ? "+ Order" : "Unavailable"}</button>
          </div>
        </article>
      `).join("");
  }

  function renderCart() {
    const items = Object.entries(cart);
    const freeCount = items.reduce((sum, [, item]) => sum + freeQty(item), 0);
    $("#count").textContent = items.reduce((sum, [, item]) => sum + item.qty + freeQty(item), 0);
    $("#cart-items").innerHTML = items.length
      ? items.map(([id, item]) => {
          const free = freeQty(item);
          return `<div class="cart-row">
            <span><b>${item.name}</b>${item.cheese ? "<small>Extra cheese</small>" : ""}<br>
              <b>${money(item.price)} × ${item.qty}</b>
              ${free ? `<small class="hb-free-label">🎁 ${free} FREE ${free === 1 ? "item" : "items"} · BOGO offer</small>` : ""}
            </span>
            <span><button data-dec="${id}">−</button> ${item.qty} <button data-inc="${id}">+</button></span>
          </div>`;
        }).join("")
      : `<div class="empty-cart"><div>🛍️</div><h3>Your cart is empty</h3><p>Looks like you haven't added anything delicious yet!</p><button class="btn" id="continue-shopping">Explore Menu</button></div>`;
    const subtotal = total();
    const deliveryCharge = subtotal > 0 && subtotal < 300 ? 30 : 0;
    const grandTotal = subtotal + deliveryCharge;
    if (items.length) {
      if (freeCount) $("#cart-items").innerHTML += `<div class="cart-row delivery-breakdown"><span>🎉 BOGO offer · ${freeCount} free ${freeCount === 1 ? "item" : "items"}</span><b>₹0</b></div>`;
      $("#cart-items").innerHTML += `<div class="cart-row delivery-breakdown"><span>Item subtotal</span><b>${money(subtotal)}</b></div><div class="cart-row delivery-breakdown"><span>Delivery charge</span><b>${deliveryCharge ? money(deliveryCharge) : "FREE"}</b></div>`;
    }
    $("#total").textContent = money(grandTotal);
    $("#checkout").disabled = !items.length;
  }

  function drawer(show) {
    $("#cart").classList.toggle("open", show);
    $("#shade").classList.toggle("show", show);
  }

  function showToast(message) {
    let toast = document.querySelector("#hb-toast");

    if (!toast) {
      toast = document.createElement("div");
      toast.id = "hb-toast";
      document.body.appendChild(toast);
    }

    toast.textContent = "✓ " + message;
    toast.classList.add("show");

    clearTimeout(window.hbToastTimer);
    window.hbToastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2200);
  }

  document.addEventListener("click", e => {
    if (e.target.dataset.cat) {
      cat = e.target.dataset.cat;
      render();
    }

    if (e.target.dataset.add) {
      if (storeState.restaurantStatus !== "OPEN") { showToast("Our kitchen is currently closed"); return; }
      const product = MENU.find(
        p => p.id === e.target.dataset.add
      );

      if (storeState.stock[product.id] === false) { showToast(product.name + " is out of stock"); return; }
      const cheese = document.querySelector(
        `[data-cheese="${product.id}"]`
      )?.checked || false;

      const drink = product.cat === "Combos"
        ? document.querySelector(`[data-drink="${product.id}"]`)?.value || "Coca-Cola"
        : "";

      const id = product.id
        + (cheese ? "-cheese" : "")
        + (drink ? "-" + drink.toLowerCase().replace(/[^a-z]/g, "") : "");

      cart[id] ??= {
        name: product.name + (drink ? ` (${drink})` : ""),
        productId: product.id,
        price: product.price + (cheese ? 15 : 0),
        qty: 0,
        cheese,
        drink
      };

      cart[id].qty++;

      save();

      showToast(product.name + " added to your cart");

      e.target.textContent = "✓ Added";

      setTimeout(() => {
        e.target.textContent = "+ Add";
      }, 1200);

      drawer(true);
    }

    if (e.target.dataset.inc) {
      cart[e.target.dataset.inc].qty++;
      save();
    }

    if (e.target.dataset.dec) {
      const item = cart[e.target.dataset.dec];

      item.qty--;

      if (item.qty <= 0) {
        delete cart[e.target.dataset.dec];
      }

      save();
    }

    if (e.target.id === "continue-shopping") {
      drawer(false);
      document.querySelector("#menu").scrollIntoView({
        behavior: "smooth"
      });
    }
  });

  $("#open-cart").onclick = () => drawer(true);
  $("#close-cart").onclick = () => drawer(false);
  $("#shade").onclick = () => drawer(false);

  const notice = $("#order-notice");

  function openNotice() {
    if (!notice) {
      location.href = "checkout.html";
      return;
    }
    drawer(false);
    notice.classList.add("show");
    notice.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeNotice() {
    if (!notice) return;
    notice.classList.remove("show");
    notice.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  $("#checkout").onclick = async () => {
    if (!Object.keys(cart).length) return;
    storeState = await HBStore.getState();
    if (storeState.restaurantStatus !== "OPEN") { showClosedPage(); render(); return; }
    const unavailable = Object.values(cart).find(item => storeState.stock[item.productId] === false);
    if (unavailable) { alert(unavailable.name + " is currently out of stock. Please remove it from your cart."); render(); return; }
    openNotice();
  };

  $("#notice-continue")?.addEventListener("click", () => {
    closeNotice();
    location.href = "checkout.html";
  });

  $("#notice-close")?.addEventListener("click", closeNotice);
  $("#notice-cancel")?.addEventListener("click", () => {
    closeNotice();
    drawer(true);
  });

  notice?.addEventListener("click", event => {
    if (event.target === notice) closeNotice();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && notice?.classList.contains("show")) {
      closeNotice();
    }
  });


  // Mobile navigation toggle
  const mobileMenuButton = $("#mobile-menu-toggle");
  const mainNav = $("#main-nav");

  function closeMobileMenu() {
    if (!mobileMenuButton || !mainNav) return;
    mainNav.classList.remove("open");
    mobileMenuButton.classList.remove("active");
    mobileMenuButton.setAttribute("aria-expanded", "false");
    mobileMenuButton.setAttribute("aria-label", "Open navigation menu");
  }

  mobileMenuButton?.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    mobileMenuButton.classList.toggle("active", isOpen);
    mobileMenuButton.setAttribute("aria-expanded", String(isOpen));
    mobileMenuButton.setAttribute(
      "aria-label",
      isOpen ? "Close navigation menu" : "Open navigation menu"
    );
  });

  mainNav?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMobileMenu);
  });

  document.addEventListener("click", event => {
    if (
      mainNav?.classList.contains("open") &&
      !mainNav.contains(event.target) &&
      !mobileMenuButton?.contains(event.target)
    ) {
      closeMobileMenu();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 700) closeMobileMenu();
  });

  $("#year").textContent = new Date().getFullYear();

  if (HB.whatsapp && !HB.whatsapp.includes("X")) {
    $("#wa-contact").href = "https://wa.me/" + HB.whatsapp;
  }

  function showClosedPage() {
    let panel = document.getElementById("hb-closed-panel");
    if (!panel) {
      panel = document.createElement("div"); panel.id = "hb-closed-panel";
      panel.className = "hb-closed-panel";
      panel.innerHTML = `<div class="hb-closed-card"><div class="hb-closed-icon">🍔</div><small>HAPPY BITES</small><h1>We're currently closed</h1><p>Our kitchen is taking a little break. Please check back soon!</p><button type="button" class="btn" id="hb-closed-refresh">Check again</button></div>`;
      document.body.appendChild(panel);
      panel.querySelector("#hb-closed-refresh").onclick = async () => { storeState = await HBStore.getState(); if (storeState.restaurantStatus === "OPEN") location.reload(); };
    }
    panel.classList.add("show"); document.body.style.overflow = "hidden";
  }
  async function refreshStoreState() {
    storeState = await HBStore.getState();
    applyLiveMenu(storeState);
    if (storeState.restaurantStatus !== "OPEN") showClosedPage();
    else { document.getElementById("hb-closed-panel")?.classList.remove("show"); document.body.style.overflow = ""; }
    render();
  }
  render();
  renderCart();
  refreshStoreState();
  setInterval(refreshStoreState, 30000);
})();