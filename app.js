/**
 * STUDIO CASE STUDIES — INTERACTIVE CONTROLLER
 * Supports: EN/ZH instant bilingual switch, category filters, Grid/Index dual views,
 * URL-hash deep-linked Case Study Reader drawer, keyboard-navigable Lightbox, and clipboard actions.
 */

(function () {
  "use strict";

  const state = {
    lang: localStorage.getItem("studio_lang") || "en",
    view: "grid",
    activeCaseId: null,
    lightboxItems: [],
    lightboxIndex: 0
  };

  // DOM Cache
  const els = {
    brandName: document.getElementById("brandName"),
    brandStatusText: document.getElementById("brandStatusText"),
    heroTitle: document.getElementById("heroTitle"),
    metricsStrip: document.getElementById("metricsStrip"),
    casesGrid: document.getElementById("casesGrid"),
    casesIndex: document.getElementById("casesIndex"),
    capabilitiesGrid: document.getElementById("capabilitiesGrid"),
    processGrid: document.getElementById("processGrid"),
    contactEmailLink: document.getElementById("contactEmailLink"),
    contactWechatRow: document.getElementById("contactWechatRow"),
    contactWechatId: document.getElementById("contactWechatId"),
    mailtoCta: document.getElementById("mailtoCta"),
    copyEmailBtn: document.getElementById("copyEmailBtn"),
    copyWechatBtn: document.getElementById("copyWechatBtn"),
    printBriefBtn: document.getElementById("printBriefBtn"),
    footerStudio: document.getElementById("footerStudio"),
    indexPreview: document.getElementById("indexPreview"),
    indexPreviewImg: document.getElementById("indexPreviewImg"),
    // Drawer
    caseDrawer: document.getElementById("caseDrawer"),
    drawerShell: document.getElementById("drawerShell"),
    drawerScroll: document.getElementById("drawerScroll"),
    drawerNum: document.getElementById("drawerNum"),
    drawerCrumbTitle: document.getElementById("drawerCrumbTitle"),
    drawerBody: document.getElementById("drawerBody"),
    drawerFooter: document.getElementById("drawerFooter"),
    closeDrawerBtn: document.getElementById("closeDrawerBtn"),
    closeDrawerLabel: document.getElementById("closeDrawerLabel"),
    copyCaseLinkBtn: document.getElementById("copyCaseLinkBtn"),
    copyCaseLinkLabel: document.getElementById("copyCaseLinkLabel"),
    // Lightbox
    lightbox: document.getElementById("lightbox"),
    lightboxCounter: document.getElementById("lightboxCounter"),
    lightboxImg: document.getElementById("lightboxImg"),
    lightboxCaption: document.getElementById("lightboxCaption"),
    lightboxCloseBtn: document.getElementById("lightboxCloseBtn"),
    lightboxCloseLabel: document.getElementById("lightboxCloseLabel"),
    lightboxPrevBtn: document.getElementById("lightboxPrevBtn"),
    lightboxNextBtn: document.getElementById("lightboxNextBtn"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;
  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove("is-visible");
    }, 2200);
  }

  function t(key) {
    return UI_COPY[state.lang][key];
  }

  function loc(obj) {
    if (!obj) return "";
    return obj[state.lang] || obj.en || "";
  }

  function getFilteredCases() {
    return CASE_STUDIES;
  }

  /* ------------------------------------------------------------------------
     RENDER STATIC CHROME & SECTIONS
     ------------------------------------------------------------------------ */
  function renderChrome() {
    document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
    document.title =
      state.lang === "zh"
        ? `${STUDIO_CONFIG.studioName.zh} — 品牌识别与商业平面案例集`
        : `${STUDIO_CONFIG.studioName.en} — Brand Identity & Editorial Systems`;

    els.brandName.textContent = loc(STUDIO_CONFIG.studioName);
    els.brandStatusText.textContent = loc(STUDIO_CONFIG.availability);
    els.heroTitle.textContent = t("heroTitle");
    els.contactEmailLink.textContent = STUDIO_CONFIG.email;
    els.contactEmailLink.href = `mailto:${STUDIO_CONFIG.email}`;
    if (els.contactWechatId) {
      els.contactWechatId.textContent = STUDIO_CONFIG.wechat;
    }
    els.mailtoCta.href = `mailto:${STUDIO_CONFIG.email}?subject=${encodeURIComponent(
      state.lang === "zh" ? "工作室项目合作咨询" : "Studio Project Inquiry"
    )}`;
    els.footerStudio.textContent = `${loc(STUDIO_CONFIG.studioName)} · ${STUDIO_CONFIG.founded}`;

    // Language buttons
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      const active = btn.dataset.lang === state.lang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    // Simple data-i18n nodes
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.dataset.i18n;
      if (UI_COPY[state.lang][key] !== undefined) {
        node.textContent = UI_COPY[state.lang][key];
      }
    });

    // Metrics Strip
    els.metricsStrip.innerHTML = UI_COPY[state.lang].metrics
      .map(
        (m) => `
        <div class="metric-cell">
          <div class="metric-val mono">${m.value}</div>
          <div class="metric-label">${m.label}</div>
        </div>`
      )
      .join("");

    // Capabilities
    els.capabilitiesGrid.innerHTML = CAPABILITIES.map(
      (cap) => `
      <article class="cap-card">
        <div class="cap-num mono">${cap.num}</div>
        <h3 class="cap-title">${loc(cap.title)}</h3>
        <p class="cap-desc">${loc(cap.desc)}</p>
        <ul class="cap-list">
          ${loc(cap.items)
            .map((item) => `<li>${item}</li>`)
            .join("")}
        </ul>
      </article>`
    ).join("");

    // Process
    els.processGrid.innerHTML = PROCESS_STEPS.map(
      (step) => `
      <article class="proc-card">
        <div class="proc-num mono">${step.num}</div>
        <h3 class="proc-title">${loc(step.phase)}</h3>
        <p class="proc-desc">${loc(step.desc)}</p>
      </article>`
    ).join("");

    // Drawer / Lightbox labels
    els.closeDrawerLabel.textContent = t("drawerClose");
    els.copyCaseLinkLabel.textContent = t("drawerCopyLink");
    els.lightboxCloseLabel.textContent = t("lightboxClose");
  }

  /* ------------------------------------------------------------------------
     RENDER CASE ARCHIVE (GRID + SWISS INDEX)
     ------------------------------------------------------------------------ */
  function renderCases() {
    const list = getFilteredCases();

    // Update view toggle state
    document.querySelectorAll(".view-btn").forEach((btn) => {
      const active = btn.dataset.view === state.view;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    els.casesGrid.classList.toggle("is-hidden", state.view !== "grid");
    els.casesIndex.classList.toggle("is-hidden", state.view !== "index");

    if (!list.length) {
      els.casesGrid.innerHTML = `<p style="color:var(--ink-muted)">${t("emptyFilter")}</p>`;
      els.casesIndex.innerHTML = `<p style="color:var(--ink-muted)">${t("emptyFilter")}</p>`;
      return;
    }

    // Grid View
    els.casesGrid.innerHTML = list
      .map(
        (c, idx) => `
      <article class="case-card" data-case-id="${c.id}" tabindex="0" role="button" aria-label="${loc(c.title)}" style="animation-delay:${idx * 0.04}s">
        <div class="case-media mode-${c.coverMode}" style="background:${c.coverBg}">
          ${
            c.coverVideo
              ? `<video autoplay loop muted playsinline preload="metadata" poster="${c.cover}" aria-label="${loc(c.title)}"><source src="${c.coverVideo}" type="video/mp4"></video>`
              : `<img src="${c.cover}" alt="${loc(c.title)}" loading="lazy">`
          }
        </div>
        <div class="case-info">
          <div class="case-client-row">
            <span class="case-client-left"><strong class="mono case-num-inline">${c.number}</strong><span class="case-sep">/</span><span>${loc(c.client)}</span></span>
            <span class="mono case-year-inline">${c.year}</span>
          </div>
          <h3 class="case-card-title">${loc(c.title)}</h3>
          <p class="case-card-sub">${loc(c.subtitle)}</p>
          <div class="case-card-foot">
            <div class="tag-list">
              ${c.mediaBadge ? `<span class="tag tag-motion mono">${loc(c.mediaBadge)}</span>` : ""}
              ${loc(c.tags)
                .map((tag) => `<span class="tag">${tag}</span>`)
                .join("")}
            </div>
            <span class="case-arrow">
              <span>${t("openCase")}</span>
              <span class="case-arrow-glyph" aria-hidden="true">→</span>
            </span>
          </div>
        </div>
      </article>`
      )
      .join("");

    // Swiss Tabular Index View
    els.casesIndex.innerHTML = `
      <table class="index-table">
        <thead>
          <tr>
            <th>${t("tblNo")}</th>
            <th>${t("tblProject")}</th>
            <th>${t("tblClient")}</th>
            <th>${t("tblScope")}</th>
            <th>${t("tblDeliverable")}</th>
            <th>${t("tblYear")}</th>
          </tr>
        </thead>
        <tbody>
          ${list
            .map(
              (c) => `
            <tr class="index-row" data-case-id="${c.id}" data-preview="${c.cover}" tabindex="0">
              <td class="mono">${c.number}</td>
              <td class="index-row-title">${loc(c.title)}</td>
              <td class="index-row-muted">${loc(c.client)}</td>
              <td>${loc(c.tags).slice(0, 2).join(" · ")}</td>
              <td class="index-row-muted">${loc(c.deliverables)}</td>
              <td class="mono">${c.year}</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`;
  }

  /* ------------------------------------------------------------------------
     CASE STUDY READER DRAWER
     ------------------------------------------------------------------------ */
  function stopActiveVideos() {
    els.drawerBody.querySelectorAll("video").forEach((v) => {
      try {
        v.pause();
      } catch {}
    });
  }

  function setCardVideosPaused(paused) {
    els.casesGrid.querySelectorAll("video").forEach((v) => {
      try {
        if (paused) v.pause();
        else v.play().catch(() => {});
      } catch {}
    });
  }

  function openCase(caseId, pushHash = true) {
    const item = CASE_STUDIES.find((c) => c.id === caseId);
    if (!item) return;

    stopActiveVideos();
    setCardVideosPaused(true);
    state.activeCaseId = caseId;
    if (pushHash) {
      history.replaceState(null, "", `#case=${caseId}`);
    }

    // Collect all plates in this case study for Lightbox sequencing
    const allPlates = [];
    item.chapters.forEach((ch) => {
      ch.images.forEach((img) => {
        allPlates.push({
          src: img.src,
          caption: loc(img.caption)
        });
      });
    });
    state.casePlates = allPlates;
    state.lightboxItems = allPlates;

    els.drawerNum.textContent = item.number;
    els.drawerCrumbTitle.textContent = loc(item.title);
    els.copyCaseLinkLabel.textContent = t("drawerCopyLink");

    let plateCounter = 0;
    const chaptersHTML = item.chapters
      .map((ch) => {
        const platesHTML = ch.images
          .map((img) => {
            const idx = plateCounter++;
            return `
              <figure class="plate">
                <div class="plate-frame" data-plate-index="${idx}" role="button" tabindex="0" aria-label="${loc(img.caption)}">
                  <img src="${img.src}" alt="${loc(img.caption)}" loading="lazy">
                </div>
                <figcaption class="plate-cap mono">${loc(img.caption)}</figcaption>
              </figure>`;
          })
          .join("");

        return `
          <section class="case-chapter">
            <div class="chapter-head">
              <h3>${loc(ch.heading)}</h3>
              <p>${loc(ch.text)}</p>
            </div>
            <div class="plates plates-${ch.layout}">
              ${platesHTML}
            </div>
          </section>`;
      })
      .join("");

    const videoHTML = item.video
      ? item.video.portrait
        ? `
      <section class="video-showcase">
        <div class="video-head">
          <h3>${item.video.heading ? loc(item.video.heading) : t("videoHeading")}</h3>
          <span class="video-specs mono">${loc(item.video.specs)}</span>
        </div>
        <div class="video-portrait-stage">
          <div class="video-phone-frame">
            <video controls playsinline preload="metadata" poster="${item.video.poster}">
              <source src="${item.video.src}" type="video/mp4">
            </video>
          </div>
          ${
            item.video.highlights
              ? `<div class="video-highlights">
                  <h4 class="mono">${loc(item.video.highlightsTitle)}</h4>
                  <ul>
                    ${loc(item.video.highlights)
                      .map((h) => `<li>${h}</li>`)
                      .join("")}
                  </ul>
                </div>`
              : ""
          }
        </div>
        ${item.video.note ? `<p class="video-note">${loc(item.video.note)}</p>` : ""}
      </section>`
        : `
      <section class="video-showcase">
        <div class="video-head">
          <h3>${item.video.heading ? loc(item.video.heading) : t("videoHeading")}</h3>
          <span class="video-specs mono">${loc(item.video.specs)}</span>
        </div>
        <div class="video-frame">
          <video controls playsinline preload="metadata" poster="${item.video.poster}">
            <source src="${item.video.src}" type="video/mp4">
          </video>
        </div>
        ${item.video.note ? `<p class="video-note">${loc(item.video.note)}</p>` : ""}
      </section>`
      : "";

    els.drawerBody.innerHTML = `
      <header class="case-header-grid">
        <div class="case-header-main">
          <div class="case-header-num mono">CASE ${item.number} · ${item.year}</div>
          <h2 class="case-header-title" id="drawerTitle">${loc(item.title)}</h2>
          <p class="case-header-sub">${loc(item.subtitle)}</p>
        </div>

        <dl class="case-meta-table">
          <div class="case-meta-row">
            <dt class="case-meta-key mono">${t("metaClient")}</dt>
            <dd class="case-meta-val">${loc(item.client)}</dd>
          </div>
          <div class="case-meta-row">
            <dt class="case-meta-key mono">${t("metaIndustry")}</dt>
            <dd class="case-meta-val">${loc(item.industry)}</dd>
          </div>
          <div class="case-meta-row">
            <dt class="case-meta-key mono">${t("metaScope")}</dt>
            <dd class="case-meta-val">${loc(item.scope)}</dd>
          </div>
          <div class="case-meta-row">
            <dt class="case-meta-key mono">${t("metaDeliverables")}</dt>
            <dd class="case-meta-val">${loc(item.deliverables)}</dd>
          </div>
          <div class="case-meta-row">
            <dt class="case-meta-key mono">${t("metaYear")}</dt>
            <dd class="case-meta-val mono">${item.year}</dd>
          </div>
        </dl>
      </header>

      <section class="brief-grid">
        <div class="brief-block">
          <h3 class="mono">${t("briefChallenge")}</h3>
          <p>${loc(item.challenge)}</p>
        </div>
        <div class="brief-block">
          <h3 class="mono">${t("briefStrategy")}</h3>
          <p>${loc(item.strategy)}</p>
        </div>
        <div class="brief-block">
          <h3 class="mono">${t("briefOutcome")}</h3>
          <p>${loc(item.outcome)}</p>
        </div>
      </section>

      ${videoHTML}

      <div class="gallery-hint mono">${t("galleryHint")}</div>

      ${chaptersHTML}
    `;

    // Prev / Next case navigation
    const currentIdx = CASE_STUDIES.findIndex((c) => c.id === caseId);
    const prevItem = CASE_STUDIES[(currentIdx - 1 + CASE_STUDIES.length) % CASE_STUDIES.length];
    const nextItem = CASE_STUDIES[(currentIdx + 1) % CASE_STUDIES.length];

    els.drawerFooter.innerHTML = `
      <button type="button" class="drawer-nav-btn" data-nav-case="${prevItem.id}">
        <span class="drawer-nav-kicker mono">← ${t("prevCase")} · ${prevItem.number}</span>
        <span class="drawer-nav-title">${loc(prevItem.title)}</span>
      </button>
      <button type="button" class="drawer-nav-btn is-next" data-nav-case="${nextItem.id}">
        <span class="drawer-nav-kicker mono">${nextItem.number} · ${t("nextCase")} →</span>
        <span class="drawer-nav-title">${loc(nextItem.title)}</span>
      </button>
    `;

    els.caseDrawer.hidden = false;
    if (els.drawerScroll) els.drawerScroll.scrollTop = 0;
    document.body.classList.add("no-scroll");
    els.indexPreview.classList.remove("is-visible");
  }

  function closeCase(clearHash = true) {
    stopActiveVideos();
    setCardVideosPaused(false);
    state.activeCaseId = null;
    els.caseDrawer.hidden = true;
    document.body.classList.remove("no-scroll");
    if (clearHash && window.location.hash.startsWith("#case=")) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  /* ------------------------------------------------------------------------
     FULLSCREEN LIGHTBOX
     ------------------------------------------------------------------------ */
  function openLightbox(index) {
    if (!state.lightboxItems.length) return;
    state.lightboxIndex = (index + state.lightboxItems.length) % state.lightboxItems.length;
    updateLightbox();
    els.lightbox.hidden = false;
  }

  function updateLightbox() {
    const item = state.lightboxItems[state.lightboxIndex];
    if (!item) return;
    els.lightboxImg.src = item.src;
    els.lightboxImg.alt = item.caption;
    els.lightboxCaption.textContent = item.caption;
    els.lightboxCounter.textContent = `${String(state.lightboxIndex + 1).padStart(2, "0")} / ${String(
      state.lightboxItems.length
    ).padStart(2, "0")}`;
  }

  function closeLightbox() {
    els.lightbox.hidden = true;
  }

  /* ------------------------------------------------------------------------
     CLIPBOARD UTILITY
     ------------------------------------------------------------------------ */
  async function copyText(str, toastMsg) {
    try {
      await navigator.clipboard.writeText(str);
      showToast(toastMsg);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = str;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast(toastMsg);
    }
  }

  /* ------------------------------------------------------------------------
     EVENT LISTENERS
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Language switch
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextLang = btn.dataset.lang;
        if (nextLang === state.lang) return;
        state.lang = nextLang;
        localStorage.setItem("studio_lang", nextLang);
        renderChrome();
        renderCases();
        if (state.activeCaseId) {
          openCase(state.activeCaseId, false);
        }
      });
    });

    // View mode switch
    document.querySelectorAll(".view-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.view = btn.dataset.view;
        renderCases();
      });
    });

    // Open case from Grid
    els.casesGrid.addEventListener("click", (e) => {
      const card = e.target.closest(".case-card");
      if (card) openCase(card.dataset.caseId);
    });
    els.casesGrid.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const card = e.target.closest(".case-card");
        if (card) {
          e.preventDefault();
          openCase(card.dataset.caseId);
        }
      }
    });

    // Open case & hover preview from Index Table
    els.casesIndex.addEventListener("click", (e) => {
      const row = e.target.closest(".index-row");
      if (row) openCase(row.dataset.caseId);
    });
    els.casesIndex.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const row = e.target.closest(".index-row");
        if (row) {
          e.preventDefault();
          openCase(row.dataset.caseId);
        }
      }
    });
    els.casesIndex.addEventListener("mousemove", (e) => {
      const row = e.target.closest(".index-row");
      if (!row) {
        els.indexPreview.classList.remove("is-visible");
        return;
      }
      const src = row.dataset.preview;
      if (els.indexPreviewImg.getAttribute("src") !== src) {
        els.indexPreviewImg.setAttribute("src", src);
      }
      const offsetX = 24;
      const offsetY = 18;
      const maxX = window.innerWidth - 304;
      const maxY = window.innerHeight - 200;
      const left = Math.min(e.clientX + offsetX, maxX);
      const top = Math.min(e.clientY + offsetY, maxY);
      els.indexPreview.style.left = `${left}px`;
      els.indexPreview.style.top = `${top}px`;
      els.indexPreview.classList.add("is-visible");
    });
    els.casesIndex.addEventListener("mouseleave", () => {
      els.indexPreview.classList.remove("is-visible");
    });

    // Drawer interactions
    els.closeDrawerBtn.addEventListener("click", () => closeCase(true));
    els.caseDrawer.addEventListener("click", (e) => {
      if (e.target === els.caseDrawer) closeCase(true);
    });
    els.drawerBody.addEventListener("click", (e) => {
      const frame = e.target.closest(".plate-frame");
      if (frame) {
        state.lightboxItems = state.casePlates;
        openLightbox(Number(frame.dataset.plateIndex));
      }
    });
    els.drawerBody.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const frame = e.target.closest(".plate-frame");
        if (frame) {
          e.preventDefault();
          state.lightboxItems = state.casePlates;
          openLightbox(Number(frame.dataset.plateIndex));
        }
      }
    });
    els.drawerFooter.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-nav-case]");
      if (btn) openCase(btn.dataset.navCase, true);
    });
    els.copyCaseLinkBtn.addEventListener("click", () => {
      copyText(window.location.href, t("drawerLinkCopied"));
    });

    // Lightbox interactions
    els.lightboxCloseBtn.addEventListener("click", closeLightbox);
    els.lightboxPrevBtn.addEventListener("click", () => openLightbox(state.lightboxIndex - 1));
    els.lightboxNextBtn.addEventListener("click", () => openLightbox(state.lightboxIndex + 1));
    els.lightbox.addEventListener("click", (e) => {
      if (e.target === els.lightbox || e.target.classList.contains("lightbox-stage")) {
        closeLightbox();
      }
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (!els.lightbox.hidden) {
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft") openLightbox(state.lightboxIndex - 1);
        if (e.key === "ArrowRight") openLightbox(state.lightboxIndex + 1);
        return;
      }
      if (!els.caseDrawer.hidden && e.key === "Escape") {
        closeCase(true);
      }
    });

    // Copy email, WeChat & print
    els.copyEmailBtn.addEventListener("click", () => {
      copyText(STUDIO_CONFIG.email, t("emailCopied"));
    });
    const copyWechat = () => copyText(STUDIO_CONFIG.wechat, t("wechatCopied"));
    if (els.copyWechatBtn) els.copyWechatBtn.addEventListener("click", copyWechat);
    if (els.contactWechatRow) els.contactWechatRow.addEventListener("click", copyWechat);
    els.printBriefBtn.addEventListener("click", () => {
      window.print();
    });

    // URL hash routing
    window.addEventListener("hashchange", syncFromHash);
  }

  function syncFromHash() {
    const hash = window.location.hash;
    if (hash.startsWith("#case=")) {
      const id = hash.slice(6);
      if (CASE_STUDIES.some((c) => c.id === id)) {
        openCase(id, false);
        return;
      }
    }
    if (state.activeCaseId && !hash.startsWith("#case=")) {
      closeCase(false);
    }
  }

  // Boot
  renderChrome();
  renderCases();
  bindEvents();
  syncFromHash();
})();
