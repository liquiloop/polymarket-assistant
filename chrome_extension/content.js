(function () {
  "use strict";

  const SINGLE_STORAGE_KEY = "polyedge_autobet_active_cfg";
  const EXECUTED_BC_VAULT_KEY = "polyedge_bc_executed_orders_v1";

  function yaFueEjecutadaOrdenBC(oid) {
    if (!oid) return false;
    try {
      const raw = localStorage.getItem(EXECUTED_BC_VAULT_KEY);
      const map = raw ? JSON.parse(raw) : {};
      return Boolean(map[oid]);
    } catch (e) {
      return false;
    }
  }

  function marcarOrdenEjecutadaBC(oid) {
    if (!oid) return;
    try {
      const raw = localStorage.getItem(EXECUTED_BC_VAULT_KEY);
      const map = raw ? JSON.parse(raw) : {};
      map[oid] = Date.now();
      const keys = Object.keys(map);
      if (keys.length > 200) {
        keys.sort((a, b) => map[a] - map[b]).slice(0, 80).forEach(k => delete map[k]);
      }
      localStorage.setItem(EXECUTED_BC_VAULT_KEY, JSON.stringify(map));
    } catch (e) {}
  }

  function capturarEstadoBC() {
    const hash = window.location.hash || "";
    const search = window.location.search || "";
    const raw = hash.includes("polyedge_auto=1")
      ? hash.replace(/^#/, "")
      : (search.includes("polyedge_auto=1") ? search.replace(/^\?/, "") : "");

    if (raw) {
      const params = new URLSearchParams(raw);
      if (params.get("polyedge_auto") === "1") {
        const cfg = {
          ts: Date.now(),
          oid: (params.get("oid") || "").trim(),
          tipo: (params.get("tipo") || "").toUpperCase(),
          rmkt: (params.get("rmkt") || "").toUpperCase(),
          rnum: (params.get("rnum") || "").trim(),
          rname: (params.get("rname") || "").trim(),
          linea: (params.get("linea") || "").trim(),
          meta: params.get("meta") !== null && params.get("meta") !== "" ? parseFloat(params.get("meta")) : null,
          outid: (params.get("outid") || "").trim(),
          spec: (params.get("spec") || "").trim(),
          cuota: parseFloat(params.get("cuota") || "0") || 0,
          min_k: parseFloat(params.get("min_k") || "0") || 0,
          equipo: (params.get("equipo") || "").trim(),
          stake: (params.get("stake") || "1").trim(),
          autoconfirm: params.get("autoconfirm") === "1"
        };
        try {
          sessionStorage.setItem(SINGLE_STORAGE_KEY, JSON.stringify(cfg));
        } catch (e) {}
        return cfg;
      }
    }

    try {
      const saved = sessionStorage.getItem(SINGLE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && (Date.now() - (parsed.ts || 0) < 40000)) {
          return parsed;
        }
      }
    } catch (e) {}

    return null;
  }

  capturarEstadoBC();

  function querySelectorAllDeep(selector, root = document) {
    const results = [];
    try {
      const direct = root.querySelectorAll(selector);
      for (let i = 0; i < direct.length; i++) results.push(direct[i]);
    } catch (e) {}
    let allNodes = [];
    try { allNodes = root.querySelectorAll("*"); } catch (e) {}
    for (let i = 0; i < allNodes.length; i++) {
      if (allNodes[i].shadowRoot) {
        const nested = querySelectorAllDeep(selector, allNodes[i].shadowRoot);
        for (let j = 0; j < nested.length; j++) results.push(nested[j]);
      }
    }
    return results;
  }

  function querySelectorDeep(selector, root = document) {
    const all = querySelectorAllDeep(selector, root);
    return all.length > 0 ? all[0] : null;
  }

  function mostrarBannerEstado(texto, colorBg = "#059669") {
    if (!document.body) return;
    let banner = document.getElementById("polyedge-autobet-banner");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "polyedge-autobet-banner";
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
        "box-shadow: 0 10px 25px rgba(0,0,0,0.8)",
        "border: 2px solid #34d399",
        "display: flex",
        "align-items: center",
        "gap: 12px",
        "max-width: 94vw"
      ].join(";");
      document.body.appendChild(banner);
    }
    banner.style.background = colorBg;
    banner.innerHTML = `<span>⚡ <b>BC Strategy v2.3:</b> ${texto}</span>`;
  }

  // En world: "MAIN", _valueTracker de React 18 existe directamente en el input!
  function setReactInputValue(inputEl, val) {
    if (!inputEl) return;
    const strVal = String(val);
    const prevVal = inputEl.value;
    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
    if (nativeSetter) nativeSetter.call(inputEl, strVal);
    else inputEl.value = strVal;

    const tracker = inputEl._valueTracker;
    if (tracker) {
      try { tracker.setValue(prevVal); } catch (e) {}
    }

    inputEl.dispatchEvent(new InputEvent("input", { bubbles: true, composed: true, data: strVal, inputType: "insertText" }));
    inputEl.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    inputEl.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true, composed: true, key: strVal.slice(-1) || "1" }));
  }

  // Abrir el cajón verde del Betslip abajo a la derecha sin tocar jamás el switch de Quick Bet
  function asegurarBetslipExpandido() {
    if (querySelectorDeep('[data-editor-id="betslipStakeInput"] input')) return true;

    const headerSlip = querySelectorDeep('[data-editor-id="betslipHeader"]');
    if (headerSlip) {
      const quickEl = headerSlip.querySelector('[data-editor-id="quickBetSwitcher"], [data-editor-id="quickBetSwitcherLabel"], [data-editor-id="quickBetSwitcherButton"]');
      // Buscar el título izquierdo ("Betslip" / "Cupón de apuesta") dentro del header sin tocar Quick Bet
      const hijos = Array.from(headerSlip.querySelectorAll("div, span"));
      const tituloIzq = hijos.find(el => {
        if (quickEl && (el === quickEl || quickEl.contains(el) || el.contains(quickEl))) return false;
        const t = (el.textContent || "").trim().toLowerCase();
        return t.startsWith("betslip") || t.startsWith("cupón");
      });
      try {
        (tituloIzq || headerSlip).click();
        return true;
      } catch (e) {}
    }

    const nodos = querySelectorAllDeep("div, span, button");
    for (const el of nodos) {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < window.innerHeight - 130 || rect.left < window.innerWidth * 0.45) continue;
      const t = (el.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      if (!t || t.includes("quick") || t.includes("rápida")) continue;
      if ((t === "betslip" || t === "cupón de apuesta" || /^betslip\s*\d*$/.test(t) || /^cupón de apuesta\s*\d*$/.test(t)) && el.children.length <= 4) {
        try { el.click(); } catch (e) {}
        return true;
      }
    }
    return false;
  }

  async function limpiarSeleccionesPreviasBetslip() {
    const removeBtns = querySelectorAllDeep('[data-editor-id="betslipSelectionRemoveButton"]');
    const trash = querySelectorDeep('[data-cy="ic-delete"]');
    if (removeBtns.length === 0 && !trash) return;
    if (trash) {
      try { trash.click(); } catch (e) {}
      await new Promise(r => setTimeout(r, 200));
    }
    for (const btn of removeBtns) {
      if (btn && btn.isConnected) {
        try { btn.click(); } catch (e) {}
        await new Promise(r => setTimeout(r, 120));
      }
    }
  }

  function abrirTabTotalsSiExiste() {
    const pills = querySelectorAllDeep('[data-editor-id="eventMarketTab"], [data-editor-id="tableMarketPill"], button, div');
    const tabTotals = pills.find(el => {
      const t = (el.textContent || "").trim().toLowerCase();
      return (t.startsWith("totals") || t.startsWith("totales") || t.startsWith("todos") || t.startsWith("all")) && t.length <= 16 && el.children.length <= 3;
    });
    if (tabTotals) {
      try { tabTotals.click(); } catch (e) {}
    }
  }

  function leerNombreLineaDeBoton(plate) {
    if (!plate) return "";
    const nameEl = plate.querySelector('[data-editor-id="marketCardOutcomeName"]');
    return (nameEl ? nameEl.textContent : "").trim();
  }

  function leerCuotaDeBoton(plate) {
    if (!plate) return "";
    const nameEl = plate.querySelector('[data-editor-id="marketCardOutcomeName"]');
    const spans = Array.from(plate.querySelectorAll("span, div"));
    for (let i = spans.length - 1; i >= 0; i--) {
      const s = spans[i];
      if (nameEl && (s === nameEl || nameEl.contains(s))) continue;
      if (s.children.length === 0) {
        const txt = (s.textContent || "").trim().replace(",", ".");
        if (/^\d+(\.\d+)?$/.test(txt)) return txt;
      }
    }
    return "";
  }

  function extraerNumeroLinea(txt) {
    const limpio = (txt || "").replace(/[()]/g, "").trim();
    const m = limpio.match(/(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : NaN;
  }

  // Busca en BC Racing (Horse / Greyhound / Harness) la celda exacta [data-editor-id="tableOutcomePlate"] del corredor y columna (Victoria / Top 2 / Posición)
  function buscarBotonRacingBC(cfg) {
    const tablePlates = querySelectorAllDeep('div[data-editor-id="tableOutcomePlate"]').filter(p => p.isConnected);
    if (tablePlates.length === 0) return { btn: null, motivo: "", lineasVistas: [] };

    const filasUnicas = [];
    const vistos = new Set();
    for (const p of tablePlates) {
      const colsBox = p.parentElement;
      const rowEl = colsBox ? colsBox.parentElement : null;
      if (rowEl && colsBox && !vistos.has(rowEl)) {
        vistos.add(rowEl);
        filasUnicas.push({ rowEl, colsBox });
      }
    }

    const rnum = (cfg.rnum || "").trim();
    const rname = (cfg.rname || "").trim().toLowerCase();
    let filaElegida = null;

    for (const item of filasUnicas) {
      const infoEl = item.rowEl.firstElementChild;
      const txt = (infoEl ? infoEl.textContent : item.rowEl.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      if (rnum && rname && txt.startsWith(`${rnum}. ${rname}`)) {
        filaElegida = item;
        break;
      }
      if (!filaElegida && rnum && txt.startsWith(`${rnum}. `) && (!rname || txt.includes(rname.slice(0, Math.min(8, rname.length))))) {
        filaElegida = item;
      }
      if (!filaElegida && rname.length >= 4 && txt.includes(rname)) {
        filaElegida = item;
      }
    }

    if (!filaElegida) {
      return { btn: null, motivo: `no se encontró activo al corredor #${rnum} ${cfg.rname} (posiblemente retirado o carrera cerrada)`, lineasVistas: [] };
    }

    const slots = Array.from(filaElegida.colsBox.children);
    let candBtn = null;
    if (slots.length >= 3) {
      const idx = cfg.rmkt === "WIN" ? 0 : (cfg.rmkt === "TOP2" ? 1 : 2);
      const slot = slots[idx];
      if (slot) {
        candBtn = slot.getAttribute("data-editor-id") === "tableOutcomePlate"
          ? slot
          : slot.querySelector('[data-editor-id="tableOutcomePlate"]');
      }
    } else if (slots.length === 2) {
      const idx = cfg.rmkt === "WIN" ? 0 : 1;
      const slot = slots[idx];
      if (slot) {
        candBtn = slot.getAttribute("data-editor-id") === "tableOutcomePlate"
          ? slot
          : slot.querySelector('[data-editor-id="tableOutcomePlate"]');
      }
    } else if (slots.length === 1 && cfg.rmkt === "WIN") {
      const slot = slots[0];
      candBtn = slot.getAttribute("data-editor-id") === "tableOutcomePlate"
        ? slot
        : slot.querySelector('[data-editor-id="tableOutcomePlate"]');
    }

    if (!candBtn || !candBtn.isConnected) {
      return { btn: null, motivo: `la columna ${cfg.rmkt} está cerrada (-) en BC para #${rnum} ${cfg.rname}`, lineasVistas: [] };
    }

    const kRaw = (candBtn.textContent || "").replace(/\s+/g, "").replace(",", ".");
    const kMatch = kRaw.match(/(\d+(?:\.\d+)?)/);
    const kVal = kMatch ? parseFloat(kMatch[1]) : 0;
    const minKReq = cfg.min_k > 1.005 ? Math.max(cfg.min_k - 0.02, 1.01) : 1.01;

    if (kVal >= minKReq) {
      return {
        btn: candBtn,
        lineaElegida: cfg.linea || `#${rnum} ${cfg.rname} (${cfg.rmkt})`,
        kElegida: kVal,
        motivo: "",
        lineasVistas: []
      };
    }

    return {
      btn: null,
      motivo: kVal > 1.0
        ? `la cuota de #${rnum} ${cfg.rname} bajó en vivo a ${kVal} (mínimo ${cfg.min_k})`
        : `cuota suspendida (0.0) en #${rnum} ${cfg.rname}`,
      lineasVistas: []
    };
  }

  // Busca EN TIEMPO REAL la tarjeta Total (incl. overtime) conectada al DOM actual
  // 1) Intenta la línea exacta pedida (ej. 74.5).
  // 2) Si en esos 2 segundos BC movió la línea (ej. a 75.5 o 73.5), revisa si alguna línea abierta SIGUE cumpliendo tu fórmula exacta (meta) y cuota mínima!
  function buscarBotonExactoBC(cfg) {
    if (cfg.tipo === "RACING") {
      return buscarBotonRacingBC(cfg);
    }

    const marketCards = querySelectorAllDeep('div[data-editor-id="marketCard"]');
    if (marketCards.length === 0) return { btn: null, motivo: "", lineasVistas: [] };

    let ultimoMotivo = "";
    const lineasVistas = [];

    if ((cfg.tipo === "OVER" || cfg.tipo === "UNDER" || cfg.outid === "12" || cfg.outid === "13") && cfg.linea) {
      const esOver = cfg.tipo === "OVER" || cfg.outid === "12";
      const minKRequerida = cfg.min_k > 1.01 ? (cfg.min_k - 0.02) : 1.25;

      for (const card of marketCards) {
        if (!card.isConnected) continue;
        const header = card.querySelector('div[data-editor-id="marketCardHeader"]');
        if (!header) continue;

        const hRaw = (header.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
        const hText = hRaw.split(/puntos actuales|current points/)[0].trim();

        const esParcialTotal = (
          hText.includes("quarter") ||
          hText.includes("cuarto") ||
          hText.includes("half") ||
          hText.includes("mitad") ||
          hText.includes("period") ||
          hText.includes("período") ||
          hText.includes("team") ||
          hText.includes("equipo") ||
          hText.includes("1st") ||
          hText.includes("2nd") ||
          hText.includes("3rd") ||
          hText.includes("4th")
        );

        // Estrictamente Total del partido completo (excluye "Casademont Zaragoza total (incl. overtime)")
        const esTotalPartido = !esParcialTotal && (
          hText === "total" ||
          hText.startsWith("total (") ||
          hText === "over/under" ||
          hText === "más/menos"
        );
        if (!esTotalPartido) continue;

        const cardPlates = Array.from(card.querySelectorAll('div[data-editor-id="outcomePlate"]')).filter(p => p.isConnected);
        if (cardPlates.length < 2) continue;

        // Agrupar por pares (fila Over [0], Under [1]; fila Over [2], Under [3]...)
        const filas = [];
        for (let idx = 0; idx + 1 < cardPlates.length; idx += 2) {
          const pOver = cardPlates[idx];
          const pUnder = cardPlates[idx + 1];
          const numL = extraerNumeroLinea(leerNombreLineaDeBoton(pOver) || leerNombreLineaDeBoton(pUnder));
          const kO = parseFloat(leerCuotaDeBoton(pOver)) || 0;
          const kU = parseFloat(leerCuotaDeBoton(pUnder)) || 0;
          if (!isNaN(numL)) {
            lineasVistas.push(numL);
            filas.push({ lineaNum: numL, pOver, pUnder, kOver: kO, kUnder: kU });
          }
        }

        // Paso A: ¿Está abierta exactamente la línea solicitada (ej. 74.5)?
        const targetNum = parseFloat(cfg.linea);
        const exacta = filas.find(f => Math.abs(f.lineaNum - targetNum) < 0.05);
        if (exacta) {
          const plateCand = esOver ? exacta.pOver : exacta.pUnder;
          const kCand = esOver ? exacta.kOver : exacta.kUnder;
          if (kCand >= minKRequerida) {
            return { btn: plateCand, lineaElegida: exacta.lineaNum, kElegida: kCand, motivo: "", lineasVistas };
          } else if (kCand > 1.01) {
            ultimoMotivo = `la línea ${exacta.lineaNum} bajó su cuota a ${kCand} (mínimo configurado ${cfg.min_k})`;
          }
        }

        // Paso B: Si BC acaba de mover la línea en vivo (ej. de 74.5 a 75.5 o 73.5), elegir automáticamente la MEJOR línea abierta que SIGA cumpliendo tu fórmula exacta (meta)!
        if (cfg.meta !== null && !isNaN(cfg.meta)) {
          const cumplenFormula = filas.filter(f => {
            const kLado = esOver ? f.kOver : f.kUnder;
            if (kLado < minKRequerida) return false;
            return esOver ? (f.lineaNum <= cfg.meta) : (f.lineaNum >= cfg.meta);
          });

          if (cumplenFormula.length > 0) {
            // Ordenar por mejor combinación de colchón + cuota
            cumplenFormula.sort((a, b) => {
              const colA = esOver ? (cfg.meta - a.lineaNum) : (a.lineaNum - cfg.meta);
              const colB = esOver ? (cfg.meta - b.lineaNum) : (b.lineaNum - cfg.meta);
              const kA = esOver ? a.kOver : a.kUnder;
              const kB = esOver ? b.kOver : b.kUnder;
              return (colB * 2 + kB * 4) - (colA * 2 + kA * 4);
            });
            const mejor = cumplenFormula[0];
            return {
              btn: esOver ? mejor.pOver : mejor.pUnder,
              lineaElegida: mejor.lineaNum,
              kElegida: esOver ? mejor.kOver : mejor.kUnder,
              motivo: "",
              lineasVistas
            };
          } else if (filas.length > 0) {
            const rangoTxt = filas.map(f => f.lineaNum).join(" / ");
            const reglaTxt = esOver ? `≤ ${cfg.meta}` : `≥ ${cfg.meta}`;
            ultimoMotivo = `BC movió las líneas en vivo a ${rangoTxt} y ya ninguna cumple tu fórmula (${reglaTxt})`;
          }
        }
      }
      return { btn: null, motivo: ultimoMotivo, lineasVistas };
    }

    // CASO 2: GANADOR 2-WAY
    if (cfg.tipo === "WIN" || cfg.outid === "4" || cfg.outid === "5") {
      const esLocal = cfg.outid === "4" || cfg.outid === "1";
      for (const card of marketCards) {
        const header = card.querySelector('div[data-editor-id="marketCardHeader"]');
        if (!header) continue;
        const hText = (header.textContent || "").trim().toLowerCase();
        if (hText.startsWith("winner") || hText.startsWith("ganador")) {
          const cardPlates = Array.from(card.querySelectorAll('div[data-editor-id="outcomePlate"]'));
          if (cardPlates.length === 2) {
            const cand = esLocal ? cardPlates[0] : cardPlates[1];
            const kV = parseFloat(leerCuotaDeBoton(cand)) || 0;
            if (kV > 1.05) return { btn: cand, lineaElegida: "", kElegida: kV, motivo: "", lineasVistas };
          }
        }
      }
    }

    return { btn: null, motivo: ultimoMotivo, lineasVistas };
  }

  // Hacer clic sobre un outcomePlate CONECTADO y verificar que entre de verdad al Betslip verde
  function hacerClicEnPlateConectado(plate, intentoIdx) {
    if (!plate || !plate.isConnected) return false;

    const rect = plate.getBoundingClientRect();
    if (rect.top < 130 || rect.bottom > window.innerHeight - 110) {
      try {
        plate.scrollIntoView({ behavior: "instant", block: "center" });
      } catch (e) {}
    }

    plate.style.outline = "4px solid #10b981";
    plate.style.boxShadow = "0 0 18px rgba(16, 185, 129, 0.9)";

    if (plate.getAttribute("data-active") === "true") return true;

    if (intentoIdx % 2 === 0) {
      // Intento par: un solo .click() nativo limpio en world MAIN
      plate.click();
    } else {
      // Intento impar: secuencia mousedown + mouseup + click en coordenadas descubiertas (lado izquierdo de la placa)
      const r2 = plate.getBoundingClientRect();
      const cx = Math.round(r2.left + Math.min(50, r2.width * 0.25));
      const cy = Math.round(r2.top + r2.height / 2);
      const evOpts = { bubbles: true, cancelable: true, composed: true, view: window, clientX: cx, clientY: cy, button: 0, buttons: 1 };
      const targetHijo = plate.querySelector('[data-editor-id="marketCardOutcomeName"]') || plate;
      targetHijo.dispatchEvent(new MouseEvent("mousedown", evOpts));
      targetHijo.dispatchEvent(new MouseEvent("mouseup", Object.assign({}, evOpts, { buttons: 0 })));
      targetHijo.dispatchEvent(new MouseEvent("click", Object.assign({}, evOpts, { buttons: 0 })));
    }
    return true;
  }

  let ejecutando = false;

  async function iniciarBC() {
    if (ejecutando) return;
    const cfg = capturarEstadoBC();
    if (!cfg) return;

    ejecutando = true;
    try {
      while (!document.body) {
        await new Promise(r => setTimeout(r, 100));
      }

      if (cfg.oid && yaFueEjecutadaOrdenBC(cfg.oid)) {
        try { sessionStorage.removeItem(SINGLE_STORAGE_KEY); } catch (e) {}
        mostrarBannerEstado(`🛡️ Orden ya ejecutada anteriormente.`, "#0284c7");
        return;
      }

      const descIni = cfg.tipo === "RACING" ? cfg.linea : `${cfg.tipo} ${cfg.linea}`;
      mostrarBannerEstado(`Buscando y seleccionando «${descIni}» ($${cfg.stake}) en tu cupón verde...`, "#047857");

      // 1. Esperar a que cargue el partido o carrera en Betby
      let primerHallazgo = null;
      let motivoFallo = "";
      for (let i = 0; i < 35; i++) {
        const res = buscarBotonExactoBC(cfg);
        if (res.btn && res.btn.isConnected) {
          primerHallazgo = res;
          break;
        }
        if (res.motivo) motivoFallo = res.motivo;
        if (cfg.tipo !== "RACING" && (i === 7 || i === 15)) {
          abrirTabTotalsSiExiste();
        }
        await new Promise(r => setTimeout(r, 380));
      }

      try { sessionStorage.removeItem(SINGLE_STORAGE_KEY); } catch (e) {}

      if (!primerHallazgo) {
        const det = motivoFallo || "la línea se cerró o cambió mientras cargaba BC.GAME";
        mostrarBannerEstado(`🛑 ESCUDO ACTIVO: ${det}. No se apostó para proteger tu saldo.`, "#b45309");
        return;
      }

      // 2. Limpiar selecciones viejas si hubiera alguna en el Betslip antes de marcar la nueva
      await limpiarSeleccionesPreviasBetslip();

      // 3. BUCLE ANTI-RE-RENDER: Re-buscar el nodo vivo en el DOM y hacer clic HASTA que aparezca [data-editor-id="betslipSelection"] en la caja verde!
      let entroAlBetslip = false;
      let lineaFinalMarcada = primerHallazgo.lineaElegida;
      let cuotaFinalMarcada = primerHallazgo.kElegida;
      let motivoCambioVivo = "";

      for (let intento = 0; intento < 10; intento++) {
        const selEnCupón = querySelectorDeep('[data-editor-id="betslipSelection"]');
        if (selEnCupón) {
          entroAlBetslip = true;
          break;
        }

        // Re-consultar SIEMPRE el DOM fresco (porque en eBasketball Betby recrea las placas cada vez que anotan puntos!)
        const fresco = buscarBotonExactoBC(cfg);
        if (!fresco.btn || !fresco.btn.isConnected) {
          if (fresco.motivo) motivoCambioVivo = fresco.motivo;
          await new Promise(r => setTimeout(r, 350));
          continue;
        }

        lineaFinalMarcada = fresco.lineaElegida;
        cuotaFinalMarcada = fresco.kElegida;

        hacerClicEnPlateConectado(fresco.btn, intento);
        await new Promise(r => setTimeout(r, 420));

        if (querySelectorDeep('[data-editor-id="betslipSelection"]')) {
          entroAlBetslip = true;
          break;
        }
      }

      if (!entroAlBetslip) {
        const msgNoEntro = motivoCambioVivo || "BC actualizó/cerró las cuotas justo en ese segundo";
        mostrarBannerEstado(`🛑 NO SE MARCÓ: ${msgNoEntro}. Tu saldo no fue tocado.`, "#b45309");
        return;
      }

      // 4. Asegurar que la caja verde del Betslip esté desplegada y escribir el monto ($1, etc.) con _valueTracker real!
      let inputStake = null;
      for (let i = 0; i < 18; i++) {
        inputStake =
          querySelectorDeep('[data-editor-id="betslipStakeInput"] input') ||
          querySelectorDeep('[data-editor-id="betslipContent"] input[inputmode="decimal"]') ||
          querySelectorDeep('[data-editor-id="betslipContent"] input[type="text"]');
        if (inputStake) break;
        if (i === 1 || i === 5 || i === 10) {
          asegurarBetslipExpandido();
        }
        await new Promise(r => setTimeout(r, 280));
      }

      if (inputStake) {
        inputStake.style.outline = "3px solid #fbbf24";
        for (let k = 0; k < 4; k++) {
          inputStake.focus();
          setReactInputValue(inputStake, cfg.stake);
          await new Promise(r => setTimeout(r, 260));
          const valLimpio = String(inputStake.value || "").replace(/[^0-9.]/g, "");
          if (valLimpio === String(cfg.stake)) break;
        }
      }

      // 5. Resaltar (o pulsar si 1-Clic Place Bet está en ON) el botón de Place Bet / Realizar apuesta
      const posiblesBotones = querySelectorAllDeep('button[data-editor-id="betslipPlaceBetButton"], [data-editor-id="betslipContent"] button');
      const btnApostar = posiblesBotones.find(b => {
        const idEd = b.getAttribute("data-editor-id") || "";
        const txt = (b.textContent || "").trim().toLowerCase();
        return idEd === "betslipPlaceBetButton" || txt.includes("place bet") || txt.includes("realizar apuesta") || txt.includes("apostar");
      });

      const etiquetaExito = cfg.tipo === "RACING"
        ? (lineaFinalMarcada || cfg.linea)
        : `${cfg.tipo} ${lineaFinalMarcada || cfg.linea}`;

      if (btnApostar) {
        btnApostar.style.outline = "4px solid #fbbf24";
        btnApostar.style.boxShadow = "0 0 22px rgba(251, 191, 36, 0.9)";
        if (cfg.autoconfirm && !btnApostar.disabled) {
          if (cfg.oid) marcarOrdenEjecutadaBC(cfg.oid);
          btnApostar.click();
          mostrarBannerEstado(`✅ ¡APUESTA ENVIADA! «${etiquetaExito}» (Cuota ${cuotaFinalMarcada}) con $${cfg.stake}.`, "#059669");
          return;
        }
      }

      mostrarBannerEstado(
        `✅ ¡LISTO EN TU CAJA VERDE! «${etiquetaExito}» (Cuota ${cuotaFinalMarcada}) ya está seleccionada con $${cfg.stake}. Solo dale a «Place Bet».`,
        "#059669"
      );
    } finally {
      ejecutando = false;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(iniciarBC, 450));
  } else {
    setTimeout(iniciarBC, 450);
  }
  window.addEventListener("hashchange", () => setTimeout(iniciarBC, 250));
})();
