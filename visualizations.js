/* ==========================================================================
   Interactive Educational & Astrophysics Visualizations
   All Canvas drawings respect theme colors & prefers-reduced-motion.
   ========================================================================== */

window.DeckViz = (function () {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const redrawHooks = [];

  function cssVar(name, fallback) {
    const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return val || fallback;
  }

  function themePalette() {
    const light = document.documentElement.getAttribute("data-theme") === "light";
    return {
      light,
      bg: cssVar("--bg", "#070d19"),
      surface: cssVar("--surface", "#111d33"),
      text: cssVar("--text", "#f4f6fa"),
      muted: cssVar("--text-muted", "#a6b5cc"),
      border: cssVar("--border", "rgba(244,246,250,0.14)"),
      accent: cssVar("--accent", "#e8a838"),
      blue: cssVar("--data-blue", "#4ea8de"),
      coral: cssVar("--data-coral", "#e06d53"),
      green: cssVar("--data-green", "#3bb273"),
      grid: light ? "rgba(11,20,38,0.09)" : "rgba(244,246,250,0.08)",
      axis: light ? "rgba(11,20,38,0.35)" : "rgba(244,246,250,0.28)"
    };
  }

  function setupHiDPI(canvas, logicalW, logicalH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(logicalW * dpr) || canvas.height !== Math.round(logicalH * dpr)) {
      canvas.width = Math.round(logicalW * dpr);
      canvas.height = Math.round(logicalH * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: logicalW, h: logicalH };
  }

  function fmtHu(num, digits) {
    return Number(num).toFixed(digits).replace(".", ",");
  }

  function seededNoise(seed) {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return (x - Math.floor(x)) * 2 - 1;
  }

  /* ----------------------------------------------------------------------
     SLIDE 1: Subtle Hero Starfield
     ---------------------------------------------------------------------- */
  function initHeroStars() {
    const canvas = document.getElementById("heroStarCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const stars = [];
    for (let i = 0; i < 65; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.6 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 0.9,
        warm: i % 5 === 0
      });
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    function draw(t) {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      const sec = t * 0.001;
      for (const s of stars) {
        const alpha = reducedMotion ? 0.45 : 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(sec * s.speed + s.phase));
        ctx.fillStyle = s.warm ? `rgba(232,168,56,${alpha})` : `rgba(244,246,250,${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reducedMotion) requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  /* ----------------------------------------------------------------------
     SLIDE 2: Neural Network Simulator & MI Hierarchy
     ---------------------------------------------------------------------- */
  function initSlide2() {
    const nnCanvas = document.getElementById("nnCanvas");
    const depthEl = document.getElementById("nnDepth");
    const periodEl = document.getElementById("nnPeriod");
    const depthVal = document.getElementById("nnDepthVal");
    const periodVal = document.getElementById("nnPeriodVal");
    const summaryEl = document.getElementById("nnSummary");
    if (!nnCanvas) return;

    // Trained 2 -> 4 -> 3 -> 1 eclipsing-binary classifier with standard sigmoid:
    // requires BOTH noticeable eclipse depth (x1) AND regular periodicity (x2).
    const w1 = [
      [-0.33, -1.77],
      [2.01, 1.90],
      [1.14, -3.43],
      [-3.66, 1.38]
    ];
    const b1 = [0.42, -2.57, -0.67, -0.71];
    const w2 = [
      [-1.41, 2.43, -2.02, -2.52],
      [0.45, -0.68, 1.19, 1.11],
      [-1.07, 2.18, -2.12, -2.41]
    ];
    const b2 = [0.40, -0.25, 0.40];
    const w3 = [4.93, -2.01, 4.44];
    const b3 = -4.00;

    function sig(z) {
      return 1 / (1 + Math.exp(-z));
    }

    function drawNetwork() {
      const p = themePalette();
      const { ctx, w, h } = setupHiDPI(nnCanvas, 640, 270);
      const x1 = parseFloat(depthEl.value);
      const x2 = parseFloat(periodEl.value);
      depthVal.textContent = fmtHu(x1, 2);
      periodVal.textContent = fmtHu(x2, 2);

      const h1 = w1.map((row, i) => sig(row[0] * x1 + row[1] * x2 + b1[i]));
      const h2 = w2.map((row, i) => sig(row.reduce((acc, weight, j) => acc + weight * h1[j], b2[i])));
      const out = sig(w3.reduce((acc, weight, j) => acc + weight * h2[j], b3));

      ctx.clearRect(0, 0, w, h);
      const layers = [
        { x: 96, vals: [x1, x2], labels: ["Fényesség-esés", "Periódusosság"], title: "Bemenet" },
        { x: 252, vals: h1, title: "Rejtett réteg 1" },
        { x: 408, vals: h2, title: "Rejtett réteg 2" },
        { x: 552, vals: [out], labels: ["Fedési kettős?"], title: "Kimenet" }
      ];

      function nodeY(count, idx) {
        const top = 54;
        const bottom = h - 44;
        if (count === 1) return (top + bottom) / 2;
        return top + ((bottom - top) * idx) / (count - 1);
      }

      // Connections (normalized transmitted signal |w_ij| * a_i per layer)
      const weightMats = [w1, w2, [w3]];
      const layerNorm = [3.66, 2.52, 4.93];
      for (let l = 0; l < layers.length - 1; l++) {
        const A = layers[l];
        const B = layers[l + 1];
        const mat = weightMats[l];
        const norm = layerNorm[l];
        for (let i = 0; i < A.vals.length; i++) {
          for (let j = 0; j < B.vals.length; j++) {
            const wt = mat[j][i];
            const signal = (Math.abs(wt) / norm) * A.vals[i];
            ctx.beginPath();
            ctx.moveTo(A.x, nodeY(A.vals.length, i));
            ctx.lineTo(B.x, nodeY(B.vals.length, j));
            ctx.lineWidth = 0.75 + Math.min(2.85, signal * 3.1);
            ctx.strokeStyle = wt >= 0
              ? `rgba(232,168,56,${0.14 + Math.min(0.76, signal * 0.82)})`
              : `rgba(78,168,222,${0.14 + Math.min(0.76, signal * 0.82)})`;
            ctx.stroke();
          }
        }
      }

      // Layer Headers & Nodes
      ctx.font = "600 13px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      for (const layer of layers) {
        ctx.fillStyle = p.muted;
        ctx.fillText(layer.title, layer.x, 22);
        layer.vals.forEach((v, idx) => {
          const y = nodeY(layer.vals.length, idx);
          ctx.beginPath();
          ctx.arc(layer.x, y, 16, 0, Math.PI * 2);
          ctx.fillStyle = p.surface;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(layer.x, y, 14, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(232,168,56,${0.10 + v * 0.82})`;
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = v > 0.55 ? p.accent : p.axis;
          ctx.stroke();

          ctx.fillStyle = v > 0.62 && !p.light ? "#070d19" : p.text;
          ctx.font = "700 12px 'Plus Jakarta Sans', sans-serif";
          ctx.textBaseline = "middle";
          ctx.fillText(fmtHu(v, 2), layer.x, y);
          ctx.textBaseline = "alphabetic";
        });
      }

      // Input & Output Callouts + Weight Sign Legend
      ctx.font = "500 12px 'Plus Jakarta Sans', sans-serif";
      ctx.fillStyle = p.muted;
      ctx.textAlign = "center";
      ctx.fillText("x₁", layers[0].x - 32, nodeY(2, 0) + 4);
      ctx.fillText("x₂", layers[0].x - 32, nodeY(2, 1) + 4);
      ctx.fillStyle = out > 0.65 ? p.green : (out > 0.4 ? p.accent : p.coral);
      ctx.font = "700 14px 'Space Grotesk', sans-serif";
      ctx.fillText(`${Math.round(out * 100)}%`, layers[3].x, nodeY(1, 0) + 36);

      // Subtle vector legend for edge weight signs and activation
      const legY = h - 12;
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = p.accent;
      ctx.beginPath();
      ctx.moveTo(22, legY - 3);
      ctx.lineTo(36, legY - 3);
      ctx.stroke();

      ctx.strokeStyle = p.blue;
      ctx.beginPath();
      ctx.moveTo(164, legY - 3);
      ctx.lineTo(178, legY - 3);
      ctx.stroke();

      ctx.font = "500 11px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = p.muted;
      ctx.fillText("Pozitív súly (+w)", 42, legY);
      ctx.fillText("Negatív súly (-w)", 184, legY);
      ctx.textAlign = "right";
      ctx.fillText("Aktiváció: σ(Σ wᵢxᵢ + b)", w - 22, legY);

      let verdict;
      if (out > 0.7) {
        verdict = "Erős fedési kettős jelölt: mindkét bemenet magas, a serkentő neuronok erősítik a kimenetet.";
      } else if (out > 0.4) {
        verdict = "Határeset: a serkentő és gátló súlyok részben kiegyenlítik egymást, további fáziselemzés szükséges.";
      } else if (x1 > 0.55 && x2 < 0.35) {
        verdict = "Alacsony valószínűség: mély a fényesség-esés, de hiányzik a szabályos periodicitás (a gátló ág elnyomja).";
      } else if (x2 > 0.55 && x1 < 0.35) {
        verdict = "Alacsony valószínűség: szabályos a periodicitás, de nincs számottevő fedési fényesség-esés.";
      } else {
        verdict = "Alacsony valószínűség: a súlyozott összeg nem éri el a pozitív küszöböt.";
      }
      summaryEl.textContent = `Osztályozási kimenet: ${Math.round(out * 100)}%. ${verdict}`;
    }

    depthEl.addEventListener("input", drawNetwork);
    periodEl.addEventListener("input", drawNetwork);
    drawNetwork();
    redrawHooks.push(drawNetwork);
  }

  /* ----------------------------------------------------------------------
     SLIDE 3: Live Tokenization & Next-Token Softmax Temperature
     ---------------------------------------------------------------------- */
  function initSlide3() {
    const presetEl = document.getElementById("tokPreset");
    const streamEl = document.getElementById("tokenStream");
    const tempEl = document.getElementById("tempSlider");
    const tempVal = document.getElementById("tempVal");
    const barsEl = document.getElementById("probBars");
    const promptEl = document.getElementById("nextTokenPrompt");
    if (!presetEl) return;

    const presets = [
      {
        tokens: [
          ["A", 32], [" fed", 4812], ["ési", 19204], [" kett", 31450], ["ős", 11842],
          ["csillag", 42719], [" fény", 27911], ["görb", 51803], ["éjén", 29415], [" a", 264]
        ],
        next: [
          { word: "főminimum", logit: 4.8 },
          { word: "másodlagos", logit: 3.7 },
          { word: "periódus", logit: 2.9 },
          { word: "fényesség", logit: 2.3 },
          { word: "tranzit", logit: 1.5 }
        ]
      },
      {
        tokens: [
          ["A", 32], [" TESS", 49102], [" űr", 38411], ["táv", 24109], ["cső", 18722],
          [" adat", 15980], ["aiból", 44218], [" a", 264], [" periód", 36104], ["ust", 9140]
        ],
        next: [
          { word: "PDM", logit: 4.5 },
          { word: "Lomb-Scargle", logit: 4.1 },
          { word: "GPU-n", logit: 3.2 },
          { word: "automatikusan", logit: 2.5 },
          { word: "Fourier", logit: 1.8 }
        ]
      },
      {
        tokens: [
          ["A", 32], [" távol", 29801], ["i", 72], [" galax", 14228], ["isok", 33190],
          [" szín", 28410], ["kép", 16392], ["ében", 22911], [" a", 264], [" vonalak", 41205]
        ],
        next: [
          { word: "vöröseltolódást", logit: 5.0 },
          { word: "eltolódnak", logit: 3.8 },
          { word: "kiszélesednek", logit: 2.4 },
          { word: "Doppler", logit: 2.0 },
          { word: "abszorpciót", logit: 1.4 }
        ]
      }
    ];

    const classes = ["", "t-blue", "t-green", "t-coral"];

    function render() {
      const p = presets[parseInt(presetEl.value, 10)];
      const T = parseFloat(tempEl.value);
      tempVal.textContent = fmtHu(T, 2);

      streamEl.innerHTML = p.tokens.map((tok, i) => `
        <span class="token-unit ${classes[i % classes.length]}">
          <span class="token-text">${tok[0]}</span>
          <span class="token-id">${tok[1]}</span>
        </span>
      `).join("");

      const maxLogit = Math.max(...p.next.map((c) => c.logit));
      const exps = p.next.map((c) => Math.exp((c.logit - maxLogit) / T));
      const sum = exps.reduce((a, b) => a + b, 0);
      const probs = p.next.map((c, i) => ({ word: c.word, prob: exps[i] / sum }));

      const mood = T <= 0.35
        ? "Alacsony T: determinisztikus, tudományos pontosságra ideális."
        : (T <= 0.85
          ? "Közepes T: kiegyensúlyozott, változatosabb megfogalmazás."
          : "Magas T: kreatívabb, de nő a pontatlan vagy váratlan folytatás esélye.");
      promptEl.textContent = `Következő token valószínűsége (${mood})`;

      barsEl.innerHTML = probs.map((item, idx) => {
        const pct = item.prob * 100;
        return `
          <div class="prob-row">
            <span class="prob-word">${item.word}</span>
            <div class="prob-track">
              <div class="prob-fill ${idx > 0 ? "is-secondary" : ""}" style="width: ${pct.toFixed(1)}%;"></div>
            </div>
            <span class="prob-pct">${fmtHu(pct, 1)}%</span>
          </div>
        `;
      }).join("");
    }

    presetEl.addEventListener("change", render);
    tempEl.addEventListener("input", render);
    render();
  }

  /* ----------------------------------------------------------------------
     SLIDE 4: Raw LLM vs RAG + Context Window Meter
     ---------------------------------------------------------------------- */
  function initSlide4() {
    const tabs = document.querySelectorAll("[data-rag-mode]");
    const outEl = document.getElementById("ragOutput");
    const totalEl = document.getElementById("ctxTotalVal");
    const sysBar = document.getElementById("ctxSys");
    const docBar = document.getElementById("ctxDocs");
    const userBar = document.getElementById("ctxUser");
    if (!outEl) return;

    function render(mode) {
      if (mode === "raw") {
        outEl.classList.remove("is-grounded");
        outEl.innerHTML = `
          <h3 class="coral-text">Nyers LLM válasza (külső forrás nélkül)</h3>
          <p>„A TESS adatokban Kovács és mtsai. (2024, ApJ 912, 44) 37 darab, 15 és 40 év közötti külső periódusú hármas rendszert azonosítottak.”</p>
          <p class="small-note coral-text">Figyelem: hihető hangnemű, de kitalált hivatkozás és fizikailag irreális TESS időbázis (hallucináció).</p>
        `;
        totalEl.textContent = "2 400 token (1,2%)";
        sysBar.style.width = "0.6%";
        docBar.style.width = "0%";
        userBar.style.width = "0.6%";
      } else {
        outEl.classList.add("is-grounded");
        outEl.innerHTML = `
          <h3 class="green-text">RAG + NASA ADS és arXiv forrásokkal</h3>
          <p>„A Kepler és TESS fedési kettősök O-C (fényidő-effektus) vizsgálatában jellemzően <strong>2 és 8 év közötti</strong> külső periódusú hierarchikus hármas rendszereket azonosítottak (pl. Borkovits et al. 2016, 2025).”</p>
          <p class="small-note green-text">Megalapozott válasz: a generálás a kontextusablakba beemelt, ellenőrizhető cikkekre épül.</p>
        `;
        totalEl.textContent = "46 800 token (23,4%)";
        sysBar.style.width = "0.6%";
        docBar.style.width = "21.8%";
        userBar.style.width = "1.0%";
      }
    }

    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        tabs.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        render(btn.dataset.ragMode);
      });
    });
    render("raw");
  }

  /* ----------------------------------------------------------------------
     SLIDE 5: Official Artificial Analysis Benchmark Charts (Dec 2026)
     ---------------------------------------------------------------------- */
  function initSlide5() {
    const tabs = document.querySelectorAll("[data-bench-mode]");
    const imgEl = document.getElementById("benchChartImg");
    const footEl = document.getElementById("benchFootnote");
    if (!imgEl || !tabs.length) return;

    const charts = {
      intelligence: {
        src: "assets/benchmarks/intelligence-index.png",
        alt: "Artificial Analysis Intelligence Index v5.0.2 (2026. december 11.)",
        note: "Forrás: artificialanalysis.ai (Intelligence Index v5.0.2, 2026. december 11.)"
      },
      hle: {
        src: "assets/benchmarks/hle-diamond.png",
        alt: "HLE-Diamond: Score (2026. december 11.)",
        note: "Forrás: artificialanalysis.ai/evaluations/hle-diamond (2026. december 11.)"
      },
      hallucination: {
        src: "assets/benchmarks/hallucination-rate.png",
        alt: "AA-Omniscience Hallucination Rate (2026. december 11.)",
        note: "Forrás: artificialanalysis.ai/evaluations/omniscience (Hallucination Rate, 2026. december 11.)"
      },
      knowledge: {
        src: "assets/benchmarks/knowledge.png",
        alt: "AA-Omniscience Accuracy / Knowledge (2026. december 11.)",
        note: "Forrás: artificialanalysis.ai/evaluations/omniscience (Knowledge / Accuracy, 2026. december 11.)"
      },
      physics: {
        src: "assets/benchmarks/frontier-physics.png",
        alt: "FrontierPhysics: Score (2026. december 11.)",
        note: "Forrás: artificialanalysis.ai/evaluations/frontierphysics (2026. december 11.)"
      },
      terminal: {
        src: "assets/benchmarks/terminal-bench-science.png",
        alt: "Terminal-Bench-Science 0.1: Score (2026. december 11.)",
        note: "Forrás: artificialanalysis.ai/evaluations/terminal-bench-science (2026. december 11.)"
      }
    };

    function render(mode) {
      const item = charts[mode] || charts.intelligence;
      imgEl.src = item.src;
      imgEl.alt = item.alt;
      if (footEl) footEl.textContent = item.note;
    }

    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        tabs.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        render(btn.dataset.benchMode);
      });
    });

    render("intelligence");
  }

  /* ----------------------------------------------------------------------
     SLIDE 7: Interactive Agentic Loop Simulator
     ---------------------------------------------------------------------- */
  function initSlide7() {
    const gridEl = document.getElementById("agentSteps");
    const titleEl = document.getElementById("agentConsoleTitle");
    const bodyEl = document.getElementById("agentConsoleBody");
    const stepBtn = document.getElementById("agentStepBtn");
    const playBtn = document.getElementById("agentPlayBtn");
    if (!gridEl) return;

    const steps = [
      { label: "1. Prompt és terv", sub: "Feladat bontása", title: "Cél elemzése és munkaterv", body: "Feladat: „Határozd meg a TIC 241098 fénygörbe periódusát, és ellenőrizd a NASA ADS-ben, publikálták-e már.” Az ágens öt lépésre bontja a folyamatot." },
      { label: "2. Skill betöltése", sub: "Szakmai recept", title: "tess-photometry-pdm Skill aktiválása", body: "Betölti a kutatócsoport bevált utasításait: outlier-szűrés, baricentrikus időkorrekció ellenőrzése, GPU-s PDM keresési tartomány és konvergencia-kritérium." },
      { label: "3. MCP adatlekérés", sub: "Külső eszközök", title: "NASA ADS MCP és MAST lekérdezés", body: "Szabványos MCP hívással lekéri a célpont TESS szektorait és rákeres a TIC azonosítóra a NASA ADS adatbázisban. Eredmény: 2 kapcsolódó katalógus-említés." },
      { label: "4. Kódfuttatás", sub: "Harness sandbox", title: "cuvarbase PDM futtatás izolált környezetben", body: "Lefuttatja a Python szkriptet a sandboxban: 0,47 másodperc alatt megvizsgál 50 000 próbaperiódust. Legmélyebb Θ minimum: P = 1,4281 ± 0,0003 nap." },
      { label: "5. Önellenőrzés", sub: "Validáció", title: "Alias-periódus és fázisgörbe ellenőrzése", body: "Megvizsgálja a P/2 és 2P harmonikusokat, összeveti a fő- és mellékminimum mélységét, és ellenőrzi, hogy nincs-e szisztematikus szektor-ugrás." },
      { label: "6. Reprodukálható riport", sub: "Emberi jóváhagyás", title: "Kész kimenet a kutató számára", body: "Összeállítja a fázisbahajtott ábrát, a futtatott kódot és a BibTeX hivatkozásokat. A végső fizikai elfogadás a csillagász döntése." }
    ];

    let active = 0;
    let timer = null;

    function render() {
      gridEl.innerHTML = steps.map((s, idx) => {
        const cls = idx === active ? "is-active" : (idx < active ? "is-done" : "");
        return `
          <button type="button" class="agent-node ${cls}" data-agent-idx="${idx}">
            <strong>${s.label}</strong>
            <span>${s.sub}</span>
          </button>
        `;
      }).join("");

      gridEl.querySelectorAll(".agent-node").forEach((b) => {
        b.addEventListener("click", () => {
          stopPlay();
          active = parseInt(b.dataset.agentIdx, 10);
          render();
        });
      });

      titleEl.textContent = steps[active].title;
      bodyEl.textContent = steps[active].body;
    }

    function stopPlay() {
      if (timer) {
        clearInterval(timer);
        timer = null;
        playBtn.textContent = "Futtatás";
      }
    }

    stepBtn.addEventListener("click", () => {
      stopPlay();
      active = (active + 1) % steps.length;
      render();
    });

    playBtn.addEventListener("click", () => {
      if (timer) {
        stopPlay();
        return;
      }
      if (active === steps.length - 1) active = 0;
      render();
      playBtn.textContent = "Leállítás";
      timer = setInterval(() => {
        if (active < steps.length - 1) {
          active++;
          render();
        } else {
          stopPlay();
        }
      }, 6800);
    });

    render();
  }

  /* ----------------------------------------------------------------------
     SLIDE 9: Literature Pipeline Switcher
     ---------------------------------------------------------------------- */
  function initSlide9() {
    const tabs = document.querySelectorAll("[data-lit-mode]");
    const pipeEl = document.getElementById("litPipeline");
    const noteEl = document.getElementById("litNote");
    if (!pipeEl) return;

    const modes = {
      notebook: {
        stages: [
          { h: "1. Saját PDF-gyűjtemény", p: "Kiválasztott szakcikkek, jegyzetek és adatlapok feltöltése zárt jegyzetfüzetbe.", c: "" },
          { h: "2. Forrásalapú indexelés", p: "A modell kizárólag a feltöltött dokumentumokra támaszkodik a válaszadáskor.", c: "stage-blue" },
          { h: "3. Kérdezés és szintézis", p: "Összehasonlító táblázatok, gondolattérképek és gyors összefoglalók készítése.", c: "stage-blue" },
          { h: "4. Pontos hivatkozás", p: "Minden állítás visszakattintható az eredeti cikk adott bekezdésére.", c: "stage-green" }
        ],
        note: "Ideális új témakör gyors feldolgozásához vagy 10-40 kulcscikk együttes szintéziséhez."
      },
      paperqa: {
        stages: [
          { h: "1. Tudományos kérdés", p: "Komplex kutatási kérdés megfogalmazása több paraméterrel.", c: "" },
          { h: "2. Önálló keresés", p: "A PaperQA2 több lépésben keres releváns cikkeket és szűri a találatokat.", c: "stage-blue" },
          { h: "3. Bizonyíték-kivonás", p: "Részleteket és numerikus adatokat emel ki több forrás összevetésével.", c: "stage-blue" },
          { h: "4. Ellenőrzött összefoglaló", p: "Strukturált tudományos válasz pontos irodalmi hivatkozásokkal.", c: "stage-green" }
        ],
        note: "Kifejezetten szakirodalmi szintézisre optimalizált, alacsony hallucinációs rátájú nyílt ágenskeretrendszer."
      },
      mcp: {
        stages: [
          { h: "1. Saját ágens + MCP", p: "Az ágens egyszerre kapcsolódik az arXiv MCP és NASA ADS MCP szerverekhez.", c: "" },
          { h: "2. Friss preprintek", p: "Az arXiv MCP azonnal lekéri a legújabb, még csak napokkal korábbi astro-ph cikkeket.", c: "stage-blue" },
          { h: "3. Hivatkozásháló (ADS)", p: "A NASA ADS MCP objektum-alapú keresést, BibTeX-et és idézettségi elemzést ad.", c: "stage-blue" },
          { h: "4. Kódba ágyazott kutatás", p: "A szakirodalmi lekérdezés közvetlenül beépül a saját adatelemző munkafolyamatba.", c: "stage-green" }
        ],
        note: "Az asztrofizikai szakirodalmi ágens alapköve: valós idejű adatbázis-elérés másolgatás nélkül."
      }
    };

    function render(key) {
      const m = modes[key];
      pipeEl.innerHTML = m.stages.map((s) => `
        <div class="pipeline-stage ${s.c}">
          <h3>${s.h}</h3>
          <p>${s.p}</p>
        </div>
      `).join("");
      noteEl.textContent = m.note;
    }

    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        tabs.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        render(btn.dataset.litMode);
      });
    });
    render("notebook");
  }

  /* ----------------------------------------------------------------------
     SLIDE 11: Interactive Practical Astrophysics Lab (PDM, Eclipse Bounds, Fitess)
     ---------------------------------------------------------------------- */
  function initSlide11() {
    const tabs = document.querySelectorAll("[data-ex-mode]");
    const titleEl = document.getElementById("exTitle");
    const panePdm = document.getElementById("exPanePdm");
    const paneEcl = document.getElementById("exPaneEclipse");
    const paneFit = document.getElementById("exPaneFitess");
    const pdmCanvas = document.getElementById("pdmCanvas");
    const eclCanvas = document.getElementById("eclipseBoundCanvas");
    if (!pdmCanvas) return;

    // Synthetic detached eclipsing binary dataset (2 TESS sectors = 54 days)
    const TRUE_P = 1.428;
    const lcTimes = [];
    const lcFlux = [];
    function ebModel(phase) {
      const p = ((phase % 1) + 1) % 1;
      const d1 = Math.min(p, 1 - p);
      const d2 = Math.abs(p - 0.5);
      let drop = 0;
      if (d1 < 0.075) drop += 0.18 * Math.pow(Math.cos((d1 / 0.075) * Math.PI * 0.5), 1.6);
      if (d2 < 0.068) drop += 0.095 * Math.pow(Math.cos((d2 / 0.068) * Math.PI * 0.5), 1.6);
      return 1.0 - drop;
    }

    const N_PTS = 450;
    for (let i = 0; i < N_PTS; i++) {
      const t = (i / N_PTS) * 54.0 + seededNoise(i + 1) * 0.015;
      const f = ebModel(t / TRUE_P) + seededNoise(i * 3 + 7) * 0.005;
      lcTimes.push(t);
      lcFlux.push(f);
    }

    let lcMean = 0;
    for (let i = 0; i < lcFlux.length; i++) lcMean += lcFlux[i];
    lcMean /= lcFlux.length;
    let lcTotalVar = 0;
    for (let i = 0; i < lcFlux.length; i++) lcTotalVar += (lcFlux[i] - lcMean) ** 2;
    lcTotalVar /= lcFlux.length - 1;

    // Stellingwerf (1978) multi-cover PDM: nc phase-shifted covers of nb bins
    function computeTheta(P) {
      const nb = 16;
      const nc = 5;
      let s2Num = 0;
      let s2Den = 0;
      for (let c = 0; c < nc; c++) {
        const shift = c / (nb * nc);
        const sums = new Array(nb).fill(0);
        const sqs = new Array(nb).fill(0);
        const cnts = new Array(nb).fill(0);
        for (let i = 0; i < lcFlux.length; i++) {
          const ph = (((lcTimes[i] / P) + shift) % 1 + 1) % 1;
          const b = Math.min(nb - 1, Math.floor(ph * nb));
          sums[b] += lcFlux[i];
          sqs[b] += lcFlux[i] * lcFlux[i];
          cnts[b]++;
        }
        for (let b = 0; b < nb; b++) {
          if (cnts[b] > 1) {
            const bm = sums[b] / cnts[b];
            const bv = Math.max(0, sqs[b] - cnts[b] * bm * bm);
            s2Num += bv;
            s2Den += cnts[b] - 1;
          }
        }
      }
      return Math.min(1.06, (s2Num / Math.max(1, s2Den)) / lcTotalVar);
    }

    // Fine periodogram grid passing directly through TRUE_P = 1.428
    const pdmGrid = [];
    for (let k = 0; k <= 300; k++) {
      const p = 1.35 + k * 0.0005;
      pdmGrid.push({ p, theta: computeTheta(p) });
    }

    const pdmSlider = document.getElementById("pdmPeriodSlider");
    const pdmPeriodVal = document.getElementById("pdmPeriodVal");
    const pdmThetaVal = document.getElementById("pdmThetaVal");
    const pdmSnapBtn = document.getElementById("pdmSnapBtn");

    function drawPdm() {
      const pal = themePalette();
      const { ctx, w, h } = setupHiDPI(pdmCanvas, 660, 310);
      const P = parseFloat(pdmSlider.value);
      const theta = computeTheta(P);
      pdmPeriodVal.textContent = `${fmtHu(P, 3)} nap`;
      const isHit = Math.abs(P - TRUE_P) < 0.0015;
      pdmThetaVal.textContent = `PDM Θ statisztika: ${fmtHu(theta, 2)} ${isHit ? "(valódi periódus, Θ minimuma!)" : "(szétszórt fázis)"}`;

      ctx.clearRect(0, 0, w, h);

      // Top panel: Folded light curve
      const padL = 52, padR = 20, topY = 24, topH = 140;
      const plotW = w - padL - padR;

      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = topY + (topH * i) / 4;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
      }

      ctx.fillStyle = pal.muted;
      ctx.font = "600 12px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`Fázisbahajtott fénygörbe (P = ${fmtHu(P, 3)} nap)`, padL, 16);

      ctx.textAlign = "right";
      ctx.font = "400 11px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("1,02", padL - 7, topY + 6);
      ctx.fillText("0,90", padL - 7, topY + topH * 0.55);
      ctx.fillText("0,78", padL - 7, topY + topH);

      for (let i = 0; i < lcTimes.length; i++) {
        const ph = (((lcTimes[i] / P) + 0.25) % 1 + 1) % 1;
        const x = padL + ph * plotW;
        const y = topY + ((1.03 - lcFlux[i]) / 0.25) * topH;
        ctx.fillStyle = isHit ? pal.accent : pal.blue;
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.arc(x, y, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Bottom panel: PDM Periodogram
      const botY = 196, botH = 88;
      ctx.fillStyle = pal.muted;
      ctx.font = "600 12px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("PDM periódogram (Θ minimuma jelzi a valódi periódust)", padL, botY - 8);

      ctx.strokeStyle = pal.axis;
      ctx.beginPath();
      ctx.moveTo(padL, botY);
      ctx.lineTo(padL, botY + botH);
      ctx.lineTo(w - padR, botY + botH);
      ctx.stroke();

      ctx.beginPath();
      pdmGrid.forEach((pt, idx) => {
        const x = padL + ((pt.p - 1.35) / 0.15) * plotW;
        const y = botY + ((1.08 - pt.theta) / 1.08) * botH;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Current cursor line
      const curX = padL + ((P - 1.35) / 0.15) * plotW;
      const curY = botY + ((1.08 - theta) / 1.08) * botH;
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(curX, botY);
      ctx.lineTo(curX, botY + botH);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(curX, curY, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.muted;
      ctx.font = "400 11px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("1,35 d", padL, botY + botH + 16);
      ctx.fillText("1,428 d", padL + ((TRUE_P - 1.35) / 0.15) * plotW, botY + botH + 16);
      ctx.fillText("1,50 d", w - padR, botY + botH + 16);
    }

    pdmSlider.addEventListener("input", drawPdm);
    pdmSnapBtn.addEventListener("click", () => {
      pdmSlider.value = TRUE_P.toFixed(3);
      drawPdm();
    });

    // Mode 2: Automated Eclipse Boundary Detection (Box-Muller Gaussian noise + contiguous run detector)
    const noiseEl = document.getElementById("eclNoise");
    const threshEl = document.getElementById("eclThresh");
    const noiseVal = document.getElementById("eclNoiseVal");
    const threshVal = document.getElementById("eclThreshVal");
    const primOut = document.getElementById("eclPrimOut");
    const secOut = document.getElementById("eclSecOut");

    function seededUniform(seed) {
      const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
      return x - Math.floor(x);
    }

    function seededGaussian(i) {
      const u1 = Math.max(1e-6, seededUniform(i * 17 + 3));
      const u2 = seededUniform(i * 31 + 11);
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }

    function fmtSigned(v) {
      return `${v >= 0 ? "+" : ""}${fmtHu(v, 3)}`;
    }

    function drawEclipseBounds() {
      const pal = themePalette();
      const { ctx, w, h } = setupHiDPI(eclCanvas, 660, 310);
      const sigma = parseFloat(noiseEl.value);
      const k = parseFloat(threshEl.value);
      noiseVal.textContent = fmtHu(sigma, 3);
      threshVal.textContent = `${fmtHu(k, 1)} σ`;

      const pts = [];
      for (let i = 0; i <= 260; i++) {
        const ph = -0.25 + (i / 260) * 1.0; // -0.25 to +0.75
        const clean = ebModel(ph);
        const flux = clean + seededGaussian(i) * sigma;
        pts.push({ ph, flux });
      }

      const thresholdFlux = 1.0 - k * sigma;

      // Contiguous below-threshold eclipse interval around expected minimum center
      function detectContiguousEclipse(center) {
        let bestIdx = -1;
        let minFlux = Infinity;
        for (let i = 0; i < pts.length; i++) {
          if (Math.abs(pts[i].ph - center) < 0.08 && pts[i].flux < minFlux) {
            minFlux = pts[i].flux;
            bestIdx = i;
          }
        }
        if (bestIdx === -1 || minFlux >= thresholdFlux) return [null, null];

        // Walk outward while contiguous (allowing at most 1 noisy single-point dip recovery)
        let left = bestIdx;
        while (left > 0) {
          if (pts[left - 1].flux < thresholdFlux) left--;
          else if (left > 1 && pts[left - 2].flux < thresholdFlux && Math.abs(pts[left - 2].ph - center) < 0.11) left -= 2;
          else break;
        }
        let right = bestIdx;
        while (right < pts.length - 1) {
          if (pts[right + 1].flux < thresholdFlux) right++;
          else if (right < pts.length - 2 && pts[right + 2].flux < thresholdFlux && Math.abs(pts[right + 2].ph - center) < 0.11) right += 2;
          else break;
        }
        if (right - left < 3) return [null, null];
        return [pts[left].ph, pts[right].ph];
      }

      const [t1, t2] = detectContiguousEclipse(0.0);
      const [t3, t4] = detectContiguousEclipse(0.5);

      primOut.textContent = t1 !== null ? `${fmtSigned(t1)} .. ${fmtSigned(t2)}` : "Nem detektálható";
      secOut.textContent = t3 !== null ? `${fmtHu(t3, 3)} .. ${fmtHu(t4, 3)}` : "Nem detektálható";

      ctx.clearRect(0, 0, w, h);
      const padL = 54, padR = 22, padT = 30, padB = 38;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;

      const xMap = (ph) => padL + ((ph + 0.25) / 1.0) * plotW;
      const yMap = (f) => padT + ((1.06 - f) / 0.30) * plotH;

      // Shaded eclipse intervals
      if (t1 !== null && t2 !== null) {
        ctx.fillStyle = "rgba(232,168,56,0.16)";
        ctx.fillRect(xMap(t1), padT, xMap(t2) - xMap(t1), plotH);
      }
      if (t3 !== null && t4 !== null) {
        ctx.fillStyle = "rgba(78,168,222,0.16)";
        ctx.fillRect(xMap(t3), padT, xMap(t4) - xMap(t3), plotH);
      }

      // Axes & threshold line
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(w - padR, padT + plotH);
      ctx.stroke();

      const thY = Math.min(padT + plotH - 18, Math.max(padT + 8, yMap(thresholdFlux)));
      ctx.strokeStyle = pal.coral;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, thY);
      ctx.lineTo(w - padR, thY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = pal.coral;
      ctx.font = "600 12px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`Küszöb (1 - ${fmtHu(k, 1)}σ = ${fmtHu(thresholdFlux, 3)})`, w - padR - 4, thY + 15);

      // Boundary markers
      const drawMark = (ph, label, color) => {
        if (ph === null) return;
        const x = xMap(ph);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + plotH);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.font = "700 12px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label, x, padT - 8);
      };
      drawMark(t1, "t₁", pal.accent);
      drawMark(t2, "t₂", pal.accent);
      drawMark(t3, "t₃", pal.blue);
      drawMark(t4, "t₄", pal.blue);

      // Data points (in-eclipse gold/blue, false baseline dips coral, baseline neutral)
      for (const pt of pts) {
        const inPrim = t1 !== null && pt.ph >= t1 && pt.ph <= t2;
        const inSec = t3 !== null && pt.ph >= t3 && pt.ph <= t4;
        if (inPrim) {
          ctx.fillStyle = pal.accent;
          ctx.globalAlpha = 0.95;
        } else if (inSec) {
          ctx.fillStyle = pal.blue;
          ctx.globalAlpha = 0.95;
        } else if (pt.flux < thresholdFlux) {
          ctx.fillStyle = pal.coral;
          ctx.globalAlpha = 0.95;
        } else {
          ctx.fillStyle = pal.text;
          ctx.globalAlpha = 0.58;
        }
        const py = Math.min(padT + plotH, Math.max(padT, yMap(pt.flux)));
        ctx.beginPath();
        ctx.arc(xMap(pt.ph), py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = pal.muted;
      ctx.font = "400 12px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Fázis (0,0 = főminimum, 0,5 = mellékminimum)", padL + plotW / 2, h - 10);
      ctx.textAlign = "right";
      ctx.fillText("1,00", padL - 8, yMap(1.0) + 4);
      ctx.fillText("0,85", padL - 8, yMap(0.85) + 4);
    }

    noiseEl.addEventListener("input", drawEclipseBounds);
    threshEl.addEventListener("input", drawEclipseBounds);

    const titles = {
      pdm: "PDM perióduskeresés átírása CPU-ról GPU-ra",
      eclipse: "Fedési minimumhatárok automatikus meghatározása",
      fitess: "Fitess szkriptek újraélesztése (TESS FFI fotometria)"
    };

    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        tabs.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        const mode = btn.dataset.exMode;
        titleEl.textContent = titles[mode];
        panePdm.hidden = mode !== "pdm";
        paneEcl.hidden = mode !== "eclipse";
        paneFit.hidden = mode !== "fitess";
        if (mode === "pdm") drawPdm();
        if (mode === "eclipse") drawEclipseBounds();
      });
    });

    drawPdm();
    redrawHooks.push(() => {
      if (!panePdm.hidden) drawPdm();
      if (!paneEcl.hidden) drawEclipseBounds();
    });
  }

  /* ----------------------------------------------------------------------
     SLIDE 11: Review Prompt Switcher
     ---------------------------------------------------------------------- */
  function initSlide14() {
    const tabs = document.querySelectorAll("[data-rev-mode]");
    const titleEl = document.getElementById("revTitle");
    const bodyEl = document.getElementById("revBody");
    if (!titleEl) return;

    const prompts = {
      paper: {
        title: "Szakcikk előbírálat (szigorú lektori szerepkör)",
        body: "„Vedd fel egy szigorú A&A / MNRAS bíráló szerepét. Olvasd végig a csatolt kézirat-részletet, és pontokba szedve azonosítsd: (1) a nem kellően alátámasztott fizikai állításokat, (2) a hiányzó hibabecsléseket és módszertani peremfeltételeket, (3) a szöveg és az ábrák közötti esetleges ellentmondásokat, valamint (4) a 3 legnehezebb várható bírálói kérdést.”"
      },
      grant: {
        title: "Pályázati anyag SWOT és kockázatelemzés",
        body: "„Értékeld a pályázati tervet bírálói szemszögből! Készíts tömör SWOT táblázatot (erősségek, gyengeségek, lehetőségek, veszélyek), emeld ki a túl optimista ütemtervi pontokat, és javasolj mérhető, ellenőrizhető mérföldköveket minden munkacsomaghoz.”"
      }
    };

    function render(mode) {
      titleEl.textContent = prompts[mode].title;
      bodyEl.textContent = prompts[mode].body;
    }

    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        tabs.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        render(btn.dataset.revMode);
      });
    });
    render("paper");
  }

  /* ----------------------------------------------------------------------
     SLIDE 15: 4 Live Educational Astronomy Simulations (Binary, Planck, Rayleigh, O-C)
     ---------------------------------------------------------------------- */
  function initSlide15() {
    const tabs = document.querySelectorAll("[data-edu-mode]");
    const titleEl = document.getElementById("eduTitle");
    const paneBin = document.getElementById("eduPaneBinary");
    const panePlanck = document.getElementById("eduPanePlanck");
    const paneAiry = document.getElementById("eduPaneAiry");
    const paneOc = document.getElementById("eduPaneOc");

    const binCanvas = document.getElementById("binaryCanvas");
    const planckCanvas = document.getElementById("planckCanvas");
    const airyCanvas = document.getElementById("airyCanvas");
    const ocCanvas = document.getElementById("ocCanvas");
    if (!binCanvas) return;

    /* --- EDU 1: Eclipsing Binary & Light Curve Lab --- */
    const binInc = document.getElementById("binInc");
    const binRatio = document.getElementById("binRatio");
    const binTemp = document.getElementById("binTemp");
    const binIncVal = document.getElementById("binIncVal");
    const binRatioVal = document.getElementById("binRatioVal");
    const binTempVal = document.getElementById("binTempVal");
    const binTypeVal = document.getElementById("binTypeVal");
    const binPlayBtn = document.getElementById("binTogglePlay");

    let binPhase = 0.0;
    let binRunning = !reducedMotion;

    function circleOverlap(r1, r2, d) {
      if (d >= r1 + r2) return 0;
      if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
      const a1 = Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1));
      const a2 = Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
      const tri = 0.5 * Math.sqrt(Math.max(0, (-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2)));
      return r1 * r1 * a1 + r2 * r2 * a2 - tri;
    }

    function binaryFlux(phase, incDeg, kR, tRatio) {
      const r1 = 1.0;
      const r2 = kR;
      const a = 3.2; // orbital separation in R1 units
      const inc = (incDeg * Math.PI) / 180;
      const ang = phase * 2 * Math.PI;
      const x = a * Math.sin(ang);
      const y = a * Math.cos(ang) * Math.cos(inc);
      const z = a * Math.cos(ang) * Math.sin(inc); // >0 => star 2 in front of star 1
      const d = Math.hypot(x, y);
      const overlap = circleOverlap(r1, r2, d);

      const s1 = 1.0;
      const s2 = Math.pow(tRatio, 4);
      const total = Math.PI * r1 * r1 * s1 + Math.PI * r2 * r2 * s2;
      const blocked = z >= 0 ? overlap * s1 : overlap * s2;
      return (total - blocked) / total;
    }

    function drawBinary() {
      const pal = themePalette();
      const { ctx, w, h } = setupHiDPI(binCanvas, 680, 315);
      const incDeg = parseFloat(binInc.value);
      const kR = parseFloat(binRatio.value);
      const tRatio = parseFloat(binTemp.value);

      binIncVal.textContent = `${fmtHu(incDeg, 1)}°`;
      binRatioVal.textContent = fmtHu(kR, 2);
      binTempVal.textContent = fmtHu(tRatio, 2);

      // Classify eclipse geometry
      const minSep = 3.2 * Math.cos((incDeg * Math.PI) / 180);
      if (minSep >= 1 + kR) binTypeVal.textContent = "Nincs fedés (a csillagok elkerülik egymást)";
      else if (minSep <= Math.abs(1 - kR)) binTypeVal.textContent = "Teljes / gyűrűs fedés (lapos aljú minimum)";
      else binTypeVal.textContent = "Részleges fedés (V-alakú minimum)";

      ctx.clearRect(0, 0, w, h);

      // Left stage: Orbiting binary projection
      const cx = 152, cy = 160, scale = 34;
      const inc = (incDeg * Math.PI) / 180;
      const ang = binPhase * 2 * Math.PI;
      const a = 3.2;
      const x2 = a * Math.sin(ang);
      const y2 = a * Math.cos(ang) * Math.cos(inc);
      const z2 = a * Math.cos(ang) * Math.sin(inc);

      ctx.fillStyle = pal.muted;
      ctx.font = "600 12px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Látszó égi pálya (Földről nézve)", cx, 24);

      // Orbit ellipse
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, a * scale, Math.max(2, a * scale * Math.cos(inc)), 0, 0, Math.PI * 2);
      ctx.stroke();

      const drawStar1 = () => {
        const g1 = ctx.createRadialGradient(cx, cy, 4, cx, cy, scale * 1.15);
        g1.addColorStop(0, "#ffffff");
        g1.addColorStop(0.55, "#7ec4f8");
        g1.addColorStop(1, "rgba(78,168,222,0)");
        ctx.fillStyle = g1;
        ctx.beginPath();
        ctx.arc(cx, cy, scale * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#b8e1ff";
        ctx.beginPath();
        ctx.arc(cx, cy, scale, 0, Math.PI * 2);
        ctx.fill();
      };

      const drawStar2 = () => {
        const sx = cx + x2 * scale;
        const sy = cy + y2 * scale;
        const r2px = kR * scale;
        const col = tRatio < 0.65 ? "#e06d53" : (tRatio < 0.85 ? "#e8a838" : "#ffe6a8");
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(sx, sy, r2px, 0, Math.PI * 2);
        ctx.fill();
      };

      if (z2 >= 0) {
        drawStar1();
        drawStar2();
      } else {
        drawStar2();
        drawStar1();
      }

      // Right stage: Light curve
      const padL = 328, padR = 22, padT = 36, padB = 38;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;

      ctx.fillStyle = pal.muted;
      ctx.font = "600 12px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Szintetikus fénygörbe (relatív fluxus)", padL, 24);

      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(w - padR, padT + plotH);
      ctx.stroke();

      const yMap = (f) => padT + ((1.04 - f) / 0.62) * plotH;

      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const ph = -0.25 + (i / 200) * 1.25;
        const f = binaryFlux(ph, incDeg, kR, tRatio);
        const px = padL + ((ph + 0.25) / 1.25) * plotW;
        const py = Math.min(padT + plotH, Math.max(padT, yMap(f)));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Current phase dot
      const dispPh = binPhase > 0.75 ? binPhase - 1.0 : binPhase;
      const curF = binaryFlux(binPhase, incDeg, kR, tRatio);
      const curX = padL + ((dispPh + 0.25) / 1.25) * plotW;
      const curY = Math.min(padT + plotH, Math.max(padT, yMap(curF)));
      ctx.fillStyle = pal.text;
      ctx.beginPath();
      ctx.arc(curX, curY, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.muted;
      ctx.font = "400 11px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("1,00", padL - 7, yMap(1.0) + 4);
      ctx.fillText("0,70", padL - 7, yMap(0.7) + 4);
      ctx.fillText("0,45", padL - 7, yMap(0.45) + 4);

      ctx.textAlign = "center";
      ctx.fillText("0,0 (főmin.)", padL + (0.25 / 1.25) * plotW, h - 14);
      ctx.fillText("0,5 (mellékmin.)", padL + (0.75 / 1.25) * plotW, h - 14);
    }

    binPlayBtn.textContent = binRunning ? "Szünet" : "Indítás";
    binPlayBtn.addEventListener("click", () => {
      binRunning = !binRunning;
      binPlayBtn.textContent = binRunning ? "Szünet" : "Indítás";
    });
    [binInc, binRatio, binTemp].forEach((el) => el.addEventListener("input", drawBinary));

    /* --- EDU 3: Planck Blackbody & Star Color (Exact CIE 1931 + Wien + Stefan-Boltzmann) --- */
    const planckTemp = document.getElementById("planckTemp");
    const planckPreset = document.getElementById("planckPreset");
    const planckTempVal = document.getElementById("planckTempVal");
    const planckPeakVal = document.getElementById("planckPeakVal");
    const planckClassVal = document.getElementById("planckClassVal");
    const planckFluxVal = document.getElementById("planckFluxVal");

    // Analytical CIE 1931 2-deg color matching functions (Wyman, Sloan & Shirley 2013)
    function cieX(l) {
      const t1 = (l - 442.0) * (l < 442.0 ? 0.0624 : 0.0374);
      const t2 = (l - 599.8) * (l < 599.8 ? 0.0264 : 0.0323);
      const t3 = (l - 501.1) * (l < 501.1 ? 0.0490 : 0.0382);
      return 0.362 * Math.exp(-0.5 * t1 * t1) + 1.056 * Math.exp(-0.5 * t2 * t2) - 0.065 * Math.exp(-0.5 * t3 * t3);
    }

    function cieY(l) {
      const t1 = (l - 568.8) * (l < 568.8 ? 0.0213 : 0.0247);
      const t2 = (l - 530.9) * (l < 530.9 ? 0.0613 : 0.0322);
      return 0.821 * Math.exp(-0.5 * t1 * t1) + 0.286 * Math.exp(-0.5 * t2 * t2);
    }

    function cieZ(l) {
      const t1 = (l - 437.0) * (l < 437.0 ? 0.0845 : 0.0278);
      const t2 = (l - 459.0) * (l < 459.0 ? 0.0385 : 0.0725);
      return 1.217 * Math.exp(-0.5 * t1 * t1) + 0.681 * Math.exp(-0.5 * t2 * t2);
    }

    function planckIntensity(lamNm, T) {
      const lam = lamNm * 1e-9;
      const h = 6.62607015e-34;
      const c = 2.99792458e8;
      const k = 1.380649e-23;
      const x = (h * c) / (lam * k * T);
      if (x > 700) return 0;
      return (2 * h * c * c) / (Math.pow(lam, 5) * Math.expm1(x));
    }

    // Exact blackbody sRGB (D65 white point) by integrating Planck B(lambda, T) with CIE 1931
    function tempToRGB(T) {
      let X = 0, Y = 0, Z = 0;
      for (let l = 380; l <= 780; l += 5) {
        const B = planckIntensity(l, T);
        X += B * cieX(l);
        Y += B * cieY(l);
        Z += B * cieZ(l);
      }
      let r = 3.2406 * X - 1.5372 * Y - 0.4986 * Z;
      let g = -0.9689 * X + 1.8758 * Y + 0.0415 * Z;
      let b = 0.0557 * X - 0.2040 * Y + 1.0570 * Z;
      r = Math.max(0, r);
      g = Math.max(0, g);
      b = Math.max(0, b);
      const m = Math.max(r, g, b, 1e-30);
      r /= m;
      g /= m;
      b /= m;
      const gamma = (u) => (u <= 0.0031308 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055);
      return `rgb(${Math.round(gamma(r) * 255)}, ${Math.round(gamma(g) * 255)}, ${Math.round(gamma(b) * 255)})`;
    }

    // Standard Morgan-Keenan effective temperature boundaries
    function spectralClass(T) {
      if (T >= 30000) return "O típus (kék)";
      if (T >= 10000) return "B típus (kékesfehér)";
      if (T >= 7500) return "A típus (fehér)";
      if (T >= 6000) return "F típus (fehér / enyhén sárgás)";
      if (T >= 5200) return "G típus (naptípusú, közel fehér)";
      if (T >= 3700) return "K típus (narancssárga)";
      return "M típus (vöröses-narancs)";
    }

    function formatFluxRatio(ratio) {
      if (ratio >= 100) return `${Math.round(ratio).toLocaleString("hu-HU")}× F☉`;
      if (ratio >= 10) return `${fmtHu(ratio, 1)}× F☉`;
      return `${fmtHu(ratio, 2)}× F☉`;
    }

    function drawPlanck() {
      const pal = themePalette();
      const { ctx, w, h } = setupHiDPI(planckCanvas, 680, 315);
      const T = parseInt(planckTemp.value, 10);
      const peakExact = 2897771.955 / T;
      const peakNm = Math.round(peakExact);
      const starCol = tempToRGB(T);
      const fluxRatio = Math.pow(T / 5772, 4);

      planckTempVal.textContent = `${T.toLocaleString("hu-HU")} K`;
      planckPeakVal.textContent = `${peakNm} nm`;
      planckClassVal.textContent = spectralClass(T);
      if (planckFluxVal) planckFluxVal.textContent = formatFluxRatio(fluxRatio);

      ctx.clearRect(0, 0, w, h);

      const padL = 52, padR = 24, padT = 44, padB = 42;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const minLam = 50, maxLam = 2000;
      const xMap = (l) => padL + ((l - minLam) / (maxLam - minLam)) * plotW;

      // Exact visible light rainbow band (380-750 nm) mapped to physical wavelengths
      const visStart = xMap(380);
      const visEnd = xMap(750);
      const visGrad = ctx.createLinearGradient(visStart, 0, visEnd, 0);
      visGrad.addColorStop(0.0, "rgba(118, 56, 235, 0.28)");   // 380 nm violet
      visGrad.addColorStop(0.16, "rgba(56, 98, 255, 0.28)");   // 440 nm blue
      visGrad.addColorStop(0.30, "rgba(0, 185, 245, 0.28)");   // 490 nm cyan
      visGrad.addColorStop(0.43, "rgba(40, 210, 95, 0.28)");   // 540 nm green
      visGrad.addColorStop(0.54, "rgba(245, 225, 35, 0.28)");  // 580 nm yellow
      visGrad.addColorStop(0.65, "rgba(255, 130, 20, 0.28)");  // 620 nm orange
      visGrad.addColorStop(1.0, "rgba(220, 35, 35, 0.28)");    // 750 nm red
      ctx.fillStyle = visGrad;
      ctx.fillRect(visStart, padT, visEnd - visStart, plotH);

      // Compute exact normalized Planck curve using true peak B(lambda_max, T)
      const peakVal = planckIntensity(peakExact, T);
      const samples = [];
      for (let l = minLam; l <= maxLam; l += 5) {
        samples.push([l, planckIntensity(l, T) / peakVal]);
      }

      // Axes
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(w - padR, padT + plotH);
      ctx.stroke();

      // Curve stroke (high contrast in both dark and light modes)
      ctx.beginPath();
      samples.forEach(([l, norm], idx) => {
        const x = xMap(l);
        const y = padT + plotH - Math.min(1, norm) * (plotH - 18);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = pal.light ? pal.text : starCol;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Wien peak vertical marker
      if (peakExact >= minLam && peakExact <= maxLam) {
        const px = xMap(peakExact);
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(px, padT);
        ctx.lineTo(px, padT + plotH);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = pal.accent;
        ctx.font = "700 12px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = px > w - 160 ? "right" : "left";
        ctx.fillText(`λₘₐₓ = ${peakNm} nm`, px + (px > w - 160 ? -8 : 8), padT - 8);
      }

      // Perceived Star Disc preview inside a dark space vignette (always accurate in light & dark mode)
      const sx = w - 88, sy = padT + 66;
      ctx.fillStyle = "#070d19";
      ctx.beginPath();
      ctx.arc(sx, sy, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      const sGlow = ctx.createRadialGradient(sx, sy, 6, sx, sy, 42);
      sGlow.addColorStop(0, starCol);
      sGlow.addColorStop(1, "rgba(7,13,25,0)");
      ctx.fillStyle = sGlow;
      ctx.beginPath();
      ctx.arc(sx, sy, 42, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = starCol;
      ctx.beginPath();
      ctx.arc(sx, sy, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.muted;
      ctx.font = "600 11px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Látszó csillagszín (CIE)", sx, sy + 60);

      // Axis labels
      ctx.fillStyle = pal.muted;
      ctx.font = "400 11px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("UV (200 nm)", xMap(200), h - 16);
      ctx.fillText("Látható (380-750 nm)", xMap(565), h - 16);
      ctx.fillText("1200 nm (IR)", xMap(1200), h - 16);
      ctx.fillText("1800 nm (IR)", xMap(1800), h - 16);
      ctx.textAlign = "right";
      ctx.fillText("1,0", padL - 7, padT + 22);
      ctx.fillText("0,0", padL - 7, padT + plotH);

      ctx.textAlign = "left";
      ctx.font = "600 12px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("Relatív Planck-spektrum B(λ, T) / Bₘₐₓ", padL, 18);
    }

    planckTemp.addEventListener("input", drawPlanck);
    planckPreset.addEventListener("change", () => {
      planckTemp.value = planckPreset.value;
      drawPlanck();
    });

    /* --- EDU 3: Telescope Diffraction Resolution (Rayleigh Criterion & Airy Disc) --- */
    const airyDiam = document.getElementById("airyDiam");
    const airyLam = document.getElementById("airyLam");
    const airySep = document.getElementById("airySep");
    const airyDiamVal = document.getElementById("airyDiamVal");
    const airyLamVal = document.getElementById("airyLamVal");
    const airySepVal = document.getElementById("airySepVal");
    const airyLimitVal = document.getElementById("airyLimitVal");
    const airyStatusVal = document.getElementById("airyStatusVal");

    // Accurate Bessel function J1(x) (power series for small x, asymptotic expansion for large x)
    function besselJ1(x) {
      const ax = Math.abs(x);
      if (ax < 1e-8) return 0.5 * x;
      if (ax < 8.0) {
        let term = 0.5 * x;
        let sum = term;
        const x2 = 0.25 * x * x;
        for (let k = 1; k <= 18; k++) {
          term = (-term * x2) / (k * (k + 1));
          sum += term;
          if (Math.abs(term) < 1e-12) break;
        }
        return sum;
      }
      const z = 8.0 / ax;
      const z2 = z * z;
      const xx = ax - 2.356194490192345;
      const p = 1 + z2 * (0.183105e-2 + z2 * (-0.3516396496e-4 + z2 * (0.2457520174e-5 - 0.240337019e-6 * z2)));
      const q = 0.04687499995 + z2 * (-0.2002690873e-3 + z2 * (0.8449199096e-5 + z2 * (-0.88228987e-6 + 0.105787412e-6 * z2)));
      const ans = Math.sqrt(0.6366197723675814 / ax) * (Math.cos(xx) * p - z * Math.sin(xx) * q);
      return x < 0 ? -ans : ans;
    }

    function airyI(thetaArcsec, diamM, lamNm) {
      const lamM = lamNm * 1e-9;
      const thetaRad = (thetaArcsec / 206264.806247);
      const x = (Math.PI * diamM / lamM) * thetaRad;
      if (Math.abs(x) < 1e-6) return 1.0;
      const v = (2 * besselJ1(x)) / x;
      return v * v;
    }

    function wavelengthTint(lamNm) {
      if (lamNm < 445) return [150, 145, 255];
      if (lamNm < 495) return [120, 195, 255];
      if (lamNm < 565) return [165, 245, 195];
      if (lamNm < 610) return [255, 230, 140];
      if (lamNm < 700) return [255, 155, 115];
      return [245, 165, 95]; // Near-IR false-color amber
    }

    function drawAiry() {
      if (!airyCanvas || !airyDiam) return;
      const pal = themePalette();
      const { ctx, w, h } = setupHiDPI(airyCanvas, 680, 315);
      const Dcm = parseFloat(airyDiam.value);
      const Dm = Dcm / 100.0;
      const lamNm = parseFloat(airyLam.value);
      const sep = parseFloat(airySep.value); // arcsec

      // Exact Rayleigh criterion: 1.21967 * (lambda / D) * 206264.806"
      const rayleigh = 1.21966989 * ((lamNm * 1e-9) / Dm) * 206264.806247;
      const ratio = sep / rayleigh;

      airyDiamVal.textContent = `${Math.round(Dcm)} cm`;
      airyLamVal.textContent = `${Math.round(lamNm)} nm`;
      airySepVal.textContent = `${fmtHu(sep, 2)}"`;
      airyLimitVal.textContent = `${fmtHu(rayleigh, 2)}"`;

      if (ratio >= 1.08) {
        airyStatusVal.textContent = `Felbontható (${fmtHu(ratio, 2)}× θᵣ)`;
        airyStatusVal.style.color = pal.green;
      } else if (ratio >= 0.92) {
        airyStatusVal.textContent = `Rayleigh-határon (${fmtHu(ratio, 2)}× θᵣ)`;
        airyStatusVal.style.color = pal.accent;
      } else {
        airyStatusVal.textContent = `Összemosódik (${fmtHu(ratio, 2)}× θᵣ)`;
        airyStatusVal.style.color = pal.coral;
      }

      ctx.clearRect(0, 0, w, h);

      // Left panel: 2D simulated telescope focal plane (always dark optical field)
      const boxX = 18, boxY = 30, boxS = 248;
      const fovArcsec = 3.2; // +/- 1.6 arcsec across box
      const [cr, cg, cb] = wavelengthTint(lamNm);

      ctx.fillStyle = pal.muted;
      ctx.font = "600 12px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("2D diffrakciós kép (Airy-korongok)", boxX, 20);

      // Render crisp offscreen 2D Airy field (124x124 scaled cleanly)
      const res = 124;
      const off = document.createElement("canvas");
      off.width = res;
      off.height = res;
      const octx = off.getContext("2d");
      const img = octx.createImageData(res, res);
      const data = img.data;
      const half = sep / 2;

      for (let py = 0; py < res; py++) {
        const yArc = ((py / (res - 1)) - 0.5) * fovArcsec;
        for (let px = 0; px < res; px++) {
          const xArc = ((px / (res - 1)) - 0.5) * fovArcsec;
          const r1 = Math.hypot(xArc + half, yArc);
          const r2 = Math.hypot(xArc - half, yArc);
          const I = airyI(r1, Dm, lamNm) + airyI(r2, Dm, lamNm);
          // Mild gamma compression so 1st Airy ring (~1.75% peak) is gently visible like on CCD/eye
          const vis = Math.min(1, Math.pow(Math.min(1.6, I) / 1.15, 0.45));
          const idx = (py * res + px) * 4;
          data[idx] = Math.round(7 + vis * (cr - 7));
          data[idx + 1] = Math.round(13 + vis * (cg - 13));
          data[idx + 2] = Math.round(25 + vis * (cb - 25));
          data[idx + 3] = 255;
        }
      }
      octx.putImageData(img, 0, 0);

      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, boxX, boxY, boxS, boxS);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(boxX, boxY, boxS, boxS);

      // 1.0" angular scale bar inside dark field
      const barPx = (1.0 / fovArcsec) * boxS;
      ctx.strokeStyle = "rgba(244,246,250,0.85)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(boxX + 12, boxY + boxS - 14);
      ctx.lineTo(boxX + 12 + barPx, boxY + boxS - 14);
      ctx.stroke();
      ctx.fillStyle = "rgba(244,246,250,0.9)";
      ctx.font = "600 11px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText('1,0"', boxX + 12, boxY + boxS - 20);

      // Right panel: 1D intensity cross-section I(theta)
      const padL = 312, padR = 22, padT = 36, padB = 40;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const halfSpan = fovArcsec / 2;

      ctx.fillStyle = pal.muted;
      ctx.font = "600 12px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("1D intenzitásprofil (egyedi + eredő)", padL, 20);

      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(w - padR, padT + plotH);
      ctx.stroke();

      const xMap = (th) => padL + ((th + halfSpan) / fovArcsec) * plotW;
      const yMap = (val) => padT + plotH - (val / 1.85) * (plotH - 10);

      // Individual star profiles (dashed blue & coral)
      const drawProfile = (fn, color, dashed, lw) => {
        ctx.beginPath();
        for (let i = 0; i <= 200; i++) {
          const th = -halfSpan + (i / 200) * fovArcsec;
          const x = xMap(th);
          const y = Math.max(padT, yMap(fn(th)));
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.setLineDash(dashed ? [4, 3] : []);
        ctx.stroke();
        ctx.setLineDash([]);
      };

      drawProfile((th) => airyI(Math.abs(th + half), Dm, lamNm), pal.blue, true, 1.3);
      drawProfile((th) => airyI(Math.abs(th - half), Dm, lamNm), pal.coral, true, 1.3);
      drawProfile((th) => airyI(Math.abs(th + half), Dm, lamNm) + airyI(Math.abs(th - half), Dm, lamNm), pal.accent, false, 2.5);

      ctx.fillStyle = pal.muted;
      ctx.font = "400 11px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText('-1,5"', xMap(-1.5), h - 14);
      ctx.fillText('0"', xMap(0), h - 14);
      ctx.fillText('+1,5"', xMap(1.5), h - 14);
      ctx.textAlign = "right";
      ctx.fillText("1,0", padL - 6, yMap(1.0) + 4);
      ctx.fillText("0,0", padL - 6, padT + plotH);
    }

    if (airyDiam) {
      [airyDiam, airyLam, airySep].forEach((el) => el.addEventListener("input", drawAiry));
    }

    /* --- EDU 4: Light-Travel-Time Effect (O-C) in Hierarchical Triple --- */
    const ocPeriod = document.getElementById("ocPeriod");
    const ocAmp = document.getElementById("ocAmp");
    const ocPeriodVal = document.getElementById("ocPeriodVal");
    const ocAmpVal = document.getElementById("ocAmpVal");
    const ocAmpMinVal = document.getElementById("ocAmpMinVal");
    const ocNowVal = document.getElementById("ocNowVal");
    const ocReadout = document.getElementById("ocReadout");
    const ocPlayBtn = document.getElementById("ocTogglePlay");

    const OC_SPAN_YR = 8.0;
    let ocSimYr = 0.0;
    let ocRunning = !reducedMotion;

    function drawOC() {
      if (!ocCanvas || !ocPeriod) return;
      const pal = themePalette();
      const { ctx, w, h } = setupHiDPI(ocCanvas, 680, 315);
      const P3 = parseFloat(ocPeriod.value);
      const a12 = parseFloat(ocAmp.value); // AU
      const ampMin = a12 * 8.3167; // 1 AU light-time = 499.005 s = 8.3167 min

      const angle = (2 * Math.PI * ocSimYr) / P3;
      const curOc = -ampMin * Math.sin(angle);

      ocPeriodVal.textContent = `${fmtHu(P3, 1)} év`;
      ocAmpVal.textContent = `${fmtHu(a12, 1)} CSE`;
      if (ocAmpMinVal) ocAmpMinVal.textContent = `±${fmtHu(ampMin, 1)} p`;
      if (ocNowVal) {
        if (curOc > 0.4) {
          ocNowVal.textContent = `+${fmtHu(curOc, 1)} perc`;
          ocNowVal.style.color = pal.coral;
        } else if (curOc < -0.4) {
          ocNowVal.textContent = `${fmtHu(curOc, 1)} perc`;
          ocNowVal.style.color = pal.blue;
        } else {
          ocNowVal.textContent = "0,0 perc";
          ocNowVal.style.color = pal.text;
        }
      }
      if (ocReadout) {
        ocReadout.textContent = curOc > 0.4
          ? "A kettőscsillag a távolabbi oldalán jár: a fedések később érkeznek."
          : (curOc < -0.4
            ? "A kettőscsillag a közelebbi oldalán jár: a fedések korábban érkeznek."
            : "A kettőscsillag közepes távolságban jár (O-C ≈ 0).");
      }

      ctx.clearRect(0, 0, w, h);

      // Left half: Top-down triple orbit (observer at bottom +y)
      const cx = 148, cy = 156;
      const rBin = 20 + a12 * 18;
      const rThird = Math.min(94, Math.max(68, rBin * 1.42));

      ctx.fillStyle = pal.muted;
      ctx.font = "600 12px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Hármas rendszer felülnézetben", cx, 22);

      // Outer & inner barycentric orbits
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, rThird, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = pal.accent;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, rBin, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Inner binary & third companion opposite across barycenter
      const bx = cx + Math.cos(angle) * rBin;
      const by = cy + Math.sin(angle) * rBin;
      const tx = cx - Math.cos(angle) * rThird;
      const ty = cy - Math.sin(angle) * rThird;

      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      // Barycenter cross
      ctx.strokeStyle = pal.muted;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy); ctx.lineTo(cx + 5, cy);
      ctx.moveTo(cx, cy - 5); ctx.lineTo(cx, cy + 5);
      ctx.stroke();

      // Third companion
      ctx.fillStyle = pal.coral;
      ctx.beginPath();
      ctx.arc(tx, ty, 6, 0, Math.PI * 2);
      ctx.fill();

      // Inner eclipsing binary pair (rapid inner spin visual)
      const innerSpin = ocSimYr * 18;
      const dxIn = Math.cos(innerSpin) * 4.5;
      const dyIn = Math.sin(innerSpin) * 4.5;
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(bx - dxIn, by - dyIn, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.blue;
      ctx.beginPath();
      ctx.arc(bx + dxIn, by + dyIn, 3.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.muted;
      ctx.font = "500 11px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("↓ Megfigyelő (Föld / TESS)", cx, h - 14);

      // Right half: O-C curve (years 0 to 8)
      const padL = 318, padR = 20, padT = 36, padB = 38;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const maxY = 24;

      ctx.fillStyle = pal.muted;
      ctx.font = "600 12px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("O-C görbe (perc) 8 éves időbázison", padL, 22);

      const yZero = padT + plotH / 2;
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(w - padR, padT + plotH);
      ctx.stroke();

      ctx.strokeStyle = pal.grid;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(padL, yZero);
      ctx.lineTo(w - padR, yZero);
      ctx.stroke();
      ctx.setLineDash([]);

      // LTTE sinusoid
      ctx.beginPath();
      for (let i = 0; i <= 180; i++) {
        const yr = (i / 180) * OC_SPAN_YR;
        const oc = -ampMin * Math.sin((2 * Math.PI * yr) / P3);
        const x = padL + (yr / OC_SPAN_YR) * plotW;
        const y = yZero - (oc / maxY) * (plotH / 2);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Synthetic primary/secondary measured eclipse points
      for (let k = 0; k < 28; k++) {
        const yr = 0.2 + (k / 27) * 7.6;
        const oc = -ampMin * Math.sin((2 * Math.PI * yr) / P3) + seededNoise(k * 9) * 0.7;
        const x = padL + (yr / OC_SPAN_YR) * plotW;
        const y = yZero - (oc / maxY) * (plotH / 2);
        ctx.fillStyle = k % 2 === 0 ? pal.blue : pal.coral;
        ctx.beginPath();
        ctx.arc(x, y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Live synchronized cursor on O-C curve
      const curX = padL + (ocSimYr / OC_SPAN_YR) * plotW;
      const curY = yZero - (curOc / maxY) * (plotH / 2);
      ctx.strokeStyle = pal.muted;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(curX, yZero);
      ctx.lineTo(curX, curY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = pal.text;
      ctx.beginPath();
      ctx.arc(curX, curY, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.muted;
      ctx.font = "400 11px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("+24 p", padL - 6, padT + 8);
      ctx.fillText("0", padL - 6, yZero + 4);
      ctx.fillText("-24 p", padL - 6, padT + plotH);

      ctx.textAlign = "center";
      ctx.fillText("2020", padL, h - 14);
      ctx.fillText("2024", padL + plotW / 2, h - 14);
      ctx.fillText("2028", w - padR, h - 14);
    }

    if (ocPeriod && ocAmp) {
      ocPeriod.addEventListener("input", drawOC);
      ocAmp.addEventListener("input", drawOC);
    }
    if (ocPlayBtn) {
      ocPlayBtn.addEventListener("click", () => {
        ocRunning = !ocRunning;
        ocPlayBtn.textContent = ocRunning ? "Szünet" : "Folytatás";
      });
    }

    const eduTitles = {
      binary: "Fedési kettőscsillag keringése és szintetikus fénygörbéje",
      planck: "Feketetest-sugárzás, Wien-törvény és a csillagok színe",
      airy: "Távcső felbontóképessége: Rayleigh-kritérium és Airy-korong",
      oc: "Fényidő-effektus (O-C) szimulátor hármas rendszerben"
    };

    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        tabs.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        const mode = btn.dataset.eduMode;
        titleEl.textContent = eduTitles[mode];
        paneBin.hidden = mode !== "binary";
        panePlanck.hidden = mode !== "planck";
        if (paneAiry) paneAiry.hidden = mode !== "airy";
        if (paneOc) paneOc.hidden = mode !== "oc";
        if (mode === "binary") drawBinary();
        if (mode === "planck") drawPlanck();
        if (mode === "airy") drawAiry();
        if (mode === "oc") drawOC();
      });
    });

    drawBinary();
    redrawHooks.push(() => {
      if (!paneBin.hidden) drawBinary();
      if (!panePlanck.hidden) drawPlanck();
      if (paneAiry && !paneAiry.hidden) drawAiry();
      if (paneOc && !paneOc.hidden) drawOC();
    });

    // Animation loop for Binary Lab & O-C Lab when visible
    let lastEdu = performance.now();
    function tickEdu(now) {
      const dt = now - lastEdu;
      const slideEdu = binCanvas.closest(".slide");
      const isActive = slideEdu && slideEdu.classList.contains("is-active");
      if (isActive) {
        if (binRunning && !paneBin.hidden) {
          binPhase = (binPhase + dt * 0.00014) % 1;
          drawBinary();
        }
        if (ocRunning && paneOc && !paneOc.hidden) {
          ocSimYr = (ocSimYr + dt * 0.00055) % OC_SPAN_YR;
          drawOC();
        }
      }
      lastEdu = now;
      requestAnimationFrame(tickEdu);
    }
    requestAnimationFrame(tickEdu);
  }

  /* ----------------------------------------------------------------------
     SLIDE 18: Image Generation Examples Switcher (RC & ASA)
     ---------------------------------------------------------------------- */
  function initImageGenSlide() {
    const caseTabs = document.querySelectorAll("[data-imggen-case]");
    const rcTabs = document.querySelectorAll("[data-rc-step]");
    const titleEl = document.getElementById("imgGenTitle");
    const paneRc = document.getElementById("imgGenPaneRc");
    const paneAsa = document.getElementById("imgGenPaneAsa");
    const rcOutImg = document.getElementById("rcOutImg");
    const rcOutHeading = document.getElementById("rcOutHeading");
    if (!paneRc || !caseTabs.length) return;

    const caseTitles = {
      rc: "Optikai sugármenet-vázlatból fotorealisztikus és feliratozott tanábra",
      asa: "Összeszerelt távcső fotójából robbantott műszaki ábra"
    };

    caseTabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        caseTabs.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        const key = btn.dataset.imggenCase;
        if (titleEl) titleEl.textContent = caseTitles[key] || "";
        paneRc.hidden = key !== "rc";
        paneAsa.hidden = key !== "asa";
      });
    });

    rcTabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        rcTabs.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        const step = btn.dataset.rcStep;
        if (step === "real") {
          rcOutImg.src = "rc_real.jpg";
          rcOutImg.alt = "Generált fotorealisztikus Nasmyth-RC távcső az optikai asztalon";
          rcOutHeading.textContent = "Kimenet: fotorealisztikus laboratóriumi metszet";
        } else {
          rcOutImg.src = "rc_real_named.jpg";
          rcOutImg.alt = "Generált fotorealisztikus Nasmyth-RC távcső magyar feliratokkal";
          rcOutHeading.textContent = "Kimenet: magyarul feliratozott oktatási ábra";
        }
      });
    });
  }

  function initAll() {
    initHeroStars();
    initSlide2();
    initSlide3();
    initSlide4();
    initSlide5();
    initSlide7();
    initSlide9();
    initSlide11();
    initSlide14();
    initSlide15();
    initImageGenSlide();
  }

  function redrawAll() {
    redrawHooks.forEach((fn) => fn());
  }

  return { initAll, redrawAll };
})();
