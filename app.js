/* ==========================================================================
   Slide Deck Navigation, Presenter Timer & Overview Controller
   ========================================================================== */

(function () {
  "use strict";

  const slides = Array.from(document.querySelectorAll(".slide"));
  const total = slides.length;
  const topbar = document.getElementById("topbar");
  const counterEl = document.getElementById("slideCounter");
  const progressLine = document.getElementById("progressLine");
  const btnPrev = document.getElementById("btnPrev");
  const btnNext = document.getElementById("btnNext");
  const brandHome = document.getElementById("brandHome");

  const sectionBtns = Array.from(document.querySelectorAll(".section-nav button"));
  const jumpEls = Array.from(document.querySelectorAll("[data-jump]"));

  const overviewModal = document.getElementById("overviewModal");
  const overviewGrid = document.getElementById("overviewGrid");
  const btnOverview = document.getElementById("btnOverview");
  const overviewClose = document.getElementById("overviewClose");

  const btnAspect = document.getElementById("btnAspect");
  const aspectLabel = document.getElementById("aspectLabel");
  const btnTheme = document.getElementById("btnTheme");
  const btnFullscreen = document.getElementById("btnFullscreen");
  const timerBtn = document.getElementById("timerBtn");

  let current = 0;

  // Section mapping for active nav underline
  function activeSectionForSlide(idx) {
    if (idx === 0) return -1;
    if (idx <= 3) return 1;      // Alapok (slides 2-4)
    if (idx <= 4) return 4;      // Modellek (slide 5)
    if (idx <= 6) return 5;      // Ágensek (slides 6-7)
    if (idx <= 13) return 7;     // Kutatás (slides 8-14)
    return 14;                   // Oktatás és zárás (slides 15-22)
  }

  function showSlide(index, updateHash) {
    const target = Math.max(0, Math.min(total - 1, index));
    slides.forEach((s, i) => {
      s.classList.toggle("is-active", i === target);
    });
    current = target;

    const isHero = current === 0;
    document.body.classList.toggle("on-hero", isHero);
    topbar.classList.toggle("is-solid", !isHero);

    counterEl.textContent = `${current + 1} / ${total}`;
    progressLine.style.width = `${((current + 1) / total) * 100}%`;

    btnPrev.disabled = current === 0;
    btnNext.disabled = current === total - 1;

    const secId = activeSectionForSlide(current);
    sectionBtns.forEach((btn) => {
      btn.classList.toggle("is-active", parseInt(btn.dataset.section, 10) === secId);
    });

    // Update overview highlight
    overviewGrid.querySelectorAll(".overview-tile").forEach((tile, i) => {
      tile.classList.toggle("is-current", i === current);
    });

    window.scrollTo({ top: 0, behavior: "instant" });
    if (slides[target]) slides[target].scrollTop = 0;

    if (updateHash !== false) {
      history.replaceState(null, "", `#slide-${current + 1}`);
    }

    if (window.DeckViz) {
      requestAnimationFrame(() => window.DeckViz.redrawAll());
    }

    // Lazy-load local HTML iframes once their slide is visible (ensures non-zero Three.js / canvas size)
    const activeSlide = slides[current];
    if (activeSlide) {
      activeSlide.querySelectorAll("iframe.embed-frame[data-src]").forEach((frame) => {
        if (!frame.getAttribute("src")) {
          frame.src = frame.dataset.src;
        }
      });
    }
  }

  // Build Overview Grid
  function buildOverview() {
    overviewGrid.innerHTML = slides.map((s, idx) => `
      <button type="button" class="overview-tile ${idx === current ? "is-current" : ""}" data-ov-idx="${idx}">
        <span class="overview-num">${idx + 1} / ${total}</span>
        <span class="overview-title">${s.dataset.title || `Dia ${idx + 1}`}</span>
      </button>
    `).join("");

    overviewGrid.querySelectorAll(".overview-tile").forEach((tile) => {
      tile.addEventListener("click", () => {
        showSlide(parseInt(tile.dataset.ovIdx, 10));
        closeOverview();
      });
    });
  }

  function openOverview() {
    overviewModal.classList.add("is-open");
    btnOverview.classList.add("is-active");
  }

  function closeOverview() {
    overviewModal.classList.remove("is-open");
    btnOverview.classList.remove("is-active");
  }

  // 30-Minute Presenter Countdown Timer
  let remainingSec = 30 * 60;
  let timerInterval = null;

  function renderTimer() {
    const neg = remainingSec < 0;
    const abs = Math.abs(remainingSec);
    const mm = String(Math.floor(abs / 60)).padStart(2, "0");
    const ss = String(abs % 60).padStart(2, "0");
    timerBtn.textContent = `${neg ? "-" : ""}${mm}:${ss}`;
  }

  function toggleTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
      timerBtn.classList.remove("is-running");
    } else {
      timerBtn.classList.add("is-running");
      timerInterval = setInterval(() => {
        remainingSec--;
        renderTimer();
      }, 1000);
    }
  }

  timerBtn.addEventListener("click", toggleTimer);
  timerBtn.addEventListener("dblclick", () => {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = null;
    remainingSec = 30 * 60;
    timerBtn.classList.remove("is-running");
    renderTimer();
  });

  // Aspect Ratio Toggle (16:9 / 4:3)
  function applyAspect(mode) {
    const is43 = mode === "4:3";
    document.body.dataset.aspect = is43 ? "4:3" : "16:9";
    if (aspectLabel) aspectLabel.textContent = is43 ? "4:3" : "16:9";
    if (btnAspect) btnAspect.classList.toggle("is-active", is43);
    if (window.DeckViz) {
      requestAnimationFrame(() => window.DeckViz.redrawAll());
    }

    // Lazy-load local HTML iframes once their slide is visible (ensures non-zero Three.js / canvas size)
    const activeSlide = slides[current];
    if (activeSlide) {
      activeSlide.querySelectorAll("iframe.embed-frame[data-src]").forEach((frame) => {
        if (!frame.getAttribute("src")) {
          frame.src = frame.dataset.src;
        }
      });
    }
  }

  if (btnAspect) {
    btnAspect.addEventListener("click", () => {
      const next = document.body.dataset.aspect === "4:3" ? "16:9" : "4:3";
      applyAspect(next);
    });
  }

  // Theme Toggle (Dark Observatory / Light Atlas)
  btnTheme.addEventListener("click", () => {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    if (isLight) document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", "light");
    if (window.DeckViz) window.DeckViz.redrawAll();
  });

  // Fullscreen Toggle
  btnFullscreen.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  // Navigation Events
  btnPrev.addEventListener("click", () => showSlide(current - 1));
  btnNext.addEventListener("click", () => showSlide(current + 1));
  brandHome.addEventListener("click", () => showSlide(0));

  jumpEls.forEach((el) => {
    el.addEventListener("click", () => {
      const idx = parseInt(el.dataset.jump, 10);
      if (!Number.isNaN(idx)) showSlide(idx);
    });
  });

  btnOverview.addEventListener("click", () => {
    if (overviewModal.classList.contains("is-open")) closeOverview();
    else openOverview();
  });
  overviewClose.addEventListener("click", closeOverview);

  // Keyboard Navigation
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    const isControl = tag === "input" || tag === "select" || tag === "textarea";

    if (e.key === "Escape") {
      if (overviewModal.classList.contains("is-open")) closeOverview();
      return;
    }

    if (isControl) return;

    if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && tag !== "button")) {
      e.preventDefault();
      showSlide(current + 1);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      showSlide(current - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      showSlide(0);
    } else if (e.key === "End") {
      e.preventDefault();
      showSlide(total - 1);
    } else if (e.key.toLowerCase() === "o") {
      e.preventDefault();
      if (overviewModal.classList.contains("is-open")) closeOverview();
      else openOverview();
    } else if (e.key.toLowerCase() === "t") {
      e.preventDefault();
      toggleTimer();
    } else if (e.key.toLowerCase() === "r") {
      e.preventDefault();
      if (btnAspect) btnAspect.click();
    } else if (e.key.toLowerCase() === "f") {
      e.preventDefault();
      btnFullscreen.click();
    }
  });

  // Touch Swipe Navigation on Mobile (ignores range slider drag)
  let touchStartX = null;
  let touchStartY = null;
  document.addEventListener("touchstart", (e) => {
    if (e.target && e.target.closest("input, select, canvas")) return;
    touchStartX = e.changedTouches[0].clientX;
    touchStartY = e.changedTouches[0].clientY;
  }, { passive: true });

  document.addEventListener("touchend", (e) => {
    if (touchStartX === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    touchStartX = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) showSlide(current + 1);
      else showSlide(current - 1);
    }
  }, { passive: true });

  // Hash Sync
  function readHashIndex() {
    const m = window.location.hash.match(/^#slide-(\d+)$/);
    if (m) return Math.max(0, Math.min(total - 1, parseInt(m[1], 10) - 1));
    return 0;
  }

  window.addEventListener("hashchange", () => {
    const idx = readHashIndex();
    if (idx !== current) showSlide(idx, false);
  });

  // Embedded Local App Iframes (noverleaf:8000, brc80:8080)
  const localHost = window.location.hostname && window.location.hostname !== "0.0.0.0"
    ? window.location.hostname
    : "localhost";

  document.querySelectorAll("iframe.embed-frame[data-port]").forEach((frame) => {
    const targetUrl = `http://${localHost}:${frame.dataset.port}`;
    frame.src = targetUrl;
    const slideParent = frame.closest(".slide");
    const extLink = slideParent ? slideParent.querySelector(".embed-ext-link") : null;
    if (extLink) extLink.href = targetUrl;
  });

  document.querySelectorAll("[data-iframe-scale]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const frameId = btn.dataset.iframeScale;
      const scale = btn.dataset.scale || "1";
      const frame = document.getElementById(frameId);
      if (!frame) return;
      frame.style.setProperty("--embed-scale", scale);
      const group = btn.parentElement;
      if (group) {
        group.querySelectorAll("button").forEach((b) => b.classList.toggle("is-active", b === btn));
      }
    });
  });

  document.querySelectorAll("[data-iframe-reload]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const frame = document.getElementById(btn.dataset.iframeReload);
      if (!frame) return;
      const targetUrl = frame.dataset.port
        ? `http://${localHost}:${frame.dataset.port}`
        : frame.dataset.src || frame.src;
      frame.src = "about:blank";
      requestAnimationFrame(() => {
        frame.src = targetUrl;
      });
    });
  });

  // Initialize Everything
  buildOverview();
  renderTimer();
  if (window.DeckViz) window.DeckViz.initAll();
  showSlide(readHashIndex(), false);
})();
