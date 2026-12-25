(function () {
  "use strict";

  // Puente ligero en mundo aislado para reenviar mensajes de polymarket.js (world: MAIN) al background service worker
  window.addEventListener("message", function (ev) {
    if (ev.source !== window || !ev.data || ev.data.__polyedge_to_ext !== true) return;
    try {
      if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime.sendMessage(ev.data.payload);
      }
    } catch (e) {}
  });
})();
