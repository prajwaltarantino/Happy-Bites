(() => {
  const $ = s => document.querySelector(s);
  const cart = JSON.parse(localStorage.hbCart || "{}");
  const items = Object.values(cart);
  if (!items.length) { location.href = "index.html#menu"; return; }
  let liveState = { bogo:{status:"OFF"} };
  const money = n => "₹" + n;
  function bogoActive(state) {
    const b = state.bogo || {};
    const today = new Intl.DateTimeFormat("en-CA", { timeZone:"Asia/Kolkata", year:"numeric", month:"2-digit", day:"2-digit" }).format(new Date());
    return String(b.status || "OFF").toUpperCase() === "ON" && String(b.type || "").toUpperCase() === "SAME_PRODUCT_FREE" && !!b.startDate && !!b.endDate && today >= b.startDate && today <= b.endDate;
  }
  function freeQty(item, state) {
    if (!bogoActive(state)) return 0;
    const product = (window.MENU || []).find(p => p.id === item.productId);
    const eligible = (state.bogo.eligibleCategories || []).map(x => String(x).trim().toLowerCase());
    if (!product || product.cat === "Combos" || !eligible.includes(String(product.cat).toLowerCase())) return 0;
    return Math.floor(item.qty / Math.max(1, Number(state.bogo.freeQuantity || 1)));
  }
  async function init() {
    liveState = await HBStore.getState(true);
    if (liveState.restaurantStatus !== "OPEN") { alert("Sorry, HAPPY BITES is currently closed. Please try again later."); location.href = "index.html"; return; }
    const unavailable = items.find(x => x.productId && liveState.stock[x.productId] === false);
    if (unavailable) { alert(unavailable.name + " is out of stock. Please update your cart."); location.href = "index.html#menu"; return; }
    const subtotal = items.reduce((sum, x) => sum + x.qty * x.price, 0);
    const freeItems = items.reduce((sum, x) => sum + freeQty(x, liveState), 0);
    const deliveryCharge = subtotal > 0 && subtotal < 250 ? 30 : 0;
    const total = subtotal + deliveryCharge;
    $("#summary").innerHTML = items.map(x => {
      const free = freeQty(x, liveState);
      return `<div class="summary-row"><span>${x.name} × ${x.qty}</span><b>${money(x.qty * x.price)}</b></div>` + (free ? `<div class="summary-row hb-free-label"><span>🎁 ${x.name}${x.cheese ? " + Extra Cheese" : ""} × ${free} FREE (BOGO)</span><b>₹0</b></div>` : "");
    }).join("") + (freeItems ? `<div class="summary-row"><span>BOGO savings</span><b>🎉 ${freeItems} free ${freeItems === 1 ? "item" : "items"}</b></div>` : "") + `<div class="summary-row"><span>Item subtotal</span><b>${money(subtotal)}</b></div><div class="summary-row"><span>Delivery charge</span><b>${deliveryCharge ? money(deliveryCharge) : "FREE"}</b></div><h3>Grand Total ${money(total)}</h3>`;
    $("#order-form").onsubmit = async e => {
      e.preventDefault();
      const latest = await HBStore.getState(true);
      if (latest.restaurantStatus !== "OPEN") { alert("Sorry, HAPPY BITES is currently closed. Please try again later."); location.href = "index.html"; return; }
      const unavailableNow = items.find(x => x.productId && latest.stock[x.productId] === false);
      if (unavailableNow) { alert(unavailableNow.name + " is out of stock. Please update your cart."); location.href = "index.html#menu"; return; }
      const verifiedFreeItems = items.reduce((sum, x) => sum + freeQty(x, latest), 0);
      const verifiedSubtotal = items.reduce((sum, x) => sum + x.qty * x.price, 0);
      const verifiedDelivery = verifiedSubtotal > 0 && verifiedSubtotal < 250 ? 30 : 0;
      const verifiedTotal = verifiedSubtotal + verifiedDelivery;
      const v = Object.fromEntries(new FormData(e.target));
      const order = { orderId:"HB" + Date.now(), createdAt:new Date().toISOString(), customer:v, items, bogo:{active:verifiedFreeItems > 0, freeItems:verifiedFreeItems}, subtotal:verifiedSubtotal, deliveryCharge:verifiedDelivery, total:verifiedTotal, status:"Pending confirmation" };
      try {
        if (HB.appsScriptUrl) {
          await fetch(HB.appsScriptUrl, { method:"POST", mode:"no-cors", body:JSON.stringify(order), headers:{"Content-Type":"text/plain;charset=utf-8"} });
        }
        if (!HB.whatsapp || HB.whatsapp.includes("X")) { alert("Add your WhatsApp number in js/config.js"); return; }
        const msg = ["🍔 NEW ORDER – HAPPY BITES", "", `Order ID: ${order.orderId}`, "", "👤 CUSTOMER DETAILS", `Name: ${v.name}`, `Phone: ${v.phone}`, "", "📍 DELIVERY ADDRESS", `House / Flat: ${v.house}`, `Street / Area: ${v.street}`, `Landmark: ${v.landmark || "Not provided"}`, "", "🛒 ORDER SUMMARY", ...items.flatMap(x => { const free = freeQty(x, latest); return [`${x.qty} × ${x.name} – ${money(x.qty * x.price)}`, ...(free ? [`🎁 ${free} × ${x.name}${x.cheese ? " + Extra Cheese" : ""} – FREE (BOGO)`] : [])]; }), "", `Item subtotal: ${money(verifiedSubtotal)}`, ...(verifiedFreeItems ? [`BOGO offer: ${verifiedFreeItems} free item(s)`] : []), `Delivery charge: ${verifiedDelivery ? money(verifiedDelivery) : "FREE"}`, `💰 GRAND TOTAL: ${money(verifiedTotal)}`, `💳 PAYMENT: ${v.payment.toUpperCase()}`, "", "⏳ ORDER STATUS: Awaiting Confirmation", "", "Please confirm this order. Thank you!"].join("\n");
        localStorage.removeItem("hbCart"); location.href = "https://wa.me/" + HB.whatsapp + "?text=" + encodeURIComponent(msg);
      } catch (err) { alert("Could not submit order: " + err.message); }
    };
  }
  init();
})();
