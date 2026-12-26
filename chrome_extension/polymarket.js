(function () {
  "use strict";

  const POLY_STORAGE_KEY = "polyedge_polymarket_active_cfg";
  const POLY_COMBO_STORAGE_KEY = "polyedge_polymarket_combo_cfg_v1";
  const EXECUTED_VAULT_KEY = "polyedge_master_executed_orders_v1";

  function yaFueEjecutadaOrden(oid) {
    if (!oid) return false;
    try {
      const vault = JSON.parse(localStorage.getItem(EXECUTED_VAULT_KEY) || "{}");
      return Boolean(vault[oid]);
    } catch (e) {
      return false;
    }
  }

  function marcarOrdenEjecutada(oid) {
    if (!oid) return;
    try {
      const vault = JSON.parse(localStorage.getItem(EXECUTED_VAULT_KEY) || "{}");
      const keys = Object.keys(vault);
      if (keys.length > 200) {
        keys.slice(0, 80).forEach(k => delete vault[k]);
      }
      vault[oid] = Date.now();
      localStorage.setItem(EXECUTED_VAULT_KEY, JSON.stringify(vault));
    } catch (e) {}
  }

  function enviarMensajeExtensionPoly(payload) {
    try {
      if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime.sendMessage(payload);
        return;
      }
    } catch (e) {}
    try {
      window.postMessage({ __polyedge_to_ext: true, payload }, "*");
    } catch (e2) {}
  }

  function reportarResultadoMaster(payload) {
    enviarMensajeExtensionPoly(Object.assign({ type: "POLYEDGE_MASTER_ACK" }, payload));
  }

  function capturarConfigPolymarket() {
    const hash = window.location.hash || "";
    const search = window.location.search || "";
    const raw = hash.includes("polyedge_poly=1")
      ? hash.replace(/^#/, "")
      : (search.includes("polyedge_poly=1") ? search.replace(/^\?/, "") : "");

    if (raw) {
      const params = new URLSearchParams(raw);
      if (params.get("polyedge_poly") === "1") {
        const cfg = {
          ts: Date.now(),
          master: params.get("master") === "1",
          oid: (params.get("oid") || "").trim(),
          max_c: parseFloat(params.get("max_c") || "0") || 0,
          accion: (params.get("accion") || "BUY").toUpperCase(),
          tipo: (params.get("tipo") || "OU").toUpperCase(),
          linea: (params.get("linea") || "").trim(),
          abs_linea: (params.get("abs_linea") || "").trim(),
          side: (params.get("side") || "OVER").toUpperCase(),
          outcome: (params.get("outcome") || "").trim(),
          abbr: (params.get("abbr") || "").trim().toUpperCase(),
          stake: (params.get("stake") || "").trim(),
          cents: (params.get("cents") || "").trim(),
          q: (params.get("q") || "").trim(),
          subq: (params.get("subq") || "").trim(),
          out_idx: (params.get("out_idx") || "0").trim()
        };
        try {
          sessionStorage.setItem(POLY_STORAGE_KEY, JSON.stringify(cfg));
        } catch (e) {}
        return cfg;
      }
    }

    try {
      const saved = sessionStorage.getItem(POLY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && (Date.now() - (parsed.ts || 0) < 45000)) {
          return parsed;
        }
      }
    } catch (e) {}

    return null;
  }

  function capturarComboPolymarket() {
    const hash = window.location.hash || "";
    if (hash.includes("polyedge_polycombo=1")) {
      try {
        const params = new URLSearchParams(hash.replace(/^#/, ""));
        const b64 = params.get("data") || "";
        if (b64) {
          const jsonStr = decodeURIComponent(escape(atob(b64)));
          const parsed = JSON.parse(jsonStr);
          if (parsed && Array.isArray(parsed.legs) && parsed.legs.length >= 2) {
            parsed.ts = Date.now();
            parsed.stepIdx = 0;
            parsed.clearedOnce = false;
            parsed.triedDirectSlug = {};
            sessionStorage.setItem(POLY_COMBO_STORAGE_KEY, JSON.stringify(parsed));
            sessionStorage.removeItem(POLY_STORAGE_KEY);
            try { history.replaceState(null, "", window.location.pathname + window.location.search); } catch (e2) {}
            return parsed;
          }
        }
      } catch (e) {}
    }

    try {
      const saved = sessionStorage.getItem(POLY_COMBO_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.legs) && (Date.now() - (parsed.ts || 0) < 160000)) {
          return parsed;
        }
      }
    } catch (e) {}
    return null;
  }

  function guardarProgresoComboPoly(comboCfg) {
    try {
      comboCfg.ts = Date.now();
      sessionStorage.setItem(POLY_COMBO_STORAGE_KEY, JSON.stringify(comboCfg));
    } catch (e) {}
  }

  capturarComboPolymarket();
  capturarConfigPolymarket();

  function mostrarBannerPoly(texto, colorBg = "#059669") {
    if (!document.body) return;
    let banner = document.getElementById("polyedge-poly-banner");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "polyedge-poly-banner";
      banner.style.cssText = [
        "position: fixed",
        "top: 14px",
        "left: 50%",
        "transform: translateX(-50%)",
        "z-index: 2147483647",
        "padding: 12px 22px",
        "border-radius: 12px",
        "color: #ffffff",
        "font-family: system-ui, -apple-system, sans-serif",
        "font-size: 14px",
        "font-weight: 700",
        "box-shadow: 0 10px 28px rgba(0,0,0,0.75)",
        "border: 2px solid #34d399",
        "display: flex",
        "align-items: center",
        "gap: 10px",
        "max-width: 94vw",
        "transition: all 0.25s ease"
      ].join(";");
      document.body.appendChild(banner);
    }
    banner.style.background = colorBg;
    banner.innerHTML = `<span>🧠 <b>PolyEdge v3.5.5:</b> ${texto}</span>`;
  }

  function esElementoVisiblePoly(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function dispararClickLimpioUnico(el) {
    if (!el) return;
    const opts = { bubbles: true, cancelable: true, composed: true, view: window };
    try {
      el.dispatchEvent(new PointerEvent("pointerdown", opts));
      el.dispatchEvent(new MouseEvent("mousedown", opts));
      el.dispatchEvent(new PointerEvent("pointerup", opts));
      el.dispatchEvent(new MouseEvent("mouseup", opts));
      el.click();
    } catch (e) {
      try { el.click(); } catch (e2) {}
    }
  }

  function setReactInputValue(inputEl, val) {
    if (!inputEl) return;
    const strVal = String(val);
    const prevVal = inputEl.value;
    try { inputEl.focus(); } catch (e) {}
    const proto = window.HTMLInputElement && window.HTMLInputElement.prototype;
    const nativeSetter = proto ? Object.getOwnPropertyDescriptor(proto, "value")?.set : null;
    if (nativeSetter) nativeSetter.call(inputEl, strVal);
    else inputEl.value = strVal;
    const tracker = inputEl._valueTracker;
    if (tracker) {
      try {
        tracker.setValue(prevVal === strVal ? (strVal ? "" : " ") : prevVal);
      } catch (e) {}
    }
    inputEl.dispatchEvent(new InputEvent("input", {
      bubbles: true,
      cancelable: false,
      composed: true,
      data: strVal,
      inputType: strVal ? "insertText" : "deleteContentBackward"
    }));
    inputEl.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  function leerEfectivoVisible() {
    try {
      const textoHeader = (document.querySelector("header")?.innerText || document.body.innerText.slice(0, 800)).replace(/\s+/g, " ");
      const m = textoHeader.match(/(?:Efectivo|Cash)\s*\$?\s*([\d.,]+)/i);
      return m ? m[1] : "";
    } catch (e) {
      return "";
    }
  }

  function encontrarTarjetaMoneyline() {
    const nodos = Array.from(document.querySelectorAll("h2, h3, h4, span, div, p"));
    for (const h of nodos) {
      if (h.children.length > 2) continue;
      const txt = (h.textContent || "").trim().toLowerCase();
      if (txt === "moneyline" || txt === "línea de dinero" || txt === "ganador" || txt === "match winner" || txt === "ganador del partido") {
        let curr = h.parentElement;
        for (let up = 0; up < 7 && curr; up++) {
          if (curr.querySelectorAll("button.trading-button").length >= 2) {
            return curr;
          }
          curr = curr.parentElement;
        }
      }
    }
    return null;
  }

  function encontrarTarjetaSpreadsCompleta() {
    const nodos = Array.from(document.querySelectorAll("h2, h3, h4, span, div, p"));
    for (const h of nodos) {
      if (h.children.length > 2) continue;
      const txt = (h.textContent || "").trim().toLowerCase();
      if (txt === "spreads" || txt === "spread" || txt === "hándicap" || txt === "handicap" || txt === "diferencia") {
        let curr = h.parentElement;
        let mejorConBotones = null;
        for (let up = 0; up < 9 && curr; up++) {
          const textoBloque = (curr.textContent || "").toLowerCase();
          if (textoBloque.includes("moneyline") || textoBloque.includes("línea de dinero")) break;
          const cantTradingBtns = curr.querySelectorAll("button.trading-button").length;
          const tieneBotonesLinea = Array.from(curr.querySelectorAll("button")).some(b => /^\d+(\.5)?$/.test((b.textContent || "").trim()));
          if (cantTradingBtns >= 2 && tieneBotonesLinea) return curr;
          if (cantTradingBtns >= 2 && !mejorConBotones) mejorConBotones = curr;
          curr = curr.parentElement;
        }
        if (mejorConBotones) return mejorConBotones;
      }
    }
    return null;
  }

  async function seleccionarYClickearSpread(spreadCard, cfg) {
    if (!spreadCard) return null;
    const abbrUp = (cfg.abbr || "").toUpperCase();
    const outLow = (cfg.outcome || "").toLowerCase();
    const signoLin = cfg.linea; // ej. "+1.5" o "-1.5"
    const absLin = cfg.abs_linea || signoLin.replace(/^[+-]/, "");

    const buscarTradingBtnActual = () => {
      const tBtns = Array.from(spreadCard.querySelectorAll("button.trading-button"));
      for (const b of tBtns) {
        const rawNoSpace = (b.innerText || b.textContent || "").replace(/\s+/g, "").toUpperCase();
        const rawLow = (b.innerText || b.textContent || "").replace(/\s+/g, " ").toLowerCase();
        if (abbrUp && rawNoSpace.includes(`${abbrUp}${signoLin}`)) return b;
        if (outLow && rawLow.includes(outLow) && rawNoSpace.includes(signoLin)) return b;
      }
      return null;
    };

    // 1) ¿Ya está activa esa línea en los 2 botones superiores de Spreads?
    let btnDirecto = buscarTradingBtnActual();
    if (btnDirecto) {
      dispararClickLimpioUnico(btnDirecto.querySelector("span") || btnDirecto);
      return btnDirecto;
    }

    // 2) Recorrer los botones del carrusel simétrico que digan absLin (ej. los dos botones "1.5" o los dos "2.5")
    const carruselBtns = Array.from(spreadCard.querySelectorAll("button")).filter(
      b => !b.classList.contains("trading-button") && (b.textContent || "").trim() === absLin
    );

    for (const cBtn of carruselBtns) {
      dispararClickLimpioUnico(cBtn.querySelector("p, span") || cBtn);
      await new Promise(r => setTimeout(r, 260));
      btnDirecto = buscarTradingBtnActual();
      if (btnDirecto) {
        dispararClickLimpioUnico(btnDirecto.querySelector("span") || btnDirecto);
        return btnDirecto;
      }
    }
    return null;
  }

  function encontrarTarjetaTotalsCompleta() {
    const nodos = Array.from(document.querySelectorAll("h2, h3, h4, span, div, p"));
    for (const h of nodos) {
      if (h.children.length > 2) continue;
      const txt = (h.textContent || "").trim().toLowerCase();
      if (txt === "totales" || txt === "totals" || txt === "total" || txt === "game total") {
        let curr = h.parentElement;
        let mejorConBotones = null;

        for (let up = 0; up < 9 && curr; up++) {
          const textoBloque = (curr.textContent || "").toLowerCase();
          if (textoBloque.includes("moneyline") || textoBloque.includes("línea de dinero")) {
            break;
          }
          const cantTradingBtns = curr.querySelectorAll("button.trading-button").length;
          const tieneSwiper = Boolean(curr.querySelector(".swiper, .swiper-wrapper, .swiper-slide"));
          const tieneBotonesLinea = Array.from(curr.querySelectorAll("button")).some(b => /^\d+(\.5)?$/.test((b.textContent || "").trim()));

          if (cantTradingBtns >= 2 && (tieneSwiper || tieneBotonesLinea)) {
            return curr;
          }
          if (cantTradingBtns >= 2 && !mejorConBotones) {
            mejorConBotones = curr;
          }
          curr = curr.parentElement;
        }

        if (mejorConBotones) {
          const padre = mejorConBotones.parentElement;
          if (padre && !(padre.textContent || "").toLowerCase().includes("moneyline")) {
            return padre;
          }
          return mejorConBotones;
        }
      }
    }
    return null;
  }

  async function seleccionarLineaEnCarrusel(totalsCard, lineaBuscada) {
    if (!totalsCard || !lineaBuscada) return false;
    let alcanceBotones = Array.from(totalsCard.querySelectorAll("button")).filter(
      b => !b.classList.contains("trading-button")
    );
    if (alcanceBotones.length === 0 && totalsCard.parentElement) {
      alcanceBotones = Array.from(totalsCard.parentElement.querySelectorAll(".swiper-slide button, button")).filter(
        b => !b.classList.contains("trading-button")
      );
    }

    const btnExacto = alcanceBotones.find(b => (b.textContent || "").trim() === lineaBuscada);
    if (!btnExacto) return false;

    dispararClickLimpioUnico(btnExacto.querySelector("p, span") || btnExacto);

    for (let w = 0; w < 8; w++) {
      await new Promise(r => setTimeout(r, 160));
      const btnsArriba = Array.from(totalsCard.querySelectorAll("button.trading-button"));
      const yaCambio = btnsArriba.some(tb => (tb.innerText || tb.textContent || "").replace(/\s+/g, " ").includes(lineaBuscada));
      if (yaCambio) return true;
      if (w === 3) {
        const textoHijo = btnExacto.querySelector("p, span");
        if (textoHijo) textoHijo.click();
      }
    }
    return false;
  }

  function clickBotonOverUnderEnTotals(totalsCard, cfg) {
    if (!totalsCard) return null;
    const esOver = cfg.side !== "UNDER";
    const prefijoCorto = esOver ? "o" : "u";
    const palabraIngles = esOver ? "over" : "under";
    const palabraEsp = esOver ? "más" : "menos";

    const tradingBtns = Array.from(totalsCard.querySelectorAll("button.trading-button"));
    for (const btn of tradingBtns) {
      const tNorm = (btn.innerText || btn.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      if (cfg.linea) {
        const coincideLinea = tNorm.includes(cfg.linea);
        const coincideLado = (
          tNorm.startsWith(`${prefijoCorto} ${cfg.linea}`) ||
          tNorm.startsWith(`${prefijoCorto}${cfg.linea}`) ||
          tNorm.startsWith(`${palabraIngles} ${cfg.linea}`) ||
          tNorm.includes(palabraEsp)
        );
        if (coincideLinea && coincideLado) {
          dispararClickLimpioUnico(btn.querySelector("span") || btn);
          return btn;
        }
      }
    }
    return null;
  }

  function clickBotonEquipoEnMoneyline(mlCard, cfg) {
    if (!mlCard || (!cfg.outcome && !cfg.abbr)) return null;
    const abbrLow = (cfg.abbr || "").toLowerCase();
    const targetWords = (cfg.outcome || "").toLowerCase().split(/\s+/).filter(w => w.length >= 3);
    const tradingBtns = Array.from(mlCard.querySelectorAll("button.trading-button"));

    if (abbrLow) {
      for (const btn of tradingBtns) {
        const bt = (btn.innerText || btn.textContent || "").replace(/\s+/g, "").toLowerCase();
        if (bt.startsWith(abbrLow)) {
          dispararClickLimpioUnico(btn.querySelector("span") || btn);
          return btn;
        }
      }
    }

    const partesQ = (cfg.q || "").split(/\s+vs\.?\s+/i);
    const esPrimero = partesQ.length === 2 && partesQ[0].toLowerCase().includes((cfg.outcome || "").toLowerCase());
    const esSegundo = partesQ.length === 2 && partesQ[1].toLowerCase().includes((cfg.outcome || "").toLowerCase());

    for (const btn of tradingBtns) {
      const bt = (btn.innerText || btn.textContent || "").toLowerCase();
      if (targetWords.some(w => bt.includes(w))) {
        dispararClickLimpioUnico(btn.querySelector("span") || btn);
        return btn;
      }
    }

    if (tradingBtns.length >= 2 && (esPrimero || esSegundo)) {
      const elegido = esPrimero ? tradingBtns[0] : tradingBtns[tradingBtns.length - 1];
      dispararClickLimpioUnico(elegido.querySelector("span") || elegido);
      return elegido;
    }
    return null;
  }

  function coincideTextoOutcomeBinario(textoBtn, outcomeCfg, outIdx) {
    const t = (textoBtn || "").replace(/\s+/g, " ").trim().toLowerCase();
    const o = (outcomeCfg || "").trim().toLowerCase();
    if (!t) return false;
    if (o) {
      if (t === o || t.startsWith(o + " ") || /\b/.test(o) && t.includes(o)) return true;
      if (o === "yes" && (t.startsWith("sí ") || t === "sí" || t.startsWith("buy yes") || t.startsWith("comprar sí"))) return true;
      if (o === "no" && (t.startsWith("no ") || t === "no" || t.startsWith("buy no") || t.startsWith("comprar no"))) return true;
      if (o === "up" && (t.startsWith("up ") || t.startsWith("arriba") || t.startsWith("sube"))) return true;
      if (o === "down" && (t.startsWith("down ") || t.startsWith("abajo") || t.startsWith("baja"))) return true;
    }
    return false;
  }

  async function seleccionarYClickearBinaryPoly(cfg) {
    const subqLow = (cfg.subq || "").trim().toLowerCase();
    const outIdx = parseInt(cfg.out_idx || "0", 10) || 0;

    // 1) Si el evento tiene múltiples sub-mercados (ej. Fútbol 3-way Yes/No, props o strikes de Crypto), ubicar la fila de cfg.subq primero
    if (subqLow) {
      const candidatos = Array.from(document.querySelectorAll("div, li, tr, section"));
      let filaElegida = null;
      let menorLargo = Infinity;

      for (const nodo of candidatos) {
        if (nodo.id === "outcome-buttons") continue;
        const btns = Array.from(nodo.querySelectorAll("button"));
        if (btns.length < 2 || btns.length > 8) continue;
        const txt = (nodo.innerText || nodo.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
        if (txt.length < subqLow.length || txt.length > 340) continue;
        if (txt.includes(subqLow)) {
          if (txt.length < menorLargo) {
            menorLargo = txt.length;
            filaElegida = nodo;
          }
        }
      }

      if (filaElegida) {
        try { filaElegida.scrollIntoView({ behavior: "instant", block: "center" }); } catch (e) {}
        filaElegida.style.outline = "2px solid rgba(251, 191, 36, 0.75)";
        filaElegida.style.borderRadius = "12px";

        const btnsFila = Array.from(filaElegida.querySelectorAll("button")).filter(b => {
          const bt = (b.innerText || b.textContent || "").trim();
          return bt.length > 0;
        });

        let btnSub = btnsFila.find(b => coincideTextoOutcomeBinario(b.innerText || b.textContent, cfg.outcome, outIdx));
        if (!btnSub) {
          const btnsConCentavos = btnsFila.filter(b => /¢|%/.test(b.innerText || b.textContent || "") || b.classList.contains("trading-button"));
          if (btnsConCentavos.length >= 2) {
            btnSub = btnsConCentavos[outIdx] || btnsConCentavos[0];
          }
        }

        if (btnSub) {
          btnSub.style.outline = "3px solid #10b981";
          dispararClickLimpioUnico(btnSub.querySelector("span") || btnSub);
          await new Promise(r => setTimeout(r, 380));
        } else {
          dispararClickLimpioUnico(filaElegida);
          await new Promise(r => setTimeout(r, 350));
        }
      } else if (outIdx === 0) {
        // Respaldo para vista deportiva de Fútbol 3-way (botones [Local, Empate, Visitante] en tarjeta Moneyline)
        const mlCard = encontrarTarjetaMoneyline();
        if (mlCard) {
          const tBtns = Array.from(mlCard.querySelectorAll("button.trading-button"));
          const words = subqLow.split(/\s+/).filter(w => w.length >= 3);
          const matchBtn = tBtns.find(b => {
            const bt = (b.innerText || b.textContent || "").toLowerCase();
            return bt.includes(subqLow) || words.some(w => bt.includes(w));
          });
          if (matchBtn) {
            matchBtn.style.outline = "3px solid #10b981";
            dispararClickLimpioUnico(matchBtn.querySelector("span") || matchBtn);
            await new Promise(r => setTimeout(r, 380));
            return matchBtn;
          }
        }
      }
    }

    // 2) Confirmar o clicar el botón de resultado en el panel derecho (#outcome-buttons: Up / Down, Yes / No, Equipo)
    const contenedorRadios = document.getElementById("outcome-buttons");
    if (contenedorRadios) {
      const radios = Array.from(contenedorRadios.querySelectorAll('button[role="radio"], button.trading-button'));
      if (radios.length >= 1) {
        const radioMatch =
          radios.find(r => coincideTextoOutcomeBinario(r.innerText || r.textContent, cfg.outcome, outIdx)) ||
          radios.find(r => r.getAttribute("value") === String(outIdx)) ||
          radios[outIdx] ||
          radios[0];

        if (radioMatch) {
          if (radioMatch.getAttribute("aria-checked") === "false" || radioMatch.getAttribute("data-state") === "unchecked") {
            dispararClickLimpioUnico(radioMatch.querySelector("span") || radioMatch);
            await new Promise(r => setTimeout(r, 280));
          }
          radioMatch.style.outline = "3px solid #10b981";
          return radioMatch;
        }
      }
    }

    return null;
  }

  function extraerCentavosDeRadio(radioEl) {
    if (!radioEl) return 0;
    const m = (radioEl.innerText || radioEl.textContent || "").match(/(\d+(?:\.\d+)?)\s*¢/);
    return m ? parseFloat(m[1]) : 0;
  }

  function encontrarWidgetDerecho() {
    const ancla =
      document.getElementById("market-order-amount-input") ||
      document.getElementById("outcome-buttons");
    if (!ancla) return null;
    let curr = ancla.parentElement;
    let mejor = null;
    for (let i = 0; i < 9 && curr; i++) {
      const btns = curr.querySelectorAll('button.trading-button:not([role="radio"])');
      if (btns.length >= 1) {
        mejor = curr;
        break;
      }
      curr = curr.parentElement;
    }
    return mejor;
  }

  async function verificarYPrepararPanelDerecho(cfg) {
    const esOver = cfg.side !== "UNDER";
    const esModoVenta = cfg.accion === "SELL";

    const valorRadioTab = esModoVenta ? "SELL" : "BUY";
    const tabObjetivo =
      document.querySelector(`button[role="radio"][value="${valorRadioTab}"]`) ||
      Array.from(document.querySelectorAll('button[role="radio"], button')).find(b => {
        const t = (b.innerText || b.textContent || "").trim().toLowerCase();
        return esModoVenta ? (t === "vender" || t === "sell") : (t === "comprar" || t === "buy");
      });

    if (tabObjetivo && tabObjetivo.getAttribute("aria-checked") === "false") {
      dispararClickLimpioUnico(tabObjetivo);
      await new Promise(r => setTimeout(r, 320));
    }

    const contenedorRadios = document.getElementById("outcome-buttons");
    let verificadoPanelDerecho = false;
    let centavosVivos = 0;

    if (contenedorRadios) {
      const radios = Array.from(contenedorRadios.querySelectorAll('button[role="radio"], button.trading-button'));
      if (cfg.tipo === "ML") {
        const seleccionado = radios.find(r => r.getAttribute("aria-checked") === "true" || r.getAttribute("data-selected") === "true" || r.getAttribute("data-state") === "checked");
        if (seleccionado) {
          seleccionado.style.outline = "3px solid #10b981";
          centavosVivos = extraerCentavosDeRadio(seleccionado);
          verificadoPanelDerecho = true;
        }
      } else if (cfg.tipo === "BINARY") {
        const outIdx = parseInt(cfg.out_idx || "0", 10) || 0;
        const radioBin =
          radios.find(r => coincideTextoOutcomeBinario(r.innerText || r.textContent, cfg.outcome, outIdx)) ||
          radios.find(r => r.getAttribute("aria-checked") === "true" || r.getAttribute("data-selected") === "true" || r.getAttribute("data-state") === "checked") ||
          radios.find(r => r.getAttribute("value") === String(outIdx)) ||
          radios[outIdx];

        if (radioBin) {
          if (radioBin.getAttribute("aria-checked") === "false" || radioBin.getAttribute("data-state") === "unchecked") {
            dispararClickLimpioUnico(radioBin);
            await new Promise(r => setTimeout(r, 250));
          }
          radioBin.style.outline = "3px solid #10b981";
          centavosVivos = extraerCentavosDeRadio(radioBin);
          verificadoPanelDerecho = true;
        }
      } else if (cfg.tipo === "SPREAD") {
        const abbrUp = (cfg.abbr || "").toUpperCase();
        const radioSp = radios.find(r => {
          const t = (r.innerText || r.textContent || "").replace(/\s+/g, "").toUpperCase();
          return t.includes(cfg.linea) && (!abbrUp || t.includes(abbrUp));
        }) || radios.find(r => r.getAttribute("aria-checked") === "true" || r.getAttribute("data-state") === "checked");

        if (radioSp) {
          if (radioSp.getAttribute("aria-checked") === "false" || radioSp.getAttribute("data-state") === "unchecked") {
            dispararClickLimpioUnico(radioSp);
            await new Promise(r => setTimeout(r, 250));
          }
          radioSp.style.outline = "3px solid #10b981";
          centavosVivos = extraerCentavosDeRadio(radioSp);
          verificadoPanelDerecho = true;
        }
      } else {
        const valorEsperado = esOver ? "0" : "1";
        const radioCorrecto = radios.find(r => r.getAttribute("value") === valorEsperado) || (esOver ? radios[0] : radios[1]);
        if (radioCorrecto) {
          const txtRadio = (radioCorrecto.innerText || radioCorrecto.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
          if (cfg.linea && txtRadio.includes(cfg.linea)) {
            if (radioCorrecto.getAttribute("aria-checked") === "false" || radioCorrecto.getAttribute("data-selected") === "false") {
              dispararClickLimpioUnico(radioCorrecto);
              await new Promise(r => setTimeout(r, 250));
            }
            radioCorrecto.style.outline = "3px solid #10b981";
            centavosVivos = extraerCentavosDeRadio(radioCorrecto);
            verificadoPanelDerecho = true;
          }
        }
      }
    }

    if (!verificadoPanelDerecho) return { ok: false, motivo: "no_verificado" };

    if (cfg.master && !esModoVenta && cfg.max_c > 0 && centavosVivos > cfg.max_c + 2.0) {
      return { ok: false, motivo: `precio subió a ${centavosVivos}¢ (tope seguro ${cfg.max_c}¢)`, fatal: false };
    }

    if (esModoVenta) {
      const widget = encontrarWidgetDerecho() || document;
      const btnMax = Array.from(widget.querySelectorAll("button")).find(b => {
        const t = (b.innerText || b.textContent || "").trim().toLowerCase();
        return t === "max" || t === "máx" || t === "100%";
      });
      if (btnMax) {
        dispararClickLimpioUnico(btnMax);
        await new Promise(r => setTimeout(r, 400));
      }
      return { ok: true, centavosVivos };
    }

    const inputMonto =
      document.getElementById("market-order-amount-input") ||
      document.querySelector('input[inputmode="decimal"]');

    if (inputMonto && cfg.stake) {
      const cajaInput = inputMonto.parentElement || inputMonto;
      cajaInput.style.outline = "3px solid #fbbf24";
      cajaInput.style.borderRadius = "10px";

      inputMonto.focus();
      setReactInputValue(inputMonto, "");
      await new Promise(r => setTimeout(r, 120));
      setReactInputValue(inputMonto, cfg.stake);
      await new Promise(r => setTimeout(r, 450));

      // Verificar que el monto realmente quedó puesto; si sigue vacío y el monto es entero (ej. $1 o $5), usar botón rápido +$1 / +$5
      const limpioActual = (inputMonto.value || "").replace(/[^0-9.]/g, "");
      if (!limpioActual || parseFloat(limpioActual) <= 0) {
        const widget = encontrarWidgetDerecho() || document;
        const btnRapido = Array.from(widget.querySelectorAll("button")).find(
          b => (b.innerText || "").trim() === `+$${cfg.stake}`
        );
        if (btnRapido) {
          dispararClickLimpioUnico(btnRapido);
          await new Promise(r => setTimeout(r, 400));
        }
      }
    }

    return { ok: true, centavosVivos };
  }

  // En modo FULL AUTOMATIC MASTER: hacer clic limpio y VERIFICAR que Polymarket ejecutó realmente la orden!
  async function confirmarOrdenAutomaticaMaster(cfg, etiquetaMeta, centavosVivos) {
    if (cfg.oid && yaFueEjecutadaOrden(cfg.oid)) {
      mostrarBannerPoly(`🛡️ Orden ya ejecutada anteriormente.`, "#0284c7");
      reportarResultadoMaster({ ok: true, orderId: cfg.oid, accion: cfg.accion, duplicate: true });
      return;
    }

    await new Promise(r => setTimeout(r, 450));

    // Buscar el botón de envío directamente dentro del widget derecho (funciona en Español e Inglés: Comprar, Operar, Intercambiar, Trade, Buy, Vender, Sell)
    const widget = encontrarWidgetDerecho();
    const candidatosSubmit = widget
      ? Array.from(widget.querySelectorAll('button.trading-button:not([role="radio"])'))
      : Array.from(document.querySelectorAll('button.trading-button[data-color="blue"]:not([role="radio"]), button.trading-button[data-color="red"]:not([role="radio"]), button.trading-button[data-color="green"]:not([role="radio"])'));

    const btnAccion = candidatosSubmit[candidatosSubmit.length - 1] || null;

    if (!btnAccion) {
      const msg = "No se encontró el botón azul de envío en el panel derecho de Polymarket.";
      mostrarBannerPoly(`⚠️ ${msg}`, "#d97706");
      reportarResultadoMaster({ ok: false, fatal: true, orderId: cfg.oid, accion: cfg.accion, error: msg });
      return;
    }

    // IMPORTANTE: Usar innerText (NO textContent) para ignorar spans ocultos de animación!
    const txtVisible = (btnAccion.innerText || "").replace(/\s+/g, " ").trim().toLowerCase();

    if (txtVisible.includes("depósito") || txtVisible.includes("deposit")) {
      const msg = `Saldo Efectivo insuficiente en Polymarket para cubrir $${cfg.stake} (si ganaste apuestas anteriores, entra a Cartera y dale a «Reclamar» para pasarlo a Efectivo).`;
      mostrarBannerPoly(`⚠️ ${msg}`, "#dc2626");
      reportarResultadoMaster({ ok: false, fatal: true, orderId: cfg.oid, accion: cfg.accion, error: msg });
      return;
    }

    if (txtVisible.includes("iniciar") || txtVisible.includes("log in") || txtVisible.includes("sign in") || txtVisible.includes("conectar") || txtVisible.includes("connect")) {
      const msg = "No has iniciado sesión en Polymarket en este navegador.";
      mostrarBannerPoly(`⚠️ ${msg}`, "#dc2626");
      reportarResultadoMaster({ ok: false, fatal: true, orderId: cfg.oid, accion: cfg.accion, error: msg });
      return;
    }

    if (btnAccion.disabled) {
      const msg = `El botón «${btnAccion.innerText.trim() || "Operar"}» está deshabilitado (monto mínimo en Polymarket suele ser $1.00 o sin liquidez).`;
      mostrarBannerPoly(`⚠️ ${msg}`, "#d97706");
      reportarResultadoMaster({ ok: false, fatal: false, orderId: cfg.oid, accion: cfg.accion, error: msg });
      return;
    }

    const efectivoAntes = leerEfectivoVisible();
    btnAccion.style.outline = "4px solid #34d399";

    // UN SOLO clic limpio sobre el botón de acción (sin doble disparo que pueda cancelar estados)
    try {
      btnAccion.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, view: window }));
      await new Promise(r => setTimeout(r, 60));
      btnAccion.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, view: window }));
      btnAccion.click();
    } catch (e) {
      btnAccion.click();
    }

    // Vigilar hasta 6.5 segundos confirmaciones modales y prueba real de ejecución
    let confirmadaReal = false;
    let errorDetectado = "";

    for (let step = 0; step < 11; step++) {
      await new Promise(r => setTimeout(r, 600));

      // Si aparece un modal de Confirmar / Aprobar de Polymarket, darle clic una vez
      if (step === 1 || step === 3) {
        const btnModal = Array.from(document.querySelectorAll('[role="dialog"] button, button')).find(b => {
          if (b === btnAccion) return false;
          const t = (b.innerText || "").trim().toLowerCase();
          return t === "confirm" || t === "confirmar" || t === "approve" || t === "aprobar" || t === "buy now" || t === "comprar ahora";
        });
        if (btnModal && !btnModal.disabled) {
          btnModal.click();
        }
      }

      // Revisar toasts / notificaciones visibles
      const toastsTxt = Array.from(document.querySelectorAll('[data-sonner-toast], [role="status"], [role="alert"]'))
        .map(el => (el.innerText || "").toLowerCase())
        .join(" | ");

      if (
        toastsTxt.includes("insufficient") ||
        toastsTxt.includes("insuficiente") ||
        toastsTxt.includes("rejected") ||
        toastsTxt.includes("rechazad") ||
        toastsTxt.includes("failed") ||
        toastsTxt.includes("falló") ||
        toastsTxt.includes("minimum") ||
        toastsTxt.includes("mínimo")
      ) {
        errorDetectado = `Polymarket rechazó la orden (${toastsTxt.slice(0, 90)})`;
        break;
      }

      if (
        toastsTxt.includes("bought") ||
        toastsTxt.includes("comprad") ||
        toastsTxt.includes("sold") ||
        toastsTxt.includes("vendid") ||
        toastsTxt.includes("placed") ||
        toastsTxt.includes("filled") ||
        toastsTxt.includes("matched") ||
        toastsTxt.includes("ejecutad") ||
        toastsTxt.includes("éxito") ||
        toastsTxt.includes("success")
      ) {
        confirmadaReal = true;
        break;
      }

      // Verificar si el campo #market-order-amount-input se limpió tras enviarse o si cambió el saldo Efectivo
      const inpNow = document.getElementById("market-order-amount-input");
      const valNow = inpNow ? (inpNow.value || "").replace(/[^0-9.]/g, "") : "";
      const efectivoAhora = leerEfectivoVisible();

      if (step >= 2 && cfg.accion === "BUY" && (!valNow || parseFloat(valNow) === 0)) {
        confirmadaReal = true;
        break;
      }
      if (efectivoAntes && efectivoAhora && efectivoAntes !== efectivoAhora) {
        confirmadaReal = true;
        break;
      }
    }

    if (errorDetectado) {
      mostrarBannerPoly(`❌ ${errorDetectado}`, "#dc2626");
      reportarResultadoMaster({ ok: false, fatal: true, orderId: cfg.oid, accion: cfg.accion, error: errorDetectado });
      return;
    }

    if (!confirmadaReal) {
      const msg = "La orden quedó pendiente de firma o confirmación en Polymarket (revisa la pestaña de Polymarket; si usas billetera externa como MetaMask debes aprobar la firma).";
      mostrarBannerPoly(`⚠️ ${msg}`, "#d97706");
      reportarResultadoMaster({ ok: false, fatal: true, orderId: cfg.oid, accion: cfg.accion, error: msg });
      return;
    }

    marcarOrdenEjecutada(cfg.oid);

    if (cfg.accion === "SELL") {
      mostrarBannerPoly(`💰 ¡VENTA CONFIRMADA EN POLYMARKET («${etiquetaMeta}»)!`, "#d97706");
    } else {
      mostrarBannerPoly(`✅ ¡COMPRA REAL CONFIRMADA ($${cfg.stake}) EN «${etiquetaMeta}»!`, "#059669");
    }

    reportarResultadoMaster({
      ok: true,
      orderId: cfg.oid,
      accion: cfg.accion,
      fillCents: centavosVivos || parseFloat(cfg.cents) || 0,
      cashAfter: leerEfectivoVisible()
    });
  }

  // Escáner real de https://polymarket.com/portfolio cuando el usuario pide auditar sus apuestas reales
  async function escanearCarteraRealSiSolicitado() {
    if (!window.location.pathname.includes("/portfolio")) return;
    if (!window.location.search.includes("polyedge_scan_portfolio=1")) return;

    while (!document.body) {
      await new Promise(r => setTimeout(r, 100));
    }
    mostrarBannerPoly("🔎 Leyendo tus posiciones y resultados reales en Polymarket...", "#0284c7");

    await new Promise(r => setTimeout(r, 3800));

    try {
      const bodyTxt = (document.body.innerText || "").replace(/\r/g, "");
      const mCartera = bodyTxt.match(/(?:Cartera|Portfolio)\s*\n?\s*(\$[\d.,]+)/i);
      const mEfectivo = bodyTxt.match(/(?:Efectivo|Cash)\s*\n?\s*(\$[\d.,]+)/i);

      // Buscar filas o enlaces a /event/ o /sports/ dentro del portafolio
      const links = Array.from(document.querySelectorAll('a[href*="/event/"], a[href*="/sports/"]'));
      const posiciones = [];
      const vistos = new Set();

      for (const a of links) {
        let fila = a.parentElement;
        for (let up = 0; up < 5 && fila; up++) {
          const t = (fila.innerText || "").replace(/\s+/g, " ").trim();
          if (t.length > 18 && (t.includes("$") || t.includes("¢"))) break;
          fila = fila.parentElement;
        }
        if (!fila || vistos.has(fila)) continue;
        vistos.add(fila);

        const rowText = (fila.innerText || "").replace(/\s+/g, " ").trim();
        if (rowText.length < 10 || rowText.length > 360) continue;

        const tieneClaim = /\b(claim|reclamar|redeem|canjear)\b/i.test(rowText);
        posiciones.push({
          titulo: (a.innerText || "").trim() || rowText.slice(0, 70),
          resumen: rowText,
          href: a.href,
          ganadaParaReclamar: tieneClaim
        });
      }

      const hayBotonClaimGlobal = Array.from(document.querySelectorAll("button")).some(b =>
        /\b(claim|reclamar|redeem)\b/i.test((b.innerText || "").trim())
      );

      enviarMensajeExtensionPoly({
        type: "POLYEDGE_PORTFOLIO_DATA",
        ok: true,
        cartera: mCartera ? mCartera[1] : "",
        efectivo: mEfectivo ? mEfectivo[1] : "",
        hayPremiosPorReclamar: hayBotonClaimGlobal,
        posiciones: posiciones.slice(0, 20)
      });

      mostrarBannerPoly(`✅ Cartera sincronizada con PolyEdge (${posiciones.length} posiciones detectadas).`, "#059669");
    } catch (e) {
      enviarMensajeExtensionPoly({
        type: "POLYEDGE_PORTFOLIO_DATA",
        ok: false,
        error: String(e)
      });
    }
  }

  function tokensLimpiosComboPoly(s) {
    const stop = new Set(["fc", "cf", "sc", "ac", "club", "team", "esports", "gaming", "the", "city", "united", "de", "al", "fk", "sk", "bc", "hc"]);
    return String(s || "")
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(w => w.length >= 3 && !stop.has(w));
  }

  function contarPatasVisiblesEnComboRail() {
    return Array.from(document.querySelectorAll("[data-combo-rail-leg]")).filter(esElementoVisiblePoly).length;
  }

  function estaSlugEnComboRailVisible(slug) {
    if (!slug) return false;
    return Array.from(document.querySelectorAll(`[data-combo-rail-group="sports:${slug}"]`)).some(esElementoVisiblePoly);
  }

  async function escribirEnLupaCombosPoly(termino) {
    // IMPORTANTE: #sports-search-input es ÚNICO en la lista de Combos, mientras que label[data-slot="search-input"] tiene un duplicado en la barra superior!
    let inp = document.getElementById("sports-search-input");
    if (!inp) {
      for (let w = 0; w < 16; w++) {
        await new Promise(r => setTimeout(r, 200));
        inp = document.getElementById("sports-search-input");
        if (inp) break;
      }
    }
    const labelSearch = inp
      ? inp.closest('label[data-slot="search-input"]')
      : Array.from(document.querySelectorAll('main label[data-slot="search-input"]')).find(esElementoVisiblePoly);

    if (labelSearch && (!inp || inp.getBoundingClientRect().width < 25)) {
      labelSearch.click();
      await new Promise(r => setTimeout(r, 140));
      inp = document.getElementById("sports-search-input") || labelSearch.querySelector("input");
    }
    if (!inp) return false;

    try { inp.focus(); } catch (e) {}
    await new Promise(r => setTimeout(r, 120));
    setReactInputValue(inp, termino);
    return true;
  }

  function construirHrefDirectoComboPoly(leg, prefijoIdioma) {
    const slug = String((leg && leg.slug) || "").trim();
    if (!slug) return "";
    const pref = (slug.split("-")[0] || "").toLowerCase();
    const esEsport = ["dota2", "dota", "cs2", "csgo", "lol", "val", "cod", "rl", "sc2", "mlbb", "ow", "r6"].includes(pref) || leg.sportCat === "esports";
    const folderMap = { dota2: "dota-2", val: "valorant", lol: "league-of-legends", fl1: "ligue-1", lal: "laliga" };
    const catPath = folderMap[pref] || pref || "sports";
    return `${prefijoIdioma}/combos/${esEsport ? "esports" : "sports"}/${catPath}/${slug}`;
  }

  async function limpiarLupaCombosPoly() {
    const inp = document.getElementById("sports-search-input");
    const scopeLabel = inp ? (inp.closest('label[data-slot="search-input"]') || document) : document;
    const btnClear = Array.from(scopeLabel.querySelectorAll('button[aria-label="Clear search"]')).find(esElementoVisiblePoly);
    if (btnClear) {
      btnClear.click();
      await new Promise(r => setTimeout(r, 260));
      return;
    }
    if (inp && inp.value) {
      setReactInputValue(inp, "");
      await new Promise(r => setTimeout(r, 260));
    }
  }

  function encontrarTarjetaPartidoEnListaCombos(leg) {
    const t0 = tokensLimpiosComboPoly(leg.polyTeam0 || leg.home);
    const t1 = tokensLimpiosComboPoly(leg.polyTeam1 || leg.away);

    // 1) Coincidencia exacta por slug en el enlace overlay <a href*="<slug>"> de la tarjeta (sin tope de <=9 botones para soportar Fútbol de 14 nodos / 7 visibles!)
    if (leg.slug) {
      const links = Array.from(document.querySelectorAll(`a[href*="${leg.slug}"]`));
      for (const a of links) {
        let curr = a.parentElement;
        for (let u = 0; u < 8 && curr; u++) {
          const visBtns = Array.from(curr.querySelectorAll("button.trading-button")).filter(esElementoVisiblePoly);
          if (visBtns.length >= 2 && visBtns.length <= 10 && esElementoVisiblePoly(curr)) {
            return { card: curr, hrefDetalle: a.getAttribute("href") || "" };
          }
          curr = curr.parentElement;
        }
      }
    }

    // 2) Respaldo por tokens de ambos equipos dentro de tarjetas visibles en main
    if (t0.length && t1.length) {
      const bloques = Array.from(document.querySelectorAll("main div, main section, main article, div")).filter(el => {
        if (!esElementoVisiblePoly(el)) return false;
        const visBtns = Array.from(el.querySelectorAll("button.trading-button")).filter(esElementoVisiblePoly);
        return visBtns.length >= 2 && visBtns.length <= 8;
      });
      let mejor = null;
      let menorTam = Infinity;
      for (const b of bloques) {
        const txt = (b.innerText || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        if (txt.length > 560) continue;
        if (t0.some(w => txt.includes(w)) && t1.some(w => txt.includes(w)) && txt.length < menorTam) {
          menorTam = txt.length;
          mejor = b;
        }
      }
      if (mejor) {
        const aLink = mejor.querySelector('a[href*="/combos/"]');
        return { card: mejor, hrefDetalle: aLink ? (aLink.getAttribute("href") || "") : "" };
      }
    }

    return null;
  }

  // En /es/combos los botones sin marcar SIEMPRE traen data-combo-state="addable"; al seleccionarse pasan a "added" (tarjetas/totales) o null (moneyline dedicado)!
  function esBotonComboClickeable(btn) {
    if (!btn || btn.disabled) return false;
    return btn.getAttribute("data-combo-state") === "addable";
  }

  function estaBotonComboYaAgregado(btn) {
    if (!btn) return false;
    const st = btn.getAttribute("data-combo-state");
    return st === "added" || st === null;
  }

  function estaBotonComboVisualmenteSeleccionado(btn) {
    if (!btn) return false;
    const st = btn.getAttribute("data-combo-state");
    if (st === "added" || st === null) return true;
    const bg = (btn.style && btn.style.getPropertyValue("--btn-background")) || "";
    return bg.trim().length > 0;
  }

  // Clic "realista": los botones 3D de Polymarket (data-tapstate) usan un gesto tipo framer-motion que DESCARTA PointerEvents sin
  // pointerType="mouse" / isPrimary=true / coordenadas. Por eso btn.click() y los eventos simples no hacían nada.
  function dispararTapRealistaPoly(el) {
    if (!el) return;
    try { el.scrollIntoView({ behavior: "instant", block: "center" }); } catch (e) {}
    const r = el.getBoundingClientRect();
    const x = Math.round(r.left + r.width / 2);
    const y = Math.round(r.top + r.height / 2);
    const destino = document.elementFromPoint(x, y) || el;
    const objetivo = el.contains(destino) ? destino : el;
    const base = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, screenX: x, screenY: y };
    const ptr = Object.assign({}, base, { pointerId: 1, pointerType: "mouse", isPrimary: true, width: 1, height: 1, pressure: 0.5 });
    try {
      objetivo.dispatchEvent(new PointerEvent("pointerover", ptr));
      objetivo.dispatchEvent(new PointerEvent("pointerenter", Object.assign({}, ptr, { bubbles: false })));
      objetivo.dispatchEvent(new MouseEvent("mouseover", base));
      objetivo.dispatchEvent(new PointerEvent("pointermove", ptr));
      objetivo.dispatchEvent(new PointerEvent("pointerdown", Object.assign({}, ptr, { button: 0, buttons: 1 })));
      objetivo.dispatchEvent(new MouseEvent("mousedown", Object.assign({}, base, { button: 0, buttons: 1, detail: 1 })));
      try { el.focus({ preventScroll: true }); } catch (e) {}
      objetivo.dispatchEvent(new PointerEvent("pointerup", Object.assign({}, ptr, { button: 0, buttons: 0, pressure: 0 })));
      objetivo.dispatchEvent(new MouseEvent("mouseup", Object.assign({}, base, { button: 0, buttons: 0, detail: 1 })));
      objetivo.dispatchEvent(new MouseEvent("click", Object.assign({}, base, { button: 0, buttons: 0, detail: 1 })));
    } catch (e) {
      try { el.click(); } catch (e2) {}
    }
  }

  // Respaldo: invocar directamente los handlers de React del botón (world: MAIN permite leer __reactProps$)
  function invocarHandlersReactPoly(el) {
    let usados = [];
    let nodo = el;
    for (let up = 0; up < 4 && nodo; up++) {
      const key = Object.keys(nodo).find(k => k.startsWith("__reactProps$"));
      const props = key ? nodo[key] : null;
      if (props) {
        const r = nodo.getBoundingClientRect();
        const fake = {
          type: "click", button: 0, buttons: 0, pointerType: "mouse", isPrimary: true, pointerId: 1,
          clientX: r.left + r.width / 2, clientY: r.top + r.height / 2,
          target: el, currentTarget: nodo, nativeEvent: { isTrusted: true },
          preventDefault() {}, stopPropagation() {}, isDefaultPrevented: () => false, isPropagationStopped: () => false, persist() {}
        };
        for (const h of ["onPointerDown", "onPointerUp", "onTapStart", "onTap", "onClick"]) {
          if (typeof props[h] === "function") {
            try { props[h](Object.assign({}, fake, { type: h.replace(/^on/, "").toLowerCase() })); usados.push(`${up}:${h}`); } catch (e) {}
          }
        }
        if (usados.length) break;
      }
      nodo = nodo.parentElement;
    }
    return usados.join(",");
  }

  async function esperarCambioComboPoly(btn, slug, patasAntes, ms) {
    const pasos = Math.ceil(ms / 200);
    for (let w = 0; w < pasos; w++) {
      await new Promise(r => setTimeout(r, 200));
      const st = btn.getAttribute("data-combo-state");
      const bg = ((btn.style && btn.style.getPropertyValue("--btn-background")) || "").trim();
      if ((slug && estaSlugEnComboRailVisible(slug)) || (typeof patasAntes === "number" && contarPatasVisiblesEnComboRail() > patasAntes) || st === "added" || st === null || bg.length > 0) {
        return true;
      }
    }
    return false;
  }

  async function clickSeguroBotonComboPoly(btn, slug, patasAntes) {
    if (!btn) return { ok: false, info: "sin_boton" };
    if (slug && estaSlugEnComboRailVisible(slug)) return { ok: true, info: "ya_en_rail" };
    const st0 = btn.getAttribute("data-combo-state");
    if (st0 === "disabled") return { ok: false, info: "disabled" };
    if (st0 === "added" || st0 === null) return { ok: true, info: `ya_${String(st0)}` };

    // Método 1: tap realista con pointerType mouse + coordenadas
    dispararTapRealistaPoly(btn);
    if (await esperarCambioComboPoly(btn, slug, patasAntes, 2200)) return { ok: true, info: "tap_ok" };

    // Método 2 (solo si sigue intacto en "addable"): handlers React directos
    if (btn.getAttribute("data-combo-state") === "addable") {
      const usados = invocarHandlersReactPoly(btn);
      if (await esperarCambioComboPoly(btn, slug, patasAntes, 2200)) return { ok: true, info: `react_ok(${usados})` };
      return { ok: false, info: `react_fail(${usados || "sin_props"})` };
    }
    return { ok: false, info: `tap_fail:${String(btn.getAttribute("data-combo-state"))}` };
  }

  // (versión anterior conservada abajo por compatibilidad, ya no se usa)
  async function clickSeguroBotonComboPolyLegacy(btn, slug, patasAntes) {
    if (!btn) return { ok: false, info: "sin_boton" };
    if (slug && estaSlugEnComboRailVisible(slug)) return { ok: true, info: "ya_en_rail" };

    const stAntes = btn.getAttribute("data-combo-state");
    if (stAntes === "disabled") return { ok: false, info: "disabled" };
    if (stAntes === "added" || stAntes === null) {
      return { ok: true, info: `ya_${String(stAntes)}` };
    }

    // Disparar exactamente UN ciclo completo sobre el <button> (sin 2do clic de respaldo que pueda destildarlo)
    const innerSpan = btn.querySelector("span.trading-button-text") || btn;
    dispararClickLimpioUnico(innerSpan);

    // Esperar hasta 4.2 segundos a que Polymarket resuelva api.defi.polymarket.com y actualice el DOM/riel
    for (let w = 0; w < 17; w++) {
      await new Promise(r => setTimeout(r, 250));
      const stAhora = btn.getAttribute("data-combo-state");
      const bgAhora = ((btn.style && btn.style.getPropertyValue("--btn-background")) || "").trim();
      const railAhora = contarPatasVisiblesEnComboRail();
      if (
        (slug && estaSlugEnComboRailVisible(slug)) ||
        (typeof patasAntes === "number" && railAhora > patasAntes) ||
        stAhora === "added" ||
        stAhora === null ||
        bgAhora.length > 0
      ) {
        return { ok: true, info: `ok:${String(stAntes)}->${String(stAhora)}(rail=${railAhora})` };
      }
    }

    const stFin = btn.getAttribute("data-combo-state");
    const bgFin = ((btn.style && btn.style.getPropertyValue("--btn-background")) || "").trim();
    return {
      ok: false,
      info: `sin_cambio:${String(stAntes)}->${String(stFin)},bg=${bgFin || "none"},rail=${contarPatasVisiblesEnComboRail()}`
    };
  }

  function clickUnicoBotonComboPoly(btn) {
    if (!btn || !esBotonComboClickeable(btn)) return;
    const innerSpan = btn.querySelector("span.trading-button-text") || btn.querySelector("span") || btn;
    dispararClickLimpioUnico(innerSpan);
  }

  function encontrarFilaTotalesEnDetalleCombo() {
    const headings = Array.from(document.querySelectorAll("h2, h3, h4, span, p, div"));
    for (const h of headings) {
      if (h.children.length > 2) continue;
      const txt = (h.textContent || "").trim().toLowerCase();
      if (txt === "totales" || txt === "totals" || txt === "total" || txt === "game total") {
        let curr = h.parentElement;
        for (let up = 0; up < 7 && curr; up++) {
          const tBtns = Array.from(curr.querySelectorAll("button.trading-button")).filter(esElementoVisiblePoly);
          if (tBtns.length === 2) {
            return curr;
          }
          if (tBtns.length > 2) break;
          curr = curr.parentElement;
        }
      }
    }
    return null;
  }

  async function seleccionarPataEnPaginaDetalleCombo(leg, patasAntes) {
    if (leg.tipo === "OU" && leg.linea) {
      const rowTotals = encontrarFilaTotalesEnDetalleCombo() || encontrarTarjetaTotalsCompleta();
      if (!rowTotals) return { btn: null, res: { ok: false, info: "no_totals_row" } };

      try { rowTotals.scrollIntoView({ behavior: "instant", block: "center" }); } catch (e) {}
      await new Promise(r => setTimeout(r, 150));

      const buscarBtnOuActual = () => {
        const esOver = leg.side !== "UNDER";
        const pref = esOver ? "o" : "u";
        const pal = esOver ? "over" : "under";
        return Array.from(rowTotals.querySelectorAll("button.trading-button")).filter(esElementoVisiblePoly).find(b => {
          const t = (b.innerText || "").replace(/\s+/g, " ").trim().toLowerCase();
          return t.includes(leg.linea) && (t.startsWith(`${pref} `) || t.startsWith(`${pref}${leg.linea}`) || t.startsWith(pal));
        }) || null;
      };

      let btnOuDet = buscarBtnOuActual();
      if (!btnOuDet) {
        // Buscar la tira hermana de líneas (ej. 202.5 ... 250.5 + Previous lines / Next lines) debajo de rowTotals
        const contenedorTira =
          (rowTotals.nextElementSibling && rowTotals.nextElementSibling.querySelectorAll("button").length >= 2 ? rowTotals.nextElementSibling : null) ||
          rowTotals.parentElement ||
          rowTotals;

        for (let pag = 0; pag < 4 && !btnOuDet; pag++) {
          const lineBtns = Array.from(contenedorTira.querySelectorAll("button")).filter(
            b => !b.classList.contains("trading-button") && esElementoVisiblePoly(b)
          );
          const btnLin = lineBtns.find(b => (b.textContent || "").trim() === leg.linea);
          if (btnLin) {
            dispararClickLimpioUnico(btnLin.querySelector("p, span") || btnLin);
            for (let w = 0; w < 7; w++) {
              await new Promise(r => setTimeout(r, 180));
              btnOuDet = buscarBtnOuActual();
              if (btnOuDet) break;
            }
            break;
          }
          // Si la línea es menor o mayor que las visibles en la tira, avanzar el carrusel
          const numsVis = lineBtns.map(b => parseFloat((b.textContent || "").trim())).filter(n => !isNaN(n));
          const targetNum = parseFloat(leg.linea);
          if (!numsVis.length || isNaN(targetNum)) break;
          const irPrev = targetNum < Math.min(...numsVis);
          const btnNav = Array.from(contenedorTira.querySelectorAll("button")).find(b => {
            const al = (b.getAttribute("aria-label") || "").toLowerCase();
            return irPrev ? al.includes("previous") : al.includes("next");
          });
          if (!btnNav || btnNav.disabled) break;
          dispararClickLimpioUnico(btnNav);
          await new Promise(r => setTimeout(r, 240));
        }
      }

      if (btnOuDet) {
        btnOuDet.style.outline = "3px solid #a855f7";
        const res = await clickSeguroBotonComboPoly(btnOuDet, leg.slug, patasAntes);
        return { btn: btnOuDet, res };
      }
      return { btn: null, res: { ok: false, info: "no_ou_btn" } };
    }

    // Moneyline / 1x2 en página dedicada (#moneyline-button-section existe en 100% de partidos 2-way y 3-way)
    const secMl = Array.from(document.querySelectorAll("#moneyline-button-section")).find(esElementoVisiblePoly) || encontrarTarjetaMoneyline();
    if (!secMl) return { btn: null, res: { ok: false, info: "no_ml_section" } };

    try { secMl.scrollIntoView({ behavior: "instant", block: "center" }); } catch (e) {}
    await new Promise(r => setTimeout(r, 150));

    const mlBtns = Array.from(secMl.querySelectorAll("button.trading-button")).filter(b => !b.disabled && esElementoVisiblePoly(b));
    if (mlBtns.length < 2) return { btn: null, res: { ok: false, info: `ml_btns=${mlBtns.length}` } };

    const es3Way = mlBtns.length === 3;
    let elegido = null;
    const targetTxt = (leg.subq || leg.outcome || "").toLowerCase();
    if ((leg.comboSlot === "DRAW" || /\b(draw|empate)\b/i.test(targetTxt)) && es3Way) {
      elegido = mlBtns[1];
    } else if (leg.abbr) {
      const ab = leg.abbr.toLowerCase();
      elegido = mlBtns.find(b => (b.innerText || "").replace(/\s+/g, "").toLowerCase().startsWith(ab));
    }
    if (!elegido) {
      const words = tokensLimpiosComboPoly(targetTxt);
      if (words.length) {
        elegido = mlBtns.find(b => {
          const bt = (b.innerText || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          return words.some(w => bt.includes(w));
        });
      }
    }
    if (!elegido) {
      elegido = leg.comboSlot === "TOP" ? mlBtns[0] : mlBtns[es3Way ? 2 : 1];
    }
    if (elegido) {
      elegido.style.outline = "3px solid #a855f7";
      const res = await clickSeguroBotonComboPoly(elegido, leg.slug, patasAntes);
      return { btn: elegido, res };
    }
    return { btn: null, res: { ok: false, info: "no_ml_match" } };
  }

  function clickearBotonEnTarjetaListaCombos(cardInfo, leg) {
    if (!cardInfo || !cardInfo.card) return { btn: null, necesitaDetalleHref: "" };
    const tarjetaPartido = cardInfo.card;

    try { tarjetaPartido.scrollIntoView({ behavior: "instant", block: "center" }); } catch (e) {}
    tarjetaPartido.style.outline = "2px solid #c084fc";
    tarjetaPartido.style.borderRadius = "12px";

    // IMPORTANTE: Filtrar SOLO botones visibles!
    // En 2-way hay 6 visibles columna por columna: [0: Top ML, 1: Bot ML, 2: Top Spread, 3: Bot Spread, 4: Over, 5: Under]
    // En 3-way Fútbol hay 7 visibles columna por columna: [0: Top Win, 1: Draw, 2: Bot Win, 3: Top Spread, 4: Bot Spread, 5: Over, 6: Under]
    const visBtns = Array.from(tarjetaPartido.querySelectorAll("button.trading-button")).filter(b => !b.disabled && esElementoVisiblePoly(b));
    if (visBtns.length < 2) return { btn: null, necesitaDetalleHref: "" };

    if (leg.tipo === "OU" && leg.linea) {
      const esOver = leg.side !== "UNDER";
      const pref = esOver ? "o" : "u";
      const pal = esOver ? "over" : "under";
      const btnOu = visBtns.find(b => {
        const t = (b.innerText || "").replace(/\s+/g, " ").trim().toLowerCase();
        return t.includes(leg.linea) && (t.startsWith(`${pref} `) || t.startsWith(`${pref}${leg.linea}`) || t.startsWith(pal));
      });
      if (btnOu) {
        btnOu.style.outline = "3px solid #a855f7";
        clickUnicoBotonComboPoly(btnOu);
        return { btn: btnOu, necesitaDetalleHref: "" };
      }
      // Si la tarjeta muestra otra línea principal (ej. 51.5 y buscamos 49.5), abrir el enlace oficial de detalle de la tarjeta!
      return { btn: null, necesitaDetalleHref: cardInfo.hrefDetalle || "" };
    }

    // Seleccionar ESTRICTAMENTE de la columna Moneyline (primeros 2 botones en 2-way o primeros 3 en 3-way Fútbol), jamás Spread ni Total!
    const es3Way = visBtns.length === 7 || visBtns.length === 3 || visBtns.some(b => /^\s*(draw|empate)\b/i.test((b.innerText || "").trim()));
    const mlBtns = visBtns.slice(0, es3Way ? 3 : 2);

    let elegido = null;
    const targetTxt = (leg.subq || leg.outcome || "").toLowerCase();
    if ((leg.comboSlot === "DRAW" || /\b(draw|empate)\b/i.test(targetTxt)) && es3Way) {
      elegido = mlBtns[1];
    }
    if (!elegido && leg.abbr) {
      const ab = leg.abbr.toLowerCase();
      elegido = mlBtns.find(b => (b.innerText || "").replace(/\s+/g, "").toLowerCase().startsWith(ab));
    }
    if (!elegido) {
      const targetWords = tokensLimpiosComboPoly(targetTxt);
      if (targetWords.length) {
        elegido = mlBtns.find(b => {
          const bt = (b.innerText || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          return targetWords.some(w => bt.includes(w));
        });
      }
    }
    if (!elegido) {
      // Posición exacta verificada en Polymarket: Top Row = polyTeam0 (mlBtns[0]), Bottom Row = polyTeam1 (mlBtns[1 o 2])
      if (leg.comboSlot === "TOP") {
        elegido = mlBtns[0];
      } else if (leg.comboSlot === "BOT") {
        elegido = mlBtns[es3Way ? 2 : 1];
      } else {
        const t0 = tokensLimpiosComboPoly(leg.polyTeam0 || leg.home);
        const t1 = tokensLimpiosComboPoly(leg.polyTeam1 || leg.away);
        const tw = tokensLimpiosComboPoly(targetTxt);
        if (tw.some(w => t0.includes(w))) elegido = mlBtns[0];
        else if (tw.some(w => t1.includes(w))) elegido = mlBtns[es3Way ? 2 : 1];
      }
    }

    if (!elegido) return { btn: null, necesitaDetalleHref: "" };

    elegido.style.outline = "3px solid #a855f7";
    clickUnicoBotonComboPoly(elegido);
    return { btn: elegido, necesitaDetalleHref: "" };
  }

  async function ejecutarComboNativoPolymarket(comboCfg) {
    while (!document.body) {
      await new Promise(r => setTimeout(r, 100));
    }

    if (comboCfg.oid && yaFueEjecutadaOrden(comboCfg.oid)) {
      try { sessionStorage.removeItem(POLY_COMBO_STORAGE_KEY); } catch (e) {}
      mostrarBannerPoly("🛡️ Este Combo de Polymarket ya fue ejecutado.", "#7e22ce");
      return;
    }

    const path = window.location.pathname || "";
    const prefijoIdioma = /^\/es(\/|$)/.test(path) ? "/es" : "";

    // Si estamos fuera de /combos, entrar a /combos primero
    if (!path.includes("/combos")) {
      mostrarBannerPoly("🟣 Abriendo constructor oficial «Crear un combo» de Polymarket...", "#7e22ce");
      window.location.href = `${prefijoIdioma}/combos`;
      return;
    }

    const totalMeta = comboCfg.legs.length;

    // Saltar cualquier pata que ya esté visible en el cupón Combo derecho (solo después de haber limpiado el cupón inicial)
    while (comboCfg.clearedOnce && comboCfg.stepIdx < comboCfg.legs.length && estaSlugEnComboRailVisible(comboCfg.legs[comboCfg.stepIdx].slug)) {
      comboCfg.stepIdx += 1;
      guardarProgresoComboPoly(comboCfg);
    }

    const legActual = comboCfg.legs[comboCfg.stepIdx];
    const enPaginaDetalleActual = Boolean(legActual && legActual.slug && path.includes(legActual.slug));

    // Si NO estamos en la ficha dedicada de la pata actual, saltar DIRECTO a su URL oficial (/es/combos/sports/<pref>/<slug>) SIN perder 20s en la lupa de 573 partidos!
    if (legActual && !enPaginaDetalleActual) {
      const hrefDirecto = legActual.comboEnabled !== false ? construirHrefDirectoComboPoly(legActual, prefijoIdioma) : "";
      if (hrefDirecto && !(comboCfg.triedDirectSlug || {})[legActual.slug]) {
        comboCfg.triedDirectSlug = comboCfg.triedDirectSlug || {};
        comboCfg.triedDirectSlug[legActual.slug] = true;
        guardarProgresoComboPoly(comboCfg);
        mostrarBannerPoly(`🟣 Abriendo Partido ${comboCfg.stepIdx + 1}/${totalMeta}: «${legActual.etiqueta}»...`, "#7e22ce");
        window.location.href = hrefDirecto;
        return;
      }
      // Si ya se intentó abrir su URL directa y Polymarket redirigió fuera (partido cerrado/no elegible), avanzar a la siguiente pata sin bucle
      comboCfg.stepIdx += 1;
      guardarProgresoComboPoly(comboCfg);
      if (comboCfg.stepIdx < comboCfg.legs.length) {
        const sigLeg = comboCfg.legs[comboCfg.stepIdx];
        const sigHref = construirHrefDirectoComboPoly(sigLeg, prefijoIdioma) || `${prefijoIdioma}/combos`;
        comboCfg.triedDirectSlug = comboCfg.triedDirectSlug || {};
        comboCfg.triedDirectSlug[sigLeg.slug] = true;
        guardarProgresoComboPoly(comboCfg);
        window.location.href = sigHref;
        return;
      }
    }

    if (enPaginaDetalleActual && legActual) {
      // 1) Esperar hidratación completa de botones (con data-combo-state / data-tapstate) + rehidratación del riel derecho de Combo
      mostrarBannerPoly(`🟣 Partido ${comboCfg.stepIdx + 1}/${totalMeta}: preparando «${legActual.etiqueta}»...`, "#7e22ce");
      for (let w = 0; w < 44; w++) {
        const hayBtnsHidratados = Array.from(
          document.querySelectorAll("#moneyline-button-section button.trading-button, main button.trading-button")
        ).some(b => esElementoVisiblePoly(b) && (b.hasAttribute("data-combo-state") || b.hasAttribute("data-tapstate")));
        const hayRail = Boolean(document.querySelector('[data-combo-rail-scroll-content="true"], [data-combo-rail-leg]'));
        if (hayBtnsHidratados && hayRail) break;
        await new Promise(r => setTimeout(r, 220));
      }
      // Dar 650ms para que Polymarket rehidrate en el riel derecho las selecciones previas guardadas
      await new Promise(r => setTimeout(r, 650));

      // 2) Limpiar selecciones viejas del cupón Combo UNA SOLA VEZ antes de marcar la Pata #1
      if (!comboCfg.clearedOnce) {
        if (contarPatasVisiblesEnComboRail() > 0) {
          const btnBorrarTodo = Array.from(document.querySelectorAll("button")).find(b => {
            if (!esElementoVisiblePoly(b)) return false;
            const t = (b.innerText || "").trim().toLowerCase();
            return t === "borrar todo" || t === "clear all" || t === "clear";
          });
          if (btnBorrarTodo) {
            dispararClickLimpioUnico(btnBorrarTodo);
            await new Promise(r => setTimeout(r, 450));
          } else {
            const btnsQuitar = Array.from(document.querySelectorAll('button[aria-label*="Quitar" i], button[aria-label*="Remove" i]')).filter(esElementoVisiblePoly);
            for (const bq of btnsQuitar) {
              dispararClickLimpioUnico(bq);
              await new Promise(r => setTimeout(r, 180));
            }
          }
        }
        comboCfg.clearedOnce = true;
        guardarProgresoComboPoly(comboCfg);
      }

      // 3) Marcar la selección de este partido con UN SOLO clic (esperando hasta que api.defi.polymarket.com responda)
      mostrarBannerPoly(`🟣 Marcando (${comboCfg.stepIdx + 1}/${totalMeta}): «${legActual.etiqueta}» (${legActual.titulo})...`, "#7e22ce");
      const patasAntes = contarPatasVisiblesEnComboRail();
      let diagInfo = "pendiente";
      let yaClicado = false;

      // Esperar hasta que exista la sección hidratada y el botón tenga React props montados
      for (let w = 0; w < 12; w++) {
        const secCheck = Array.from(document.querySelectorAll("#moneyline-button-section")).find(esElementoVisiblePoly);
        const hayBtnConState = secCheck && Array.from(secCheck.querySelectorAll("button.trading-button")).some(b => {
          const st = b.getAttribute("data-combo-state");
          return st === "addable" || st === "added" || st === "disabled" || estaBotonComboVisualmenteSeleccionado(b);
        });
        if (legActual.tipo === "OU" || hayBtnConState) break;
        await new Promise(r => setTimeout(r, 250));
      }

      if (!yaClicado && !estaSlugEnComboRailVisible(legActual.slug)) {
        yaClicado = true;
        const { res } = await seleccionarPataEnPaginaDetalleCombo(legActual, patasAntes);
        diagInfo = (res && res.info) || "desconocido";
      } else {
        diagInfo = "ya_en_rail";
      }

      comboCfg.diagLog = comboCfg.diagLog || [];
      comboCfg.diagLog.push(`#${comboCfg.stepIdx + 1}:${diagInfo}`);
      comboCfg.stepIdx += 1;
      guardarProgresoComboPoly(comboCfg);

      // 4) Si falta otra pata, saltar DIRECTO a la ficha dedicada del siguiente partido (sin volver a la lista pesada de /es/combos!)
      if (comboCfg.stepIdx < comboCfg.legs.length) {
        const sigLeg = comboCfg.legs[comboCfg.stepIdx];
        const sigHref = construirHrefDirectoComboPoly(sigLeg, prefijoIdioma);
        if (sigHref) {
          comboCfg.triedDirectSlug = comboCfg.triedDirectSlug || {};
          comboCfg.triedDirectSlug[sigLeg.slug] = true;
          guardarProgresoComboPoly(comboCfg);
          mostrarBannerPoly(`🟣 ¡Listo #${comboCfg.stepIdx}! Abriendo Partido ${comboCfg.stepIdx + 1}/${totalMeta}: «${sigLeg.etiqueta}»...`, "#7e22ce");
          await new Promise(r => setTimeout(r, 380));
          window.location.href = sigHref;
          return;
        }
      }
    }

    // Ya terminamos de marcar las patas -> colocar el importe $ ahí mismo en el bloque derecho de orden del Combo!
    const diagResumen = Array.isArray(comboCfg.diagLog) && comboCfg.diagLog.length ? ` [${comboCfg.diagLog.join(" | ")}]` : "";
    try { sessionStorage.removeItem(POLY_COMBO_STORAGE_KEY); } catch (e) {}

    // Esperar hasta 3.5s por si la última pata está terminando de responder api.defi.polymarket.com en el riel derecho
    let patasFinales = contarPatasVisiblesEnComboRail();
    for (let w = 0; w < 14 && patasFinales < 2; w++) {
      await new Promise(r => setTimeout(r, 250));
      patasFinales = contarPatasVisiblesEnComboRail();
    }

    if (patasFinales < 2) {
      mostrarBannerPoly(`⚠️ Solo ${patasFinales} selección entró al Combo de Polymarket.${diagResumen}`, "#d97706");
      return;
    }

    let orderBlock = null;
    for (let w = 0; w < 16; w++) {
      orderBlock = Array.from(document.querySelectorAll('[data-combo-rail-order-block="true"]')).find(esElementoVisiblePoly);
      if (orderBlock) break;
      await new Promise(r => setTimeout(r, 250));
    }

    const scopeOrden = orderBlock || document;
    const inputCombo =
      Array.from(scopeOrden.querySelectorAll('input[aria-label*="combo" i], input[placeholder*="$0"], input[inputmode="decimal"]')).find(esElementoVisiblePoly) || null;

    if (inputCombo && comboCfg.stake) {
      const wrap = inputCombo.parentElement || inputCombo;
      wrap.style.outline = "3px solid #c084fc";
      wrap.style.borderRadius = "10px";
      try {
        inputCombo.focus();
        document.execCommand("selectAll", false, null);
        document.execCommand("insertText", false, String(comboCfg.stake));
      } catch (e) {}
      await new Promise(r => setTimeout(r, 180));
      const valActual = (inputCombo.value || "").replace(/[^0-9.]/g, "");
      if (!valActual || parseFloat(valActual) <= 0) {
        setReactInputValue(inputCombo, "");
        await new Promise(r => setTimeout(r, 100));
        setReactInputValue(inputCombo, String(comboCfg.stake));
      }
      await new Promise(r => setTimeout(r, 450));
    }

    await new Promise(r => setTimeout(r, 400));
    let multTxt = "";
    const slotPayout = Array.from(document.querySelectorAll('[data-combo-rail-payout-state-slot="fixed"]')).find(esElementoVisiblePoly);
    if (slotPayout) {
      const m = (slotPayout.innerText || "").replace(/\s+/g, " ").match(/(\d+(?:\.\d+)?x)/i);
      if (m) multTxt = ` · Multiplicador Poly: ${m[1]}`;
    }

    const btnComprarCombo = Array.from(document.querySelectorAll("button.trading-button[data-combo-rail-action-state]")).find(esElementoVisiblePoly);
    if (btnComprarCombo) {
      btnComprarCombo.style.outline = "4px solid #c084fc";
      btnComprarCombo.style.boxShadow = "0 0 22px rgba(192, 132, 252, 0.85)";
      if (comboCfg.master && btnComprarCombo.getAttribute("aria-disabled") !== "true" && !btnComprarCombo.disabled) {
        if (comboCfg.oid) marcarOrdenEjecutada(comboCfg.oid);
        dispararClickLimpioUnico(btnComprarCombo);
        mostrarBannerPoly(`🟣 ¡COMBO DE ${patasFinales} PARTIDOS ENVIADO EN POLYMARKET ($${comboCfg.stake}${multTxt})!`, "#7e22ce");
        return;
      }
    }

    mostrarBannerPoly(
      `🟣 ¡COMBO POLYMARKET (${patasFinales} PARTIDOS) LISTO ($${comboCfg.stake}${multTxt})! Dale a «Comprar combo» a la derecha.`,
      "#7e22ce"
    );
  }

  let ejecutandoPoly = false;

  async function ejecutarAutoSeleccionPolymarket() {
    escanearCarteraRealSiSolicitado();

    if (ejecutandoPoly) return;
    const comboCfg = capturarComboPolymarket();
    if (comboCfg) {
      ejecutandoPoly = true;
      try {
        await ejecutarComboNativoPolymarket(comboCfg);
      } finally {
        ejecutandoPoly = false;
      }
      return;
    }

    const cfg = capturarConfigPolymarket();
    if (!cfg) return;

    ejecutandoPoly = true;
    try {
      while (!document.body) {
        await new Promise(r => setTimeout(r, 100));
      }

      if (cfg.master && cfg.oid && yaFueEjecutadaOrden(cfg.oid)) {
        try { sessionStorage.removeItem(POLY_STORAGE_KEY); } catch (e) {}
        mostrarBannerPoly(`🛡️ Jugada Master ya ejecutada.`, "#047857");
        reportarResultadoMaster({ ok: true, orderId: cfg.oid, accion: cfg.accion, duplicate: true });
        return;
      }

      const etiquetaMeta = cfg.tipo === "ML"
        ? `Ganador: ${cfg.outcome || cfg.abbr}`
        : (cfg.tipo === "BINARY"
            ? (cfg.subq ? `${cfg.subq} → ${cfg.outcome}` : (cfg.outcome || "Opción"))
            : (cfg.tipo === "SPREAD"
                ? `${cfg.outcome || cfg.abbr} ${cfg.linea}`
                : `${cfg.side === "UNDER" ? "UNDER / U" : "OVER / O"} ${cfg.linea}`));

      mostrarBannerPoly(
        `${cfg.master ? "🚀 [MASTER v2.0] Ejecutando" : "Marcando"} «${etiquetaMeta}»...`,
        "#047857"
      );

      let completado = false;
      let motivoAborto = "";
      let centavosFinales = 0;
      let scrolleadoUnaVez = false;

      for (let intento = 0; intento < 32; intento++) {
        if (cfg.tipo === "ML") {
          const mlCard = encontrarTarjetaMoneyline();
          if (mlCard) {
            const btn = clickBotonEquipoEnMoneyline(mlCard, cfg);
            if (btn) {
              btn.style.outline = "3px solid #10b981";
              await new Promise(r => setTimeout(r, 400));
              const resVerif = await verificarYPrepararPanelDerecho(cfg);
              if (resVerif.ok) {
                completado = true;
                centavosFinales = resVerif.centavosVivos || 0;
                break;
              } else if (resVerif.motivo && resVerif.motivo !== "no_verificado") {
                motivoAborto = resVerif.motivo;
                break;
              }
            }
          }
        } else if (cfg.tipo === "BINARY") {
          const btnBin = await seleccionarYClickearBinaryPoly(cfg);
          if (btnBin) {
            await new Promise(r => setTimeout(r, 280));
            const resVerif = await verificarYPrepararPanelDerecho(cfg);
            if (resVerif.ok) {
              completado = true;
              centavosFinales = resVerif.centavosVivos || 0;
              break;
            } else if (resVerif.motivo && resVerif.motivo !== "no_verificado") {
              motivoAborto = resVerif.motivo;
              break;
            }
          }
        } else if (cfg.tipo === "SPREAD") {
          const spCard = encontrarTarjetaSpreadsCompleta();
          if (spCard) {
            if (!scrolleadoUnaVez) {
              try { spCard.scrollIntoView({ behavior: "instant", block: "center" }); } catch (e) {}
              scrolleadoUnaVez = true;
              await new Promise(r => setTimeout(r, 200));
            }
            spCard.style.outline = "2px solid rgba(56, 189, 248, 0.7)";
            spCard.style.borderRadius = "14px";
            const btnSp = await seleccionarYClickearSpread(spCard, cfg);
            if (btnSp) {
              btnSp.style.outline = "3px solid #10b981";
              await new Promise(r => setTimeout(r, 400));
              const resVerif = await verificarYPrepararPanelDerecho(cfg);
              if (resVerif.ok) {
                completado = true;
                centavosFinales = resVerif.centavosVivos || 0;
                break;
              } else if (resVerif.motivo && resVerif.motivo !== "no_verificado") {
                motivoAborto = resVerif.motivo;
                break;
              }
            }
          }
        } else {
          const totalsCard = encontrarTarjetaTotalsCompleta();
          if (totalsCard) {
            if (!scrolleadoUnaVez) {
              try { totalsCard.scrollIntoView({ behavior: "instant", block: "center" }); } catch (e) {}
              scrolleadoUnaVez = true;
              await new Promise(r => setTimeout(r, 200));
            }
            totalsCard.style.outline = "2px solid rgba(16, 185, 129, 0.65)";
            totalsCard.style.borderRadius = "14px";

            if (cfg.linea) {
              await seleccionarLineaEnCarrusel(totalsCard, cfg.linea);
            }
            const btnClicado = clickBotonOverUnderEnTotals(totalsCard, cfg);
            if (btnClicado) {
              btnClicado.style.outline = "3px solid #10b981";
              await new Promise(r => setTimeout(r, 400));
              const resVerif = await verificarYPrepararPanelDerecho(cfg);
              if (resVerif.ok) {
                completado = true;
                centavosFinales = resVerif.centavosVivos || 0;
                break;
              } else if (resVerif.motivo && resVerif.motivo !== "no_verificado") {
                motivoAborto = resVerif.motivo;
                break;
              }
            }
          }
        }

        await new Promise(r => setTimeout(r, 420));
      }

      try { sessionStorage.removeItem(POLY_STORAGE_KEY); } catch (e) {}

      if (motivoAborto) {
        mostrarBannerPoly(`🛡️ Escudo Master saltó esta compra (${motivoAborto}).`, "#d97706");
        if (cfg.master) {
          reportarResultadoMaster({ ok: false, fatal: false, orderId: cfg.oid, accion: cfg.accion, error: motivoAborto });
        }
        return;
      }

      if (!completado) {
        const msgNo = `No apareció abierta la línea «${etiquetaMeta}» en Polymarket.`;
        mostrarBannerPoly(`⚠️ ${msgNo}`, "#d97706");
        if (cfg.master) {
          reportarResultadoMaster({ ok: false, fatal: false, orderId: cfg.oid, accion: cfg.accion, error: msgNo });
        }
        return;
      }

      if (cfg.master) {
        await confirmarOrdenAutomaticaMaster(cfg, etiquetaMeta, centavosFinales);
      } else if (cfg.accion === "SELL") {
        mostrarBannerPoly(`💰 ¡Modo VENDER listo en «${etiquetaMeta}»! Confirma la venta a la derecha.`, "#d97706");
      } else {
        mostrarBannerPoly(`✅ ¡Listo! «${etiquetaMeta}» seleccionado${cfg.stake ? " con $" + cfg.stake : ""}. Dale al botón azul.`, "#059669");
      }
    } finally {
      ejecutandoPoly = false;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(ejecutarAutoSeleccionPolymarket, 650));
  } else {
    setTimeout(ejecutarAutoSeleccionPolymarket, 650);
  }
  window.addEventListener("hashchange", () => setTimeout(ejecutarAutoSeleccionPolymarket, 350));
})();
