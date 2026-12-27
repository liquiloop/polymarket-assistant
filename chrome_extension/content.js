(function () {
  "use strict";

  const SINGLE_STORAGE_KEY = "polyedge_autobet_active_cfg";
  const COMBO_STORAGE_KEY = "polyedge_autobet_combo_cfg";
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
          cmkt: (params.get("cmkt") || "").toUpperCase(),
          tside: (params.get("tside") || "").toUpperCase(),
          home: (params.get("home") || "").trim(),
          away: (params.get("away") || "").trim(),
          egmkt: (params.get("egmkt") || "").toUpperCase(),
          mid: (params.get("mid") || "").trim(),
          rmkt: (params.get("rmkt") || "").toUpperCase(),
          rnum: (params.get("rnum") || "").trim(),
          rname: (params.get("rname") || "").trim(),
          linea: (params.get("linea") || "").trim(),
          meta: params.get("meta") !== null && params.get("meta") !== "" ? parseFloat(params.get("meta")) : null,
          outid: (params.get("outid") || "").trim(),
          spec: (params.get("spec") || "").trim(),
          cuota: parseFloat(params.get("cuota") || "0") || 0,
          min_k: parseFloat(params.get("min_k") || "0") || 0,
          max_k: parseFloat(params.get("max_k") || "0") || 0,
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

  function capturarComboBC() {
    const hash = window.location.hash || "";
    if (hash.includes("polyedge_combo=1")) {
      try {
        const params = new URLSearchParams(hash.replace(/^#/, ""));
        const b64 = params.get("data") || "";
        if (b64) {
          const jsonStr = decodeURIComponent(escape(atob(b64)));
          const parsed = JSON.parse(jsonStr);
          if (parsed && Array.isArray(parsed.legs) && parsed.legs.length >= 2) {
            parsed.ts = Date.now();
            sessionStorage.setItem(COMBO_STORAGE_KEY, JSON.stringify(parsed));
            sessionStorage.removeItem(SINGLE_STORAGE_KEY);
            return parsed;
          }
        }
      } catch (e) {}
    }

    try {
      const saved = sessionStorage.getItem(COMBO_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.legs) && (Date.now() - (parsed.ts || 0) < 180000)) {
          return parsed;
        }
      }
    } catch (e) {}
    return null;
  }

  capturarComboBC();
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
    banner.innerHTML = `<span>⚡ <b>BC Strategy v3.6.0:</b> ${texto}</span>`;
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

  function abrirTabTodosSiExiste() {
    const pills = querySelectorAllDeep('[data-editor-id="eventMarketTab"], [data-editor-id="tableMarketPill"], button, div');
    const tabAll = pills.find(el => {
      const t = (el.textContent || "").trim().toLowerCase();
      return (t === "all" || t.startsWith("all ") || t === "todos" || t.startsWith("todos ")) && t.length <= 14 && el.children.length <= 3;
    });
    if (tabAll) {
      try { tabAll.click(); } catch (e) {}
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
    const nameEl = plate.querySelector('[data-editor-id="marketCardOutcomeName"], [data-editor-id="outcomePlateName"]');
    return (nameEl ? nameEl.textContent : "").trim();
  }

  function leerCuotaDeBoton(plate) {
    if (!plate) return "";
    const nameEl = plate.querySelector('[data-editor-id="marketCardOutcomeName"], [data-editor-id="outcomePlateName"]');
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
  // Verifica que el DOM actual de Betby corresponda realmente al partido leg.eid (evita clics en tarjetas viejas durante transición SPA)
  function paginaPartidoCoincideConEgame(leg, exigirUrlEid = true) {
    if (exigirUrlEid && leg.eid && !(window.location.pathname || "").includes(String(leg.eid))) {
      return false;
    }
    const tokens = [];
    for (const rawName of [leg.home, leg.away]) {
      const clean = (rawName || "")
        .replace(/\(.*?\)/g, " ")
        .replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ]+/g, " ")
        .trim()
        .toLowerCase();
      for (const part of clean.split(/\s+/)) {
        if (part.length >= 3 && !["fc", "sc", "ac", "cf", "fk", "sk", "club", "city", "real", "deportivo"].includes(part)) {
          tokens.push(part);
        }
      }
    }
    if (tokens.length === 0) return true;
    const bodyTxt = ((document.body && document.body.innerText) || "").toLowerCase();
    return tokens.some(tk => bodyTxt.includes(tk));
  }

  function esEncabezadoParcialOMapa(hText) {
    return (
      hText.includes("quarter") ||
      hText.includes("cuarto") ||
      hText.includes("half") ||
      hText.includes("mitad") ||
      hText.includes("tiempo") ||
      hText.includes("period") ||
      hText.includes("período") ||
      hText.includes("periodo") ||
      hText.includes("team") ||
      hText.includes("equipo") ||
      hText.includes("1st") ||
      hText.includes("2nd") ||
      hText.includes("3rd") ||
      hText.includes("4th") ||
      hText.includes("1.er") ||
      hText.includes("2.º") ||
      hText.includes("map") ||
      hText.includes("mapa") ||
      hText.includes("round") ||
      hText.includes("ronda") ||
      hText.includes("set ") ||
      hText.includes("game ") ||
      hText.includes("asiático") ||
      hText.includes("asiatico") ||
      hText.includes("asian")
    );
  }

  // Busca el botón exacto [data-editor-id="outcomePlate"] para candados 99% de eGames (DNB, DC, WIN2, 1X2, TOTAL .5)
  function buscarBotonEgameLockBC(leg, maxKPermitida = 1.35, exigirUrlEid = true) {
    if (!paginaPartidoCoincideConEgame(leg, exigirUrlEid)) {
      return { btn: null, motivo: "esperando renderizado del partido", lineasVistas: [] };
    }

    const marketCards = querySelectorAllDeep('div[data-editor-id="marketCard"]').filter(c => {
      if (!c.isConnected) return false;
      const seenEid = c.getAttribute("data-polyedge-seen-eid");
      if (seenEid && leg.eid && seenEid !== String(leg.eid)) return false;
      return true;
    });

    if (marketCards.length === 0) return { btn: null, motivo: "", lineasVistas: [] };

    const egmkt = (leg.egmkt || "").toUpperCase();
    const outid = String(leg.outid || "");
    const maxKTope = maxKPermitida > 1.01 ? maxKPermitida : 1.35;
    let ultimoMotivo = "";

    for (const card of marketCards) {
      const header = card.querySelector('div[data-editor-id="marketCardHeader"]');
      if (!header) continue;
      const hRaw = (header.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      const hText = hRaw.split(/puntos actuales|current points|goles actuales|current goals/)[0].trim();

      if (esEncabezadoParcialOMapa(hText)) continue;

      const cardPlates = Array.from(card.querySelectorAll('div[data-editor-id="outcomePlate"]')).filter(p => p.isConnected);
      if (cardPlates.length < 2) continue;

      // 1) EMPATE SIN APUESTA / DRAW NO BET (mid 11)
      if (egmkt === "DNB") {
        if (hText === "empate sin apuesta" || hText === "draw no bet" || hText === "apuesta sin empate") {
          if (cardPlates.length === 2) {
            const cand = outid === "4" ? cardPlates[0] : cardPlates[1];
            const kV = parseFloat(leerCuotaDeBoton(cand)) || 0;
            if (kV >= 1.01 && kV <= maxKTope) {
              return { btn: cand, lineaElegida: leg.label || "Empate sin apuesta", kElegida: kV, motivo: "", lineasVistas: [] };
            }
            ultimoMotivo = kV > maxKTope ? `la cuota subió a ${kV}x (juego cambió)` : "mercado DNB bloqueado";
          }
        }
        continue;
      }

      // 2) DOBLE OPORTUNIDAD / DOUBLE CHANCE (mid 10: 9=1X, 10=12, 11=X2)
      if (egmkt === "DC") {
        if (hText === "doble oportunidad" || hText === "double chance") {
          if (cardPlates.length === 3) {
            const idx = outid === "9" ? 0 : (outid === "10" ? 1 : 2);
            const cand = cardPlates[idx];
            const kV = parseFloat(leerCuotaDeBoton(cand)) || 0;
            if (kV >= 1.01 && kV <= maxKTope) {
              return { btn: cand, lineaElegida: leg.label || "Doble oportunidad", kElegida: kV, motivo: "", lineasVistas: [] };
            }
            ultimoMotivo = kV > maxKTope ? `la cuota subió a ${kV}x (marcador cambió)` : "Doble oportunidad cerrada";
          }
        }
        continue;
      }

      // 3) GANADOR 2-WAY SIN EMPATE (mid 219, 406, 186)
      if (egmkt === "WIN2") {
        if (hText === "ganador" || hText === "winner" || hText.startsWith("ganador (incl") || hText.startsWith("winner (incl")) {
          if (cardPlates.length === 2) {
            const cand = outid === "4" ? cardPlates[0] : cardPlates[1];
            const kV = parseFloat(leerCuotaDeBoton(cand)) || 0;
            if (kV >= 1.01 && kV <= maxKTope) {
              return { btn: cand, lineaElegida: leg.label || "Ganador", kElegida: kV, motivo: "", lineasVistas: [] };
            }
            ultimoMotivo = kV > maxKTope ? `la cuota subió a ${kV}x` : "Ganador cerrado";
          }
        }
        continue;
      }

      // 4) RESULTADO 1X2 (mid 1)
      if (egmkt === "1X2") {
        if (hText === "1x2" || hText === "resultado 1x2") {
          let cand = null;
          if (cardPlates.length === 3) {
            cand = outid === "1" ? cardPlates[0] : (outid === "3" ? cardPlates[2] : cardPlates[1]);
          } else if (cardPlates.length === 2) {
            cand = outid === "1" ? cardPlates[0] : cardPlates[1];
          }
          if (cand) {
            const kV = parseFloat(leerCuotaDeBoton(cand)) || 0;
            if (kV >= 1.01 && kV <= maxKTope) {
              return { btn: cand, lineaElegida: leg.label || "1x2", kElegida: kV, motivo: "", lineasVistas: [] };
            }
            ultimoMotivo = kV > maxKTope ? `la cuota 1x2 subió a ${kV}x` : "1x2 bloqueado";
          }
        }
        continue;
      }

      // 5) TOTALES .5 (mid 18 o 225)
      if (egmkt === "TOTAL") {
        const esTotalMain = (hText === "total" || hText.startsWith("total (") || hText === "over/under" || hText === "más/menos");
        if (!esTotalMain) continue;

        const esOver = outid === "12";
        const targetL = parseFloat(leg.linea || "0");
        const filas = [];
        for (let idx = 0; idx + 1 < cardPlates.length; idx += 2) {
          const pOver = cardPlates[idx];
          const pUnder = cardPlates[idx + 1];
          const numL = extraerNumeroLinea(leerNombreLineaDeBoton(pOver) || leerNombreLineaDeBoton(pUnder));
          const kO = parseFloat(leerCuotaDeBoton(pOver)) || 0;
          const kU = parseFloat(leerCuotaDeBoton(pUnder)) || 0;
          if (!isNaN(numL) && Math.abs((numL % 1) - 0.5) < 0.05) {
            filas.push({ lineaNum: numL, pOver, pUnder, kOver: kO, kUnder: kU });
          }
        }

        // Exacta
        const exacta = filas.find(f => Math.abs(f.lineaNum - targetL) < 0.05);
        if (exacta) {
          const pCand = esOver ? exacta.pOver : exacta.pUnder;
          const kCand = esOver ? exacta.kOver : exacta.kUnder;
          if (kCand >= 1.01 && kCand <= maxKTope) {
            return { btn: pCand, lineaElegida: `${esOver ? "Over" : "Under"} ${exacta.lineaNum}`, kElegida: kCand, motivo: "", lineasVistas: [] };
          }
        }

        // Fallback en la dirección IGUAL O MÁS SEGURA (Over <= targetL, Under >= targetL) dentro del rango 99%
        const seguras = filas.filter(f => {
          const kLado = esOver ? f.kOver : f.kUnder;
          if (kLado < 1.01 || kLado > maxKTope) return false;
          return esOver ? (f.lineaNum <= targetL) : (f.lineaNum >= targetL);
        });
        if (seguras.length > 0) {
          seguras.sort((a, b) => (esOver ? b.kOver - a.kOver : b.kUnder - a.kUnder));
          const m = seguras[0];
          return {
            btn: esOver ? m.pOver : m.pUnder,
            lineaElegida: `${esOver ? "Over" : "Under"} ${m.lineaNum}`,
            kElegida: esOver ? m.kOver : m.kUnder,
            motivo: "",
            lineasVistas: []
          };
        }
        ultimoMotivo = `línea Total ${targetL} cerrada o fuera de rango seguro`;
      }
    }

    return { btn: null, motivo: ultimoMotivo || "mercado cerrado en este instante", lineasVistas: [] };
  }

  // Abre Estadísticas / Stats -> sub-tab Córneres / Corners en la página de partido de Betby
  async function abrirTabCornersSiExiste() {
    const tabs = querySelectorAllDeep('[data-editor-id="eventMarketTab"]').filter(el => el.isConnected);
    const tabStats = tabs.find(el => {
      const t = (el.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      return t.startsWith("estadísticas") || t.startsWith("estadisticas") || t.startsWith("stats") || t.startsWith("córner") || t.startsWith("corner");
    });
    if (tabStats) {
      try { tabStats.click(); } catch (e) {}
      await new Promise(r => setTimeout(r, 240));
    }

    const subTabs = querySelectorAllDeep('[data-editor-id="subTabSquare"], [data-editor-id="pillButton"], button, div').filter(el => el.isConnected && el.children.length <= 2);
    const subCorner = subTabs.find(el => {
      const t = (el.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      return t === "córneres" || t === "córners" || t === "corners" || t === "tiros de esquina";
    });
    if (subCorner) {
      try { subCorner.click(); } catch (e) {}
    }
  }

  // Busca el botón exacto de Córners (Total de córners 166, Córner 1x2 162, 1.er tiempo total 177, Equipo total 167/168)
  function buscarBotonCornerBC(leg, exigirUrlEid = false) {
    if (exigirUrlEid && leg.eid && !(window.location.pathname || "").includes(String(leg.eid))) {
      return { btn: null, motivo: "esperando carga del partido", lineasVistas: [] };
    }

    const marketCards = querySelectorAllDeep('div[data-editor-id="marketCard"]').filter(c => {
      if (!c.isConnected) return false;
      const seen = c.getAttribute("data-polyedge-seen-eid");
      if (seen && leg.eid && seen !== String(leg.eid)) return false;
      return true;
    });

    if (marketCards.length === 0) return { btn: null, motivo: "", lineasVistas: [] };

    const cmkt = (leg.cmkt || "").toUpperCase();
    const outid = String(leg.outid || "");
    const targetL = parseFloat(leg.linea || "0");
    const minKReq = leg.min_k > 1.02 ? Math.max(1.05, leg.min_k - 0.08) : 1.08;
    let ultimoMotivo = "";

    const normSinAcentos = (s) => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

    for (const card of marketCards) {
      const header = card.querySelector('div[data-editor-id="marketCardHeader"]');
      if (!header) continue;
      const hRaw = (header.textContent || "").replace(/\s+/g, " ").trim();
      const hNorm = normSinAcentos(hRaw).split(/corners actuales|current corners/)[0].trim();

      if (!hNorm.includes("corner") && !hNorm.includes("esquina")) continue;

      const esMitad = hNorm.includes("1.er") || hNorm.includes("1st") || hNorm.includes("2nd") || hNorm.includes("2.o") || hNorm.includes("tiempo") || hNorm.includes("half") || hNorm.includes("mitad");
      const cardPlates = Array.from(card.querySelectorAll('div[data-editor-id="outcomePlate"]')).filter(p => p.isConnected);
      if (cardPlates.length < 2) continue;

      // 1) CÓRNER 1X2 (mid 162)
      if (cmkt === "CORNER_1X2") {
        if (!esMitad && (hNorm === "corner 1x2" || hNorm === "corners 1x2")) {
          let cand = null;
          if (cardPlates.length === 3) cand = outid === "1" ? cardPlates[0] : (outid === "3" ? cardPlates[2] : cardPlates[1]);
          else if (cardPlates.length === 2) cand = outid === "1" ? cardPlates[0] : cardPlates[1];
          if (cand) {
            const kV = parseFloat(leerCuotaDeBoton(cand)) || 0;
            if (kV >= minKReq) {
              return { btn: cand, lineaElegida: leg.label || "Córner 1x2", kElegida: kV, motivo: "", lineasVistas: [] };
            }
            ultimoMotivo = `cuota de Córner 1x2 cambió a ${kV}`;
          }
        }
        continue;
      }

      // Auxiliar para tarjetas Over/Under de Córners (pares [Over, Under])
      const evaluarFilasTotalesCorner = (etiquetaPrefijo) => {
        const esOver = outid === "12";
        const filas = [];
        for (let idx = 0; idx + 1 < cardPlates.length; idx += 2) {
          const pOver = cardPlates[idx];
          const pUnder = cardPlates[idx + 1];
          const numL = extraerNumeroLinea(leerNombreLineaDeBoton(pOver) || leerNombreLineaDeBoton(pUnder));
          const kO = parseFloat(leerCuotaDeBoton(pOver)) || 0;
          const kU = parseFloat(leerCuotaDeBoton(pUnder)) || 0;
          if (!isNaN(numL)) filas.push({ lineaNum: numL, pOver, pUnder, kOver: kO, kUnder: kU });
        }

        const exacta = filas.find(f => Math.abs(f.lineaNum - targetL) < 0.05);
        if (exacta) {
          const pCand = esOver ? exacta.pOver : exacta.pUnder;
          const kCand = esOver ? exacta.kOver : exacta.kUnder;
          if (kCand >= minKReq) {
            return { btn: pCand, lineaElegida: `${etiquetaPrefijo} ${esOver ? "Over" : "Under"} ${exacta.lineaNum}`, kElegida: kCand, motivo: "", lineasVistas: [] };
          }
        }

        // Fallback en dirección igual o más segura (Over <= targetL, Under >= targetL)
        const seguras = filas.filter(f => {
          const kLado = esOver ? f.kOver : f.kUnder;
          if (kLado < minKReq) return false;
          return esOver ? (f.lineaNum <= targetL) : (f.lineaNum >= targetL);
        });
        if (seguras.length > 0) {
          seguras.sort((a, b) => Math.abs(a.lineaNum - targetL) - Math.abs(b.lineaNum - targetL));
          const m = seguras[0];
          return {
            btn: esOver ? m.pOver : m.pUnder,
            lineaElegida: `${etiquetaPrefijo} ${esOver ? "Over" : "Under"} ${m.lineaNum}`,
            kElegida: esOver ? m.kOver : m.kUnder,
            motivo: "",
            lineasVistas: []
          };
        }
        ultimoMotivo = `línea ${targetL} de Córners no está abierta`;
        return null;
      };

      // 2) TOTAL DE CÓRNERS DEL PARTIDO (mid 166)
      if (cmkt === "CORNER_TOTAL") {
        if (!esMitad && (hNorm === "total de corners" || hNorm === "total de corneres" || hNorm === "total corners")) {
          const hit = evaluarFilasTotalesCorner("Córners");
          if (hit) return hit;
        }
        continue;
      }

      // 3) 1ER TIEMPO - TOTAL DE CÓRNERS (mid 177)
      if (cmkt === "CORNER_1H") {
        const es1HExacto = (hNorm.startsWith("1.er tiempo") || hNorm.startsWith("1st half")) &&
          (hNorm.endsWith("total de corners") || hNorm.endsWith("total de corneres") || hNorm.endsWith("total corners")) &&
          hNorm.length <= 40;
        if (es1HExacto) {
          const hit = evaluarFilasTotalesCorner("1T Córners");
          if (hit) return hit;
        }
        continue;
      }

      // 4) TOTAL DE CÓRNERS POR EQUIPO (mid 167 Local / 168 Visitante)
      if (cmkt === "CORNER_TEAM") {
        if (!esMitad && (hNorm.endsWith("total de corners") || hNorm.endsWith("total de corneres") || hNorm.endsWith("total corners")) && hNorm !== "total de corners" && hNorm !== "total corners") {
          const eqRef = normSinAcentos((leg.teamSide === "AWAY" || leg.tside === "AWAY") ? leg.away : leg.home);
          const tk = eqRef.split(/\s+/).find(w => w.length >= 3 && !["fc", "sc", "cf", "ac", "club"].includes(w)) || eqRef.slice(0, 5);
          if (!tk || hNorm.includes(tk)) {
            const hit = evaluarFilasTotalesCorner(`Córners ${tk}`);
            if (hit) return hit;
          }
        }
      }
    }

    return { btn: null, motivo: ultimoMotivo, lineasVistas: [] };
  }

  // Busca y despliega automáticamente ("Show all") el botón Over exacto en Saloon Dice (Total, Red Dice Coco total o Green Dice Coco total)
  function buscarBotonSaloonDiceBC(cfg) {
    const marketCards = querySelectorAllDeep('div[data-editor-id="marketCard"]').filter(c => c.isConnected);
    if (marketCards.length === 0) return { btn: null, motivo: "", lineasVistas: [] };

    const sdmkt = (cfg.egmkt || "TOTAL").toUpperCase();
    const targetL = parseFloat(cfg.linea || "0");
    const minKReq = cfg.min_k > 1.02 ? Math.max(1.05, cfg.min_k - 0.04) : 1.15;
    const etiquetaMkt = sdmkt === "RED_TOTAL" ? "Red Over" : (sdmkt === "GREEN_TOTAL" ? "Green Over" : "Total Over");
    let ultimoMotivo = "";
    const lineasVistas = [];

    for (const card of marketCards) {
      const header = card.querySelector('div[data-editor-id="marketCardHeader"]');
      if (!header) continue;
      const hRaw = (header.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      const hText = hRaw.split(/puntos actuales|current points/)[0].trim();

      // Excluir mercados de una sola ronda ("Fifth round - total", "9 round - Red Dice Coco total", etc.)
      if (
        hText.includes("round") ||
        hText.includes("ronda") ||
        hText.includes("1st") ||
        hText.includes("2nd") ||
        hText.includes("3rd") ||
        hText.includes("4th")
      ) {
        continue;
      }

      let coincideCard = false;
      if (sdmkt === "RED_TOTAL") {
        coincideCard = hText.includes("red dice coco") && hText.includes("total");
      } else if (sdmkt === "GREEN_TOTAL") {
        coincideCard = hText.includes("green dice coco") && hText.includes("total");
      } else {
        coincideCard = !hText.includes("coco") && (
          hText === "total" ||
          hText.startsWith("total (") ||
          hText === "over/under" ||
          hText === "más/menos"
        );
      }
      if (!coincideCard) continue;

      const cardPlates = Array.from(card.querySelectorAll('div[data-editor-id="outcomePlate"]')).filter(p => p.isConnected);
      const filas = [];
      for (let idx = 0; idx + 1 < cardPlates.length; idx += 2) {
        const pOver = cardPlates[idx];
        const pUnder = cardPlates[idx + 1];
        const numL = extraerNumeroLinea(leerNombreLineaDeBoton(pOver) || leerNombreLineaDeBoton(pUnder));
        const kO = parseFloat(leerCuotaDeBoton(pOver)) || 0;
        if (!isNaN(numL)) {
          lineasVistas.push(numL);
          filas.push({ lineaNum: numL, pOver, kOver: kO });
        }
      }

      const exacta = filas.find(f => Math.abs(f.lineaNum - targetL) < 0.05);
      if (exacta) {
        if (exacta.kOver >= minKReq) {
          return {
            btn: exacta.pOver,
            lineaElegida: `${etiquetaMkt} ${exacta.lineaNum}`,
            kElegida: exacta.kOver,
            motivo: "",
            lineasVistas
          };
        }
        ultimoMotivo = `la cuota de ${etiquetaMkt} ${exacta.lineaNum} bajó a ${exacta.kOver} (mínimo ${cfg.min_k})`;
      }

      // Si la línea mejor posicionada (ej. 1.60x) está oculta detrás de "Show all", expandirla automáticamente!
      const btnShowMore = card.querySelector('#marketCardShowMoreBtn') ||
        Array.from(card.querySelectorAll("button, div, span")).find(el => {
          if (el.children.length > 2) return false;
          const t = (el.textContent || "").trim().toLowerCase();
          return t === "show all" || t === "mostrar todo" || t === "mostrar más" || t === "mostrar mas" || t === "ver todo";
        });
      if (!exacta && btnShowMore) {
        const txtBtn = (btnShowMore.textContent || "").trim().toLowerCase();
        if (!txtBtn.includes("less") && !txtBtn.includes("menos")) {
          try { btnShowMore.click(); } catch (e) {}
          return { btn: null, motivo: `desplegando todas las líneas de ${etiquetaMkt}...`, lineasVistas };
        }
      }

      // Fallback estrictamente más seguro (Over en línea menor o igual a la solicitada con cuota válida)
      const seguras = filas.filter(f => f.lineaNum <= targetL && f.kOver >= minKReq);
      if (seguras.length > 0) {
        seguras.sort((a, b) => b.lineaNum - a.lineaNum);
        const m = seguras[0];
        return {
          btn: m.pOver,
          lineaElegida: `${etiquetaMkt} ${m.lineaNum}`,
          kElegida: m.kOver,
          motivo: "",
          lineasVistas
        };
      }

      if (filas.length > 0 && !ultimoMotivo) {
        ultimoMotivo = `BC movió las líneas de ${etiquetaMkt} en vivo a ${filas.map(f => f.lineaNum).join(" / ")} (pedida ≤ ${targetL})`;
      }
    }

    return { btn: null, motivo: ultimoMotivo || "mercado Saloon Dice cerrado o cambiando de ronda", lineasVistas };
  }

  function buscarBotonExactoBC(cfg) {
    if (cfg.tipo === "SALOON_DICE") {
      return buscarBotonSaloonDiceBC(cfg);
    }
    if (cfg.tipo === "RACING") {
      return buscarBotonRacingBC(cfg);
    }
    if (cfg.tipo === "CORNER") {
      return buscarBotonCornerBC({
        eid: "",
        cmkt: cfg.cmkt,
        teamSide: cfg.tside,
        tside: cfg.tside,
        outid: cfg.outid,
        linea: cfg.linea,
        home: cfg.home,
        away: cfg.away,
        min_k: cfg.min_k,
        label: cfg.equipo
      }, false);
    }
    if (cfg.tipo === "EGAME_LOCK") {
      return buscarBotonEgameLockBC(
        {
          eid: "",
          home: cfg.equipo || "",
          away: "",
          egmkt: cfg.egmkt,
          outid: cfg.outid,
          linea: cfg.linea,
          label: cfg.equipo
        },
        cfg.max_k > 1.01 ? cfg.max_k : 1.35,
        false
      );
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

  function colapsarBetslipSiAbierto() {
    const hdr = querySelectorDeep('[data-editor-id="betslipHeader"]');
    if (!hdr) return;
    const r = hdr.getBoundingClientRect();
    // Si el header del Betslip subió a la mitad superior de la pantalla, está expandido
    if (r.top > 0 && r.top < window.innerHeight - 160) {
      const quickEl = hdr.querySelector('[data-editor-id="quickBetSwitcher"], [data-editor-id="quickBetSwitcherLabel"], [data-editor-id="quickBetSwitcherButton"]');
      const hijos = Array.from(hdr.querySelectorAll("div, span"));
      const tituloIzq = hijos.find(el => {
        if (quickEl && (el === quickEl || quickEl.contains(el) || el.contains(quickEl))) return false;
        const t = (el.textContent || "").trim().toLowerCase();
        return t.startsWith("betslip") || t.startsWith("cupón");
      });
      try { (tituloIzq || hdr).click(); } catch (e) {}
    }
  }

  function obtenerRutaConIdiomaBC(urlPath) {
    const clean = (urlPath || "").startsWith("/") ? urlPath : `/${urlPath || ""}`;
    const mLoc = (window.location.pathname || "").match(/^\/([a-z]{2}(?:-[a-z]{2})?)\/sports\b/i);
    if (mLoc && !clean.startsWith(`/${mLoc[1]}/`)) {
      return `/${mLoc[1]}${clean}`;
    }
    return clean;
  }

  // Navega internamente (SPA sin recargar documento) hacia la siguiente carrera para NO borrar el Betslip de Betby!
  async function navegarSpaACarreraBC(leg, legCfg) {
    colapsarBetslipSiAbierto();
    await new Promise(r => setTimeout(r, 180));

    // Paso 1: Si ya existe el enlace React Router <a data-discover="true" href="...-eid"> en el DOM, clic directo!
    const linkDirecto = querySelectorAllDeep("a[href]").find(a => (a.getAttribute("href") || "").includes(`-${leg.eid}`));
    if (linkDirecto) {
      try { linkDirecto.click(); } catch (e) {}
      for (let w = 0; w < 12; w++) {
        await new Promise(r => setTimeout(r, 320));
        const chk = buscarBotonRacingBC(legCfg);
        if (chk.btn && chk.btn.isConnected) return chk;
      }
    }

    // Paso 2: Probar pushState + PopStateEvent (React Router v7 de playbc.fun)
    try {
      const fullPath = obtenerRutaConIdiomaBC(leg.urlPath);
      window.history.pushState({}, "", fullPath);
      window.dispatchEvent(new PopStateEvent("popstate"));
    } catch (e) {}

    for (let w = 0; w < 6; w++) {
      await new Promise(r => setTimeout(r, 320));
      const chk = buscarBotonRacingBC(legCfg);
      if (chk.btn && chk.btn.isConnected) return chk;
    }

    // Paso 3 (100% verificado en Betby): Navegar con los pillButtons internos de Betby (Deporte -> Hoy -> Pista -> Carrera)
    const sportIdx = leg.sp === "55" ? 0 : (leg.sp === "58" ? 1 : 2);
    const pills1 = querySelectorAllDeep('[data-editor-id="pillButton"]').filter(p => p.isConnected);
    if (pills1[sportIdx]) {
      try { pills1[sportIdx].click(); } catch (e) {}
      await new Promise(r => setTimeout(r, 650));
    }

    // ¿Apareció ya el link directo en Próxima salida?
    let linkRace = querySelectorAllDeep("a[href]").find(a => (a.getAttribute("href") || "").includes(`-${leg.eid}`));
    if (!linkRace) {
      // Clic en la pestaña "Hoy" / "Today" (índice 4 o por texto)
      const pills2 = querySelectorAllDeep('[data-editor-id="pillButton"]').filter(p => p.isConnected);
      const pillHoy = pills2.find(p => /^(hoy|today)\b/i.test((p.textContent || "").trim())) || pills2[4];
      if (pillHoy) {
        try { pillHoy.click(); } catch (e) {}
        await new Promise(r => setTimeout(r, 650));
      }

      // Buscar acordeón de la pista (ej. "Kempton Park" / "Geelong") y expandirlo
      linkRace = querySelectorAllDeep("a[href]").find(a => (a.getAttribute("href") || "").includes(`-${leg.eid}`));
      if (!linkRace && leg.pista) {
        const pistaLower = leg.pista.trim().toLowerCase();
        // Primero revisar si hay un pillButton de pista arriba
        const pills3 = querySelectorAllDeep('[data-editor-id="pillButton"]').filter(p => p.isConnected);
        const pillPista = pills3.slice(5).find(p => (p.textContent || "").trim().toLowerCase() === pistaLower);
        if (pillPista) {
          try { pillPista.click(); } catch (e) {}
          await new Promise(r => setTimeout(r, 550));
          if (leg.rnumRace) {
            const rItems = querySelectorAllDeep('[data-editor-id="racesListItem"]').filter(x => x.isConnected);
            const rTab = rItems.find(x => (x.textContent || "").trim().toUpperCase().startsWith(leg.rnumRace.toUpperCase()));
            if (rTab) {
              try { rTab.click(); } catch (e) {}
              await new Promise(r => setTimeout(r, 550));
            }
          }
        } else {
          // Acordeón en vista Hoy
          const bloques = querySelectorAllDeep("div, span").filter(el => {
            if (!el.isConnected || el.children.length > 5) return false;
            const t = (el.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
            return t === pistaLower || t.startsWith(pistaLower + " ");
          });
          if (bloques[0]) {
            try { bloques[0].click(); } catch (e) {}
            await new Promise(r => setTimeout(r, 550));
          }
          linkRace = querySelectorAllDeep("a[href]").find(a => (a.getAttribute("href") || "").includes(`-${leg.eid}`));
        }
      }
    }

    if (linkRace && linkRace.isConnected) {
      try { linkRace.click(); } catch (e) {}
    }

    for (let w = 0; w < 22; w++) {
      await new Promise(r => setTimeout(r, 360));
      const chk = buscarBotonRacingBC(legCfg);
      if (chk.btn && chk.btn.isConnected) return chk;
    }

    return buscarBotonRacingBC(legCfg);
  }

  function seleccionarTabComboBetslip() {
    const tabsWrap = querySelectorDeep('[data-editor-id="betslipTabs"]');
    if (!tabsWrap) return;
    const candidatos = Array.from(tabsWrap.querySelectorAll("div, button, span"));
    const tabCombo = candidatos.find(el => {
      if (el.children.length > 1) return false;
      const t = (el.textContent || "").trim().toLowerCase();
      return t === "combo" || t === "combinada" || t === "parlay" || t === "múltiple" || t === "multiple";
    });
    if (tabCombo) {
      try { tabCombo.click(); } catch (e) {}
    }
  }

  // Marcar todas las tarjetas actuales como vistas antes de cambiar de partido SPA
  function marcarMarketCardsActualesComoVistas(eidActual) {
    if (!eidActual) return;
    const cards = querySelectorAllDeep('div[data-editor-id="marketCard"]');
    for (const c of cards) {
      try { c.setAttribute("data-polyedge-seen-eid", String(eidActual)); } catch (e) {}
    }
  }

  function abrirTabTodosMercadosSiExiste() {
    const pills = querySelectorAllDeep('[data-editor-id="eventMarketTab"], [data-editor-id="pillButton"], button, div');
    const tabAll = pills.find(el => {
      if (!el.isConnected || el.children.length > 2) return false;
      const t = (el.textContent || "").trim().toLowerCase();
      return t === "all" || t === "todos" || t === "main" || t === "principales";
    });
    if (tabAll) {
      try { tabAll.click(); } catch (e) {}
    }
  }

  // Busca el botón [data-editor-id="outcomePlate"] DIRECTAMENTE sobre una tarjeta [data-editor-id="eventCard"] (Lobby o Buscador, sin abrir el partido!)
  function buscarBotonEnEventCard(card, leg, maxKTope) {
    if (!card || !card.isConnected) return null;
    const egmkt = (leg.egmkt || "").toUpperCase();
    if (egmkt !== "WIN2" && egmkt !== "1X2") return null;

    const outid = String(leg.outid || "");
    const titles = Array.from(card.querySelectorAll('[data-editor-id="simpleMarketTitle"]'));
    let grupoPlates = [];

    if (titles.length > 0) {
      const targetTitle = titles.find(tEl => {
        const txt = (tEl.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
        if (egmkt === "WIN2") return txt.startsWith("winner") || txt.startsWith("ganador") || txt === "1x2";
        if (egmkt === "1X2") return txt === "1x2" || txt.startsWith("winner") || txt.startsWith("ganador");
        return false;
      }) || titles[0];

      let box = targetTitle.parentElement;
      for (let up = 0; up < 3 && box && box !== card; up++) {
        const pls = Array.from(box.querySelectorAll('div[data-editor-id="outcomePlate"]')).filter(p => p.isConnected);
        if (pls.length >= 2 && pls.length <= 3) {
          grupoPlates = pls;
          break;
        }
        box = box.parentElement;
      }
    }

    if (grupoPlates.length === 0) {
      const allPls = Array.from(card.querySelectorAll('div[data-editor-id="outcomePlate"]')).filter(p => p.isConnected);
      if (allPls.length >= 2 && allPls.length <= 3) {
        grupoPlates = allPls;
      } else if (allPls.length > 3) {
        // Si hay varias columnas en escritorio (ej. 1x2 + Total), las primeras 2 o 3 corresponden siempre al mercado principal Winner / 1x2!
        grupoPlates = egmkt === "WIN2" ? allPls.slice(0, 2) : allPls.slice(0, 3);
      }
    }

    let cand = null;
    if (egmkt === "WIN2" && grupoPlates.length >= 2) {
      cand = outid === "4" ? grupoPlates[0] : grupoPlates[grupoPlates.length === 3 ? 2 : 1];
    } else if (egmkt === "1X2") {
      if (grupoPlates.length === 3) {
        cand = outid === "1" ? grupoPlates[0] : (outid === "3" ? grupoPlates[2] : grupoPlates[1]);
      } else if (grupoPlates.length === 2) {
        cand = outid === "1" ? grupoPlates[0] : grupoPlates[1];
      }
    }

    if (!cand || !cand.isConnected) return null;
    const kVal = parseFloat(leerCuotaDeBoton(cand)) || 0;
    const topeMax = Math.max(maxKTope || 2.15, (leg.k || 1.55) + 0.32);
    if (kVal >= 1.05 && kVal <= topeMax) {
      return { btn: cand, kElegida: kVal };
    }
    return null;
  }

  function obtenerEventCardVisiblePorEid(eid) {
    const sufijo = `-${eid}`;
    const cards = querySelectorAllDeep('[data-editor-id="eventCard"]').filter(c => c.isConnected);
    for (const c of cards) {
      const links = Array.from(c.querySelectorAll("a[href]"));
      if (links.some(a => (a.getAttribute("href") || "").includes(sufijo))) {
        return c;
      }
    }
    return null;
  }

  async function intentarMarcarPataEnPlate(plateGetter, maxIntentos = 5) {
    const prevSelCount = querySelectorAllDeep('[data-editor-id="betslipSelection"]').length;
    let ultimaCuota = 0;
    for (let intento = 0; intento < maxIntentos; intento++) {
      if (querySelectorAllDeep('[data-editor-id="betslipSelection"]').length > prevSelCount) {
        return { ok: true, k: ultimaCuota };
      }
      const fresco = plateGetter();
      if (!fresco || !fresco.btn || !fresco.btn.isConnected) {
        await new Promise(r => setTimeout(r, 180));
        continue;
      }
      ultimaCuota = fresco.kElegida || ultimaCuota;
      // En world MAIN, .click() directo dispara el handler de React sin ser bloqueado por overlays flotantes!
      if (intento === 0) {
        try { fresco.btn.scrollIntoView({ behavior: "instant", block: "center" }); } catch (e) {}
        fresco.btn.style.outline = "4px solid #10b981";
        fresco.btn.click();
      } else {
        hacerClicEnPlateConectado(fresco.btn, intento);
      }
      await new Promise(r => setTimeout(r, 270));
      if (querySelectorAllDeep('[data-editor-id="betslipSelection"]').length > prevSelCount) {
        return { ok: true, k: ultimaCuota };
      }
    }
    return { ok: false, k: 0 };
  }

  // Abre el buscador interno de Betby re-consultando el input fresco (solo se usa si el usuario metió manualmente un mercado especial fuera del Lobby)
  async function escribirEnBuscadorBetby(queryStr) {
    colapsarBetslipSiAbierto();
    let inp = querySelectorDeep('[data-editor-id="searchInput"] input');
    if (!inp || !inp.isConnected) {
      const lupaSvg = querySelectorDeep('[data-editor-id="navbarIcon"] svg[data-cy="ic-search"], svg[data-cy="ic-search"]');
      const btnLupa = lupaSvg ? (lupaSvg.closest('[data-editor-id="navbarIcon"]') || lupaSvg.parentElement || lupaSvg) : null;
      if (btnLupa) {
        try { btnLupa.click(); } catch (e) {}
        for (let w = 0; w < 10; w++) {
          await new Promise(r => setTimeout(r, 140));
          inp = querySelectorDeep('[data-editor-id="searchInput"] input');
          if (inp && inp.isConnected) break;
        }
      }
    }
    if (!inp || !inp.isConnected) return false;

    // Re-consultar input vivo sin destruir la referencia con el botón close
    inp = querySelectorDeep('[data-editor-id="searchInput"] input');
    if (!inp) return false;
    inp.focus();
    setReactInputValue(inp, "");
    await new Promise(r => setTimeout(r, 60));
    inp = querySelectorDeep('[data-editor-id="searchInput"] input') || inp;
    inp.focus();
    setReactInputValue(inp, queryStr);
    inp.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, composed: true, key: "Enter", code: "Enter", keyCode: 13 }));
    return true;
  }

  // Cambia de Lobby deportivo usando el menú desplegable nativo de Betby (svg[data-cy="ic-rounded-arrow"]) en 0.5s SIN recargar y conservando 100% el Betslip!
  async function cambiarLobbyDeportivoBetby(spId) {
    colapsarBetslipSiAbierto();
    const mapaNombres = {
      "137": { tab: "esports", nombres: ["fc 27"] },
      "153": { tab: "esports", nombres: ["nba 2k27", "nba 2k"] },
      "109": { tab: "esports", nombres: ["counter-strike", "cs2"] },
      "110": { tab: "esports", nombres: ["league of legends"] },
      "111": { tab: "esports", nombres: ["dota 2"] },
      "300": { tab: "sports", nombres: ["esoccer", "efútbol", "efutbol"] },
      "302": { tab: "sports", nombres: ["ebasketball", "ebaloncesto"] }
    };
    const cfgSp = mapaNombres[String(spId)];
    if (!cfgSp) return false;

    const arrowSvg = querySelectorDeep('[data-editor-id="navbar"] svg[data-cy="ic-rounded-arrow"], svg[data-cy="ic-rounded-arrow"]');
    const btnDropdown = arrowSvg ? (arrowSvg.closest('[data-editor-id="navbarIcon"]') || arrowSvg.parentElement || arrowSvg) : null;
    if (!btnDropdown) return false;

    try { btnDropdown.click(); } catch (e) {}
    await new Promise(r => setTimeout(r, 320));

    // Seleccionar pestaña Sports/Deportes o Esports dentro del menú
    const todosNodos = querySelectorAllDeep("div, span, button").filter(el => el.isConnected && el.children.length <= 2);
    if (cfgSp.tab === "esports") {
      const tabEsp = todosNodos.find(el => (el.textContent || "").trim().toLowerCase() === "esports");
      if (tabEsp) {
        try { tabEsp.click(); } catch (e) {}
        await new Promise(r => setTimeout(r, 260));
      }
    } else {
      const tabDep = todosNodos.find(el => /^(sports|deportes)$/i.test((el.textContent || "").trim()));
      if (tabDep) {
        try { tabDep.click(); } catch (e) {}
        await new Promise(r => setTimeout(r, 260));
      }
    }

    const itemsMenu = querySelectorAllDeep("div, span").filter(el => el.isConnected && el.children.length <= 3);
    const destino = itemsMenu.find(el => {
      const t = (el.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      return cfgSp.nombres.some(n => t === n || t.startsWith(n + " "));
    });

    if (!destino) return false;
    try { destino.click(); } catch (e) {}

    for (let w = 0; w < 14; w++) {
      await new Promise(r => setTimeout(r, 220));
      if (querySelectorAllDeep('[data-editor-id="eventCard"]').length >= 2) return true;
    }
    return false;
  }

  async function buscarYMarcarPorBuscadorBetby(leg, maxKTope) {
    const queries = Array.isArray(leg.q) && leg.q.length > 0
      ? leg.q
      : [leg.home, leg.away].filter(Boolean);

    for (const qTerm of queries) {
      if (!qTerm || String(qTerm).trim().length < 3) continue;
      const abrio = await escribirEnBuscadorBetby(String(qTerm).trim());
      if (!abrio) return { ok: false, k: 0 };

      let cardEncontrada = null;
      for (let w = 0; w < 14; w++) {
        await new Promise(r => setTimeout(r, 230));
        cardEncontrada = obtenerEventCardVisiblePorEid(leg.eid);
        if (cardEncontrada) break;
        // Si Betby ya mostró "Sin resultados", probar de inmediato el siguiente término del equipo sin esperar 3s!
        if (w >= 4 && querySelectorDeep('[data-editor-id="searchNoResult"]')) break;
      }

      if (!cardEncontrada) continue;

      // Caso A (Ultra-Rápido 0.25s): WIN2 o 1X2 se marca DIRECTAMENTE en la tarjeta del resultado de búsqueda sin salir del buscador!
      if (leg.egmkt === "WIN2" || leg.egmkt === "1X2") {
        const resCard = await intentarMarcarPataEnPlate(() => {
          const cFresco = obtenerEventCardVisiblePorEid(leg.eid);
          return cFresco ? buscarBotonEnEventCard(cFresco, leg, maxKTope) : null;
        }, 4);
        if (resCard.ok) return resCard;
      }

      // Caso B (DC / DNB / TOTAL, o si el mercado no salió en la mini-tarjeta): clic en a[data-editor-id="eventCardContent"] para abrir el partido SPA
      const linkPartido = cardEncontrada.querySelector('a[data-editor-id="eventCardContent"], a[href*="-' + leg.eid + '"]');
      if (linkPartido) {
        marcarMarketCardsActualesComoVistas("prev_search");
        try { linkPartido.click(); } catch (e) {}
        for (let w = 0; w < 16; w++) {
          await new Promise(r => setTimeout(r, 240));
          if (w === 7) abrirTabTodosMercadosSiExiste();
          const chk = buscarBotonEgameLockBC(leg, maxKTope, true);
          if (chk.btn && chk.btn.isConnected) {
            return await intentarMarcarPataEnPlate(() => buscarBotonEgameLockBC(leg, maxKTope, false), 5);
          }
        }
      }
    }

    return { ok: false, k: 0 };
  }

  // Si mientras se agregaban los juegos alguno se suspendió ("Cerrado" / betslipSelectionInactive), quitarlo para desbloquear Place Bet!
  async function limpiarSeleccionesCerradasDelCombo() {
    let removidas = 0;
    const sels = querySelectorAllDeep('[data-editor-id="betslipSelection"]').filter(s => s.isConnected);
    for (const sel of sels) {
      const inactiva = sel.querySelector('[data-editor-id="betslipSelectionInactive"]');
      const txt = (sel.textContent || "").toLowerCase();
      const estaCerrada = Boolean(inactiva) || /\b(cerrado|closed|suspended|suspendido)\b/i.test(txt);
      if (estaCerrada) {
        const btnRem = sel.querySelector('[data-editor-id="betslipSelectionRemoveButton"]');
        if (btnRem) {
          try { btnRem.click(); removidas++; } catch (e) {}
          await new Promise(r => setTimeout(r, 180));
        }
      }
    }
    return removidas;
  }

  async function iniciarComboEgamesBC(comboCfg) {
    ejecutando = true;
    try {
      while (!document.body) {
        await new Promise(r => setTimeout(r, 100));
      }

      if (comboCfg.oid && yaFueEjecutadaOrdenBC(comboCfg.oid)) {
        try { sessionStorage.removeItem(COMBO_STORAGE_KEY); } catch (e) {}
        mostrarBannerEstado(`🛡️ Este Mega-Combo eGames ya fue ejecutado anteriormente.`, "#0284c7");
        return;
      }

      const principales = Array.isArray(comboCfg.legs) ? comboCfg.legs : [];
      const reservas = Array.isArray(comboCfg.reserves) ? comboCfg.reserves : [];
      const metaEquipos = comboCfg.targetCount || principales.length;
      const minKTope = comboCfg.minK > 1.05 ? comboCfg.minK : 1.18;
      const maxKTope = comboCfg.maxK > 1.05 ? comboCfg.maxK : 2.15;

      if (principales.length === 0) return;

      mostrarBannerEstado(
        `💥 Ráfaga v2.9: esperando tarjetas del Lobby para marcar los ${metaEquipos} equipos seguidos sin buscador...`,
        "#7e22ce"
      );

      // 1. CRÍTICO: Esperar hasta que Betby monte REALMENTE las tarjetas [data-editor-id="eventCard"] (no salir antes cuando solo montó el navbar!)
      for (let i = 0; i < 42; i++) {
        const cantCards = querySelectorAllDeep('[data-editor-id="eventCard"]').length;
        if (cantCards >= 2) break;
        await new Promise(r => setTimeout(r, 280));
      }
      await new Promise(r => setTimeout(r, 220));

      try { sessionStorage.removeItem(COMBO_STORAGE_KEY); } catch (e) {}

      // 2. Vaciar selecciones viejas UNA SOLA VEZ y mantener el Betslip colapsado
      await limpiarSeleccionesPreviasBetslip();
      await new Promise(r => setTimeout(r, 160));
      colapsarBetslipSiAbierto();

      const marcadosEids = new Set();
      let agregadasOk = 0;

      // Auxiliar: Barrer en RÁFAGA todas las eventCards visibles ahora mismo en pantalla (0.18s por equipo!)
      const barrerPantallaActual = async (listaCandidatas) => {
        colapsarBetslipSiAbierto();
        for (const leg of listaCandidatas) {
          if (agregadasOk >= metaEquipos) break;
          if (marcadosEids.has(leg.eid)) continue;
          const card = obtenerEventCardVisiblePorEid(leg.eid);
          if (!card) continue;
          const check = buscarBotonEnEventCard(card, leg, maxKTope);
          if (!check) continue;

          const res = await intentarMarcarPataEnPlate(() => {
            const cf = obtenerEventCardVisiblePorEid(leg.eid);
            return cf ? buscarBotonEnEventCard(cf, leg, maxKTope) : null;
          }, 4);

          if (res.ok) {
            marcadosEids.add(leg.eid);
            agregadasOk += 1;
            colapsarBetslipSiAbierto();
            mostrarBannerEstado(`⚡ Ráfaga (${agregadasOk}/${metaEquipos}): ${leg.label} (${res.k || leg.k}x)`, "#059669");
            await new Promise(r => setTimeout(r, 95));
          }
        }
      };

      // Auxiliar: Si faltara 1-2 patas al final del Lobby, tomar directo de las tarjetas visibles en pantalla cualquier favorito abierto dentro del rango [minKTope..maxKTope]!
      const completarDesdeTarjetasAbiertasEnPantalla = async () => {
        const cards = querySelectorAllDeep('[data-editor-id="eventCard"]').filter(c => c.isConnected);
        for (const card of cards) {
          if (agregadasOk >= metaEquipos) break;
          const link = card.querySelector('a[data-editor-id="eventCardContent"], a[href*="/sports/"]');
          const href = link ? (link.getAttribute("href") || "") : "";
          const mEid = href.match(/-(\d{10,})$/);
          if (!mEid) continue;
          const eidCard = mEid[1];
          if (marcadosEids.has(eidCard)) continue;

          const pls = Array.from(card.querySelectorAll('div[data-editor-id="outcomePlate"]')).filter(p => p.isConnected && p.getAttribute("data-active") !== "true");
          if (pls.length < 2) continue;
          // Revisar solo Local [0] o Visitante [último de 2 o 3] (jamás Empate!)
          const indicesRevisar = pls.length >= 3 ? [0, 2] : [0, 1];
          let mejorPl = null;
          let mejorK = 0;
          for (const idxP of indicesRevisar) {
            const kv = parseFloat(leerCuotaDeBoton(pls[idxP])) || 0;
            if (kv >= minKTope && kv <= maxKTope) {
              if (!mejorPl || kv < mejorK) {
                mejorPl = pls[idxP];
                mejorK = kv;
              }
            }
          }
          if (!mejorPl) continue;

          const res = await intentarMarcarPataEnPlate(() => ({ btn: mejorPl, kElegida: mejorK }), 3);
          if (res.ok) {
            marcadosEids.add(eidCard);
            agregadasOk += 1;
            colapsarBetslipSiAbierto();
            mostrarBannerEstado(`⚡ Completando (${agregadasOk}/${metaEquipos}): Favorito Lobby (${mejorK}x)`, "#059669");
            await new Promise(r => setTimeout(r, 95));
          }
        }
      };

      // Auxiliar: Recorrer En Vivo + Próximamente Páginas 1 a 5 de un Lobby deportivo (marca las 12..17 patas en ~5 seg SIN buscador!)
      const barrerLobbyCompleto = async (spId, incluirReservasYAutoTopUp = false) => {
        const poolBarrido = incluirReservasYAutoTopUp ? [...principales, ...reservas] : principales;
        await barrerPantallaActual(poolBarrido);
        if (agregadasOk >= metaEquipos) return;

        // Si quedan patas EN VIVO de este deporte, revisar pestaña "En vivo" / "Live"
        const quedanVivas = poolBarrido.some(l => l.esVivo && !marcadosEids.has(l.eid) && (!spId || String(l.sp) === String(spId)));
        if (quedanVivas) {
          const tabsLive = querySelectorAllDeep('[data-editor-id="sportPageMatchesTab"]').filter(t => t.isConnected);
          const tabLv = tabsLive.find(t => /^(en vivo|live)\b/i.test((t.textContent || "").trim()));
          if (tabLv) {
            try { tabLv.click(); } catch (e) {}
            await new Promise(r => setTimeout(r, 550));
            await barrerPantallaActual(poolBarrido);
          }
        }
        if (agregadasOk >= metaEquipos) return;

        // Abrir pestaña "Próximamente" / "Upcoming" y recorrer Páginas 1 -> 2 -> 3 -> 4 -> 5!
        const tabsSport = querySelectorAllDeep('[data-editor-id="sportPageMatchesTab"]').filter(t => t.isConnected);
        const tabUpcoming = tabsSport.find(t => /próxim|proxim|upcoming|next/i.test((t.textContent || "").trim()));
        if (tabUpcoming) {
          try { tabUpcoming.click(); } catch (e) {}
          await new Promise(r => setTimeout(r, 620));
        }

        for (let pagina = 1; pagina <= 5; pagina++) {
          if (agregadasOk >= metaEquipos) break;
          await barrerPantallaActual(principales);
          if (agregadasOk < metaEquipos && (incluirReservasYAutoTopUp || pagina >= 3)) {
            await barrerPantallaActual(reservas);
          }
          if (agregadasOk < metaEquipos && incluirReservasYAutoTopUp && pagina >= 2) {
            await completarDesdeTarjetasAbiertasEnPantalla();
          }
          if (agregadasOk >= metaEquipos) break;

          const arrows = querySelectorAllDeep('[data-editor-id="eventCardPaginatorArrow"]').filter(a => a.isConnected);
          const nextArrow = arrows.length >= 2 ? arrows[1] : null;
          if (!nextArrow || nextArrow.hasAttribute("disabled")) break;

          // Guardar primer href actual para detectar en cuanto cargó la siguiente página
          const firstBefore = (querySelectorDeep('[data-editor-id="eventCard"] a[href]') || {}).href || "";
          try { nextArrow.click(); } catch (e) {}
          for (let w = 0; w < 8; w++) {
            await new Promise(r => setTimeout(r, 140));
            const firstAfter = (querySelectorDeep('[data-editor-id="eventCard"] a[href]') || {}).href || "";
            if (firstAfter && firstAfter !== firstBefore) break;
          }
        }
      };

      // 3. ETAPA A (RÁFAGA EN EL LOBBY #1): Si todas las patas son del mismo Lobby, aquí mismo quedan marcadas el 100% (12..17 equipos) en ~5 segundos!
      const primerSp = principales[0].sp;
      const todosMismoLobby = principales.every(l => String(l.sp) === String(primerSp));
      await barrerLobbyCompleto(primerSp, todosMismoLobby);

      // Si era 1 solo Lobby y tras llegar a Pág 5 aún faltara alguna pata (ej. un partido en vivo cerró), volver a Pág 1 con reservas + auto-topup!
      if (todosMismoLobby && agregadasOk < metaEquipos) {
        await barrerLobbyCompleto(primerSp, true);
      }

      // 4. ETAPA B (Solo si el usuario combinó varios deportes distintos): cambiar de Lobby con el menú nativo de Betby (0.5s, sin buscador!)
      if (!todosMismoLobby && agregadasOk < metaEquipos) {
        const vistosSp = new Set([String(primerSp)]);
        for (const l of principales) {
          if (agregadasOk >= metaEquipos) break;
          if (!marcadosEids.has(l.eid) && l.sp && !vistosSp.has(String(l.sp))) {
            vistosSp.add(String(l.sp));
            mostrarBannerEstado(`⚡ Cambiando a Lobby ${l.spLobby} (${agregadasOk}/${metaEquipos} listos)...`, "#6d28d9");
            const cambioOk = await cambiarLobbyDeportivoBetby(l.sp);
            if (cambioOk) {
              await barrerLobbyCompleto(l.sp, true);
            }
          }
        }
      }

      // 5. ETAPA C (Solo si el usuario eligió manualmente mercados especiales DNB/DC/TOTAL que requieren abrir partido):
      const especialesManuales = principales.filter(l => !marcadosEids.has(l.eid) && l.egmkt !== "WIN2" && l.egmkt !== "1X2");
      for (const leg of especialesManuales) {
        if (agregadasOk >= metaEquipos) break;
        const resSearch = await buscarYMarcarPorBuscadorBetby(leg, maxKTope);
        if (resSearch.ok) {
          marcadosEids.add(leg.eid);
          agregadasOk += 1;
        }
      }

      if (agregadasOk === 0) {
        mostrarBannerEstado(`🛑 No se pudo agregar ninguna partida del Combo. Tu saldo está intacto.`, "#b45309");
        return;
      }

      // 5. ETAPA C: Abrir Betslip verde, pasar a "Combo / Combinada", limpiar cualquier "Cerrado" y reponer con reserva si faltara alguna!
      asegurarBetslipExpandido();
      await new Promise(r => setTimeout(r, 380));

      if (agregadasOk >= 2) {
        seleccionarTabComboBetslip();
        await new Promise(r => setTimeout(r, 300));
      }

      let cerradasLimpiadas = await limpiarSeleccionesCerradasDelCombo();
      let activasFinales = querySelectorAllDeep('[data-editor-id="betslipSelection"]').length;

      // Si alguna en vivo se cerró en esos segundos, reponerla directo desde las tarjetas visibles del mismo Lobby (sin abrir buscador!)
      if (activasFinales < metaEquipos) {
        colapsarBetslipSiAbierto();
        await barrerPantallaActual(reservas);
        activasFinales = querySelectorAllDeep('[data-editor-id="betslipSelection"]').length;
        if (activasFinales < metaEquipos) {
          await completarDesdeTarjetasAbiertasEnPantalla();
        }
        asegurarBetslipExpandido();
        await new Promise(r => setTimeout(r, 320));
        if (activasFinales >= 2) seleccionarTabComboBetslip();
        await limpiarSeleccionesCerradasDelCombo();
        activasFinales = querySelectorAllDeep('[data-editor-id="betslipSelection"]').length;
      }

      let inputCombo = null;
      for (let i = 0; i < 16; i++) {
        inputCombo = obtenerInputVisibleComboStake();
        if (inputCombo) break;
        if (i === 2 || i === 7) {
          asegurarBetslipExpandido();
          if (activasFinales >= 2) seleccionarTabComboBetslip();
        }
        await new Promise(r => setTimeout(r, 250));
      }

      if (inputCombo) {
        inputCombo.style.outline = "3px solid #fbbf24";
        for (let k = 0; k < 4; k++) {
          inputCombo.focus();
          setReactInputValue(inputCombo, comboCfg.stake);
          await new Promise(r => setTimeout(r, 230));
          const valLimpio = String(inputCombo.value || "").replace(/[^0-9.]/g, "");
          if (valLimpio === String(comboCfg.stake)) break;
        }
      }

      let txtCuotaTotal = "";
      const lineasTotal = querySelectorAllDeep('[data-editor-id="betslipTotalLine"]');
      if (lineasTotal.length > 0) {
        const rawT = (lineasTotal[0].textContent || "").replace(",", ".");
        const mC = rawT.match(/(\d+\.\d+)/);
        if (mC) txtCuotaTotal = ` · Multiplicador BC: x${mC[1]}`;
      }

      const posiblesBotones = querySelectorAllDeep('button[data-editor-id="betslipPlaceBetButton"], [data-editor-id="betslipContent"] button');
      const btnApostar = posiblesBotones.find(b => {
        const idEd = b.getAttribute("data-editor-id") || "";
        const txt = (b.textContent || "").trim().toLowerCase();
        return idEd === "betslipPlaceBetButton" || txt.includes("place bet") || txt.includes("realizar apuesta") || txt.includes("apostar");
      });

      if (btnApostar) {
        btnApostar.style.outline = "4px solid #fbbf24";
        btnApostar.style.boxShadow = "0 0 22px rgba(251, 191, 36, 0.9)";
        if (comboCfg.autoconfirm && activasFinales >= metaEquipos && cerradasLimpiadas === 0 && !btnApostar.disabled) {
          if (comboCfg.oid) marcarOrdenEjecutadaBC(comboCfg.oid);
          btnApostar.click();
          mostrarBannerEstado(`✅ ¡COMBO DE ${activasFinales} EQUIPOS ENVIADO! ($${comboCfg.stake}${txtCuotaTotal})`, "#059669");
          return;
        }
      }

      mostrarBannerEstado(
        `✅ ¡COMBO COMPLETO DE ${activasFinales}/${metaEquipos} EQUIPOS LISTO! ($${comboCfg.stake}${txtCuotaTotal}). Dale a «PLACE BET / Realizar apuesta».`,
        "#059669"
      );
    } finally {
      ejecutando = false;
    }
  }

  function obtenerInputVisibleComboStake() {
    const todos = querySelectorAllDeep('[data-editor-id="betslipStakeInput"] input, [data-editor-id="betslipContent"] input[inputmode="decimal"]');
    const visibles = todos.filter(inp => {
      const r = inp.getBoundingClientRect();
      return r.width > 12 && r.height > 8;
    });
    if (visibles.length > 0) {
      // En modo Combo, los primeros wrappers están vacíos/ocultos y el último visible es la apuesta total del Combo!
      return visibles[visibles.length - 1];
    }
    return todos.length > 0 ? todos[todos.length - 1] : null;
  }

  async function iniciarComboRacingBC(comboCfg) {
    ejecutando = true;
    try {
      while (!document.body) {
        await new Promise(r => setTimeout(r, 100));
      }

      if (comboCfg.oid && yaFueEjecutadaOrdenBC(comboCfg.oid)) {
        try { sessionStorage.removeItem(COMBO_STORAGE_KEY); } catch (e) {}
        mostrarBannerEstado(`🛡️ Este Combo ya fue ejecutado anteriormente.`, "#0284c7");
        return;
      }

      const legs = comboCfg.legs || [];
      const totalLegs = legs.length;
      mostrarBannerEstado(`🧩 Armando Combo de ${totalLegs} carreras: cargando Pata 1/${totalLegs} (#${legs[0].rnum} ${legs[0].rname})...`, "#047857");

      // 1. Esperar que cargue la Carrera #1 (donde se abrió la pestaña)
      const cfg0 = {
        tipo: "RACING",
        rmkt: (legs[0].rmkt || "PLACE").toUpperCase(),
        rnum: String(legs[0].rnum || ""),
        rname: String(legs[0].rname || ""),
        linea: `#${legs[0].rnum} ${legs[0].rname}`,
        min_k: 1.01
      };

      let hallazgo0 = null;
      for (let i = 0; i < 38; i++) {
        const res0 = buscarBotonRacingBC(cfg0);
        if (res0.btn && res0.btn.isConnected) {
          hallazgo0 = res0;
          break;
        }
        await new Promise(r => setTimeout(r, 380));
      }

      // Ya cargó BC (pasó cualquier redirección inicial /es/sports/...), limpiamos sessionStorage para que no repita al refrescar
      try { sessionStorage.removeItem(COMBO_STORAGE_KEY); } catch (e) {}

      // 2. Vaciar selecciones viejas UNA SOLA VEZ antes de empezar a meter las patas del Combo!
      await limpiarSeleccionesPreviasBetslip();
      await new Promise(r => setTimeout(r, 250));

      let agregadasOk = 0;
      const saltadas = [];

      // 3. Recorrer secuencialmente de Pata 1 hasta Pata N sin recargar la página!
      for (let idx = 0; idx < totalLegs; idx++) {
        const leg = legs[idx];
        const legCfg = {
          tipo: "RACING",
          rmkt: (leg.rmkt || "PLACE").toUpperCase(),
          rnum: String(leg.rnum || ""),
          rname: String(leg.rname || ""),
          linea: `#${leg.rnum} ${leg.rname}`,
          min_k: 1.01
        };

        mostrarBannerEstado(`🧩 Combo (${idx + 1}/${totalLegs}): buscando #${leg.rnum} ${leg.rname} en ${leg.pista} ${leg.rnumRace}...`, "#047857");

        let hallazgo = null;
        if (idx === 0 && hallazgo0 && hallazgo0.btn && hallazgo0.btn.isConnected) {
          hallazgo = hallazgo0;
        } else {
          hallazgo = await navegarSpaACarreraBC(leg, legCfg);
        }

        if (!hallazgo || !hallazgo.btn || !hallazgo.btn.isConnected) {
          saltadas.push(`#${leg.rnum} ${leg.rname}`);
          continue;
        }

        const prevSelCount = querySelectorAllDeep('[data-editor-id="betslipSelection"]').length;
        let entroPata = false;

        for (let intento = 0; intento < 8; intento++) {
          const ahoraCount = querySelectorAllDeep('[data-editor-id="betslipSelection"]').length;
          if (ahoraCount > prevSelCount) {
            entroPata = true;
            break;
          }
          const fresco = buscarBotonRacingBC(legCfg);
          if (!fresco.btn || !fresco.btn.isConnected) {
            await new Promise(r => setTimeout(r, 300));
            continue;
          }
          hacerClicEnPlateConectado(fresco.btn, intento);
          await new Promise(r => setTimeout(r, 420));
          if (querySelectorAllDeep('[data-editor-id="betslipSelection"]').length > prevSelCount) {
            entroPata = true;
            break;
          }
        }

        if (entroPata) {
          agregadasOk += 1;
          mostrarBannerEstado(`✅ Pata ${idx + 1}/${totalLegs} lista: #${leg.rnum} ${leg.rname} (${leg.rmkt})`, "#059669");
          await new Promise(r => setTimeout(r, 260));
        } else {
          saltadas.push(`#${leg.rnum} ${leg.rname}`);
        }
      }

      if (agregadasOk === 0) {
        mostrarBannerEstado(`🛑 No se pudo marcar ninguna carrera del Combo (cerraron puertas o cuotas). Tu saldo no fue tocado.`, "#b45309");
        return;
      }

      // 4. Desplegar el Betslip verde, activar pestaña "Combo" y escribir el monto total ($1, etc.)
      asegurarBetslipExpandido();
      await new Promise(r => setTimeout(r, 400));

      if (agregadasOk >= 2) {
        seleccionarTabComboBetslip();
        await new Promise(r => setTimeout(r, 320));
      }

      let inputCombo = null;
      for (let i = 0; i < 16; i++) {
        inputCombo = obtenerInputVisibleComboStake();
        if (inputCombo) break;
        if (i === 2 || i === 7) {
          asegurarBetslipExpandido();
          if (agregadasOk >= 2) seleccionarTabComboBetslip();
        }
        await new Promise(r => setTimeout(r, 280));
      }

      if (inputCombo) {
        inputCombo.style.outline = "3px solid #fbbf24";
        for (let k = 0; k < 4; k++) {
          inputCombo.focus();
          setReactInputValue(inputCombo, comboCfg.stake);
          await new Promise(r => setTimeout(r, 260));
          const valLimpio = String(inputCombo.value || "").replace(/[^0-9.]/g, "");
          if (valLimpio === String(comboCfg.stake)) break;
        }
      }

      // Leer cuota total visible del Combo en BC si aparece
      let txtCuotaTotal = "";
      const lineasTotal = querySelectorAllDeep('[data-editor-id="betslipTotalLine"]');
      if (lineasTotal.length > 0) {
        const rawT = (lineasTotal[0].textContent || "").replace(",", ".");
        const mC = rawT.match(/(\d+\.\d+)/);
        if (mC) txtCuotaTotal = ` · Cuota Total BC: ${mC[1]}x`;
      }

      const posiblesBotones = querySelectorAllDeep('button[data-editor-id="betslipPlaceBetButton"], [data-editor-id="betslipContent"] button');
      const btnApostar = posiblesBotones.find(b => {
        const idEd = b.getAttribute("data-editor-id") || "";
        const txt = (b.textContent || "").trim().toLowerCase();
        return idEd === "betslipPlaceBetButton" || txt.includes("place bet") || txt.includes("realizar apuesta") || txt.includes("apostar");
      });

      if (btnApostar) {
        btnApostar.style.outline = "4px solid #fbbf24";
        btnApostar.style.boxShadow = "0 0 22px rgba(251, 191, 36, 0.9)";
        // Solo auto-confirmar si 1-Clic está ON y entraron TODAS las patas pedidas sin ninguna saltada!
        if (comboCfg.autoconfirm && saltadas.length === 0 && !btnApostar.disabled) {
          if (comboCfg.oid) marcarOrdenEjecutadaBC(comboCfg.oid);
          btnApostar.click();
          mostrarBannerEstado(`✅ ¡COMBO DE ${agregadasOk} CARRERAS ENVIADO! ($${comboCfg.stake}${txtCuotaTotal})`, "#059669");
          return;
        }
      }

      const notaSaltadas = saltadas.length > 0 ? ` (⚠️ Cerró antes: ${saltadas.join(", ")})` : "";
      mostrarBannerEstado(
        `✅ ¡COMBO DE ${agregadasOk}/${totalLegs} CARRERAS LISTO EN TU CAJA VERDE! ($${comboCfg.stake}${txtCuotaTotal})${notaSaltadas}. Solo revisa y dale a «Place Bet».`,
        "#059669"
      );
    } finally {
      ejecutando = false;
    }
  }

  // Armador SPA Multi-Partido para Combos de CORNERS o FRANCOTIRADOR +EV (2-3 Partidos Reales) sin recargar página
  async function iniciarComboCornersBC(comboCfg) {
    const esSniper = comboCfg.mode === "SNIPER";
    const tituloModo = esSniper ? "🎯 Doble/Triple Francotirador +EV" : "🚩 Combo de Corners";
    const colorModo = esSniper ? "#047857" : "#4d7c0f";
    const fnBuscarPata = (leg, exigir) => esSniper
      ? buscarBotonEgameLockBC(leg, leg.max_k || 3.5, exigir)
      : buscarBotonCornerBC(leg, exigir);

    ejecutando = true;
    try {
      while (!document.body) {
        await new Promise(r => setTimeout(r, 100));
      }

      if (comboCfg.oid && yaFueEjecutadaOrdenBC(comboCfg.oid)) {
        try { sessionStorage.removeItem(COMBO_STORAGE_KEY); } catch (e) {}
        mostrarBannerEstado(`🛡️ Este ${tituloModo} ya fue ejecutado anteriormente.`, "#0284c7");
        return;
      }

      const principales = Array.isArray(comboCfg.legs) ? comboCfg.legs : [];
      const reservas = Array.isArray(comboCfg.reserves) ? comboCfg.reserves : [];
      const metaPartidos = comboCfg.targetCount || principales.length;
      if (principales.length === 0) return;

      mostrarBannerEstado(`${tituloModo} (${metaPartidos} partidos): cargando #1 (${principales[0].home} vs ${principales[0].away})...`, colorModo);

      // 1. Esperar Partido #1
      let hallazgo0 = null;
      for (let i = 0; i < 36; i++) {
        if (!esSniper && (i === 4 || i === 10 || i === 18)) {
          await abrirTabCornersSiExiste();
        } else if (esSniper && principales[0].egmkt === "TOTAL" && (i === 6 || i === 14)) {
          abrirTabTotalsSiExiste();
        }
        const res0 = fnBuscarPata(principales[0], false);
        if (res0.btn && res0.btn.isConnected) {
          hallazgo0 = res0;
          break;
        }
        await new Promise(r => setTimeout(r, 320));
      }

      try { sessionStorage.removeItem(COMBO_STORAGE_KEY); } catch (e) {}

      await limpiarSeleccionesPreviasBetslip();
      await new Promise(r => setTimeout(r, 180));
      colapsarBetslipSiAbierto();

      const colaTotal = [...principales, ...reservas];
      let agregadasOk = 0;
      let prevEid = principales[0].eid;

      for (let idx = 0; idx < colaTotal.length; idx++) {
        if (agregadasOk >= metaPartidos) break;
        const leg = colaTotal[idx];
        mostrarBannerEstado(`${tituloModo} (${agregadasOk + 1}/${metaPartidos}): ${leg.home} vs ${leg.away} → ${leg.label}...`, colorModo);

        let listoParaMarcar = false;
        if (idx === 0 && hallazgo0 && hallazgo0.btn && hallazgo0.btn.isConnected) {
          listoParaMarcar = true;
        } else {
          // Navegar por el buscador nativo de Betby (100% clubes reales de fútbol indexados!) y abrir el partido SPA
          marcarMarketCardsActualesComoVistas(prevEid);
          const queries = Array.isArray(leg.q) && leg.q.length > 0 ? leg.q : [leg.home, leg.away];
          for (const qTerm of queries) {
            if (!qTerm || String(qTerm).trim().length < 3) continue;
            const okInp = await escribirEnBuscadorBetby(String(qTerm).trim());
            if (!okInp) break;

            let cardEv = null;
            for (let w = 0; w < 14; w++) {
              await new Promise(r => setTimeout(r, 230));
              cardEv = obtenerEventCardVisiblePorEid(leg.eid);
              if (cardEv) break;
              if (w >= 4 && querySelectorDeep('[data-editor-id="searchNoResult"]')) break;
            }
            if (!cardEv) continue;

            const linkMatch = cardEv.querySelector('a[data-editor-id="eventCardContent"], a[href*="-' + leg.eid + '"]');
            if (linkMatch) {
              try { linkMatch.click(); } catch (e) {}
              for (let w = 0; w < 22; w++) {
                await new Promise(r => setTimeout(r, 260));
                if (!esSniper && (w === 3 || w === 8 || w === 14)) await abrirTabCornersSiExiste();
                else if (esSniper && leg.egmkt === "TOTAL" && (w === 5 || w === 12)) abrirTabTotalsSiExiste();
                const chk = fnBuscarPata(leg, true);
                if (chk.btn && chk.btn.isConnected) {
                  listoParaMarcar = true;
                  break;
                }
              }
            }
            if (listoParaMarcar) break;
          }
        }
        prevEid = leg.eid;

        if (!listoParaMarcar) continue;

        const resClick = await intentarMarcarPataEnPlate(() => fnBuscarPata(leg, false), 5);
        if (resClick.ok) {
          agregadasOk += 1;
          colapsarBetslipSiAbierto();
          mostrarBannerEstado(`✅ (${agregadasOk}/${metaPartidos}) Listo: ${leg.label} (${resClick.k || leg.k}x)`, "#059669");
          await new Promise(r => setTimeout(r, 160));
        }
      }

      if (agregadasOk === 0) {
        mostrarBannerEstado(`🛑 No se pudo marcar ningún mercado de Corners. Tu saldo no fue tocado.`, "#b45309");
        return;
      }

      asegurarBetslipExpandido();
      await new Promise(r => setTimeout(r, 380));
      if (agregadasOk >= 2) {
        seleccionarTabComboBetslip();
        await new Promise(r => setTimeout(r, 300));
      }
      await limpiarSeleccionesCerradasDelCombo();
      const activas = querySelectorAllDeep('[data-editor-id="betslipSelection"]').length;

      let inputCombo = null;
      for (let i = 0; i < 14; i++) {
        inputCombo = obtenerInputVisibleComboStake();
        if (inputCombo) break;
        if (i === 3 || i === 8) {
          asegurarBetslipExpandido();
          if (activas >= 2) seleccionarTabComboBetslip();
        }
        await new Promise(r => setTimeout(r, 250));
      }

      if (inputCombo) {
        inputCombo.style.outline = "3px solid #fbbf24";
        for (let k = 0; k < 4; k++) {
          inputCombo.focus();
          setReactInputValue(inputCombo, comboCfg.stake);
          await new Promise(r => setTimeout(r, 220));
          if (String(inputCombo.value || "").replace(/[^0-9.]/g, "") === String(comboCfg.stake)) break;
        }
      }

      let txtCuotaTotal = "";
      const lineasTotal = querySelectorAllDeep('[data-editor-id="betslipTotalLine"]');
      if (lineasTotal.length > 0) {
        const mC = (lineasTotal[0].textContent || "").replace(",", ".").match(/(\d+\.\d+)/);
        if (mC) txtCuotaTotal = ` · Cuota Total BC: x${mC[1]}`;
      }

      const posiblesBotones = querySelectorAllDeep('button[data-editor-id="betslipPlaceBetButton"], [data-editor-id="betslipContent"] button');
      const btnApostar = posiblesBotones.find(b => {
        const idEd = b.getAttribute("data-editor-id") || "";
        const txt = (b.textContent || "").trim().toLowerCase();
        return idEd === "betslipPlaceBetButton" || txt.includes("place bet") || txt.includes("realizar apuesta") || txt.includes("apostar");
      });

      if (btnApostar) {
        btnApostar.style.outline = "4px solid #fbbf24";
        btnApostar.style.boxShadow = "0 0 22px rgba(251, 191, 36, 0.9)";
        if (comboCfg.autoconfirm && activas >= metaPartidos && !btnApostar.disabled) {
          if (comboCfg.oid) marcarOrdenEjecutadaBC(comboCfg.oid);
          btnApostar.click();
          mostrarBannerEstado(`✅ ¡COMBO DE CORNERS (${activas} PARTIDOS) ENVIADO! ($${comboCfg.stake}${txtCuotaTotal})`, "#059669");
          return;
        }
      }

      mostrarBannerEstado(
        `✅ ¡COMBO DE CORNERS (${activas}/${metaPartidos} PARTIDOS) LISTO! ($${comboCfg.stake}${txtCuotaTotal}). Revisa y dale a «PLACE BET / Realizar apuesta».`,
        "#059669"
      );
    } finally {
      ejecutando = false;
    }
  }

  let ejecutando = false;

  async function iniciarBC() {
    if (ejecutando) return;
    const comboCfg = capturarComboBC();
    if (comboCfg && Array.isArray(comboCfg.legs) && comboCfg.legs.length >= 2) {
      if (comboCfg.mode === "CORNERS" || comboCfg.mode === "SNIPER" || (comboCfg.legs[0] && comboCfg.legs[0].cmkt)) {
        await iniciarComboCornersBC(comboCfg);
      } else if (comboCfg.mode === "EGAMES" || (comboCfg.legs[0] && comboCfg.legs[0].egmkt)) {
        await iniciarComboEgamesBC(comboCfg);
      } else {
        await iniciarComboRacingBC(comboCfg);
      }
      return;
    }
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

      const descIni = (cfg.tipo === "RACING" || cfg.tipo === "SALOON_DICE") ? (cfg.equipo || cfg.linea) : `${cfg.tipo} ${cfg.linea}`;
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
        if (cfg.tipo === "CORNER" && (i === 3 || i === 8 || i === 15)) {
          await abrirTabCornersSiExiste();
        } else if (cfg.tipo === "SALOON_DICE" && (i === 5 || i === 12)) {
          abrirTabTodosSiExiste();
        } else if (cfg.tipo !== "RACING" && cfg.tipo !== "SALOON_DICE" && (i === 7 || i === 15)) {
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

      const etiquetaExito = (cfg.tipo === "RACING" || cfg.tipo === "EGAME_LOCK" || cfg.tipo === "CORNER" || cfg.tipo === "SALOON_DICE")
        ? (lineaFinalMarcada || cfg.equipo || cfg.linea)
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
