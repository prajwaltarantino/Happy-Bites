(() => {
  let cached = { ok:false, restaurantStatus:"CLOSED", stock:{}, products:{}, bogo:{status:"OFF"} };
  let pending = null;
  function getState(force=false) {
    if (pending) return pending;
    pending = new Promise(resolve => {
      const callback = "__hbStatus_" + Date.now() + "_" + Math.floor(Math.random()*100000);
      const script = document.createElement("script");
      let done = false;
      const finish = data => {
        if (done) return; done = true; clearTimeout(timer);
        try { delete window[callback]; } catch (_) { window[callback] = undefined; }
        script.remove(); pending = null;
        if (data && data.ok === true) cached = data;
        else cached = { ok:false, restaurantStatus:"CLOSED", stock:{}, products:{}, bogo:{status:"OFF"} };
        resolve(cached);
      };
      window[callback] = finish;
      const timer = setTimeout(() => finish(null), 10000);
      script.onerror = () => finish(null);
      script.src = HB.appsScriptUrl + "?callback=" + callback + "&_=" + Date.now();
      document.head.appendChild(script);
    });
    return pending;
  }
  window.HBStore = { getState, isAvailable(id, state=cached) { return state.stock[String(id)] !== false; } };
})();
