(() => {
  const $ = s => document.querySelector(s);
  const money = n => "₹" + n;

  let cart = JSON.parse(localStorage.hbCart || "{}");
  let cat = "All";

  const cats = [
    "All", "Burgers", "Sandwiches", "Bun Maska",
    "Rolls", "Nuggets", "Fries", "Combos"
  ];

  function save() {
    localStorage.hbCart = JSON.stringify(cart);
    renderCart();
  }

  function total() {
    return Object.values(cart).reduce(
      (sum, item) => sum + item.qty * item.price, 0
    );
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
    $("#filters").innerHTML = cats.map(c =>
      `<button class="${c === cat ? "active" : ""}"
      data-cat="${c}">${c}</button>`
    ).join("");

    $("#products").innerHTML = MENU
      .filter(p => cat === "All" || p.cat === cat)
      .map(p => ({ ...p, image: productImages[p.id] || "Burger.webp" }))
      .map(p => `
        <article class="card">
          <div class="product-image-placeholder" style="padding:0;border:0;background:transparent;overflow:hidden;">
            <img src="images/${p.image}" alt="${p.name}" loading="lazy"
              style="width:100%;height:100%;object-fit:cover;border-radius:14px;display:block;"
              onerror="this.style.display='none';">
          </div>
          <h3>${p.name}</h3>
          <p>${p.desc}</p>

          ${p.cat === "Combos"
            ? `<label class="muted" style="display:block;margin:8px 0;">
                Drink:
                <select data-drink="${p.id}" style="margin-left:6px;padding:6px 8px;border:1px solid #e8d8ca;border-radius:8px;background:#fff;">
                  <option value="Coca-Cola">Coca-Cola</option>
                  <option value="Thums Up">Thums Up</option>
                </select>
              </label>`
            : ""}

          ${["Burgers", "Sandwiches", "Combos"].includes(p.cat)
            ? `<label class="muted">
                <input type="checkbox" data-cheese="${p.id}">
                Extra cheese +₹10
              </label>`
            : ""}

          <div class="card-bottom">
            <b>${money(p.price)}</b>
            <button data-add="${p.id}">+ Add</button>
          </div>
        </article>
      `).join("");
  }

  function renderCart() {
    const items = Object.entries(cart);

    $("#count").textContent = items.reduce(
      (sum, [, item]) => sum + item.qty, 0
    );

    $("#cart-items").innerHTML = items.length
      ? items.map(([id, item]) => `
          <div class="cart-row">
            <span>
              <b>${item.name}</b>
              ${item.cheese ? "<small>Extra cheese</small>" : ""}
              <br>
              <b>${money(item.price)} × ${item.qty}</b>
            </span>
            <span>
              <button data-dec="${id}">−</button>
              ${item.qty}
              <button data-inc="${id}">+</button>
            </span>
          </div>
        `).join("")
      : `<div class="empty-cart">
          <div>🛍️</div>
          <h3>Your cart is empty</h3>
          <p>Looks like you haven't added anything delicious yet!</p>
          <button class="btn" id="continue-shopping">Explore Menu</button>
        </div>`;

    const subtotal = total();
    const deliveryCharge = subtotal > 0 && subtotal < 300 ? 30 : 0;
    const grandTotal = subtotal + deliveryCharge;

    if (items.length) {
      $("#cart-items").innerHTML += `
        <div class="cart-row delivery-breakdown">
          <span>Item subtotal</span><b>${money(subtotal)}</b>
        </div>
        <div class="cart-row delivery-breakdown">
          <span>Delivery charge</span><b>${deliveryCharge ? money(deliveryCharge) : "FREE"}</b>
        </div>`;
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
      const product = MENU.find(
        p => p.id === e.target.dataset.add
      );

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
        price: product.price + (cheese ? 10 : 0),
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

  $("#checkout").onclick = () => {
    if (Object.keys(cart).length) openNotice();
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

  render();
  renderCart();
})();