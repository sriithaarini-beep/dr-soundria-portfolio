/* ============================================================================
   DR. SOUNDRIA ARUN DEEPAK, PhD — INTERACTIVE C-SUITE PORTFOLIO ENGINE
   ============================================================================ */

(function () {
  "use strict";

  const DATA = window.PORTFOLIO_DATA;
  if (!DATA) return;

  const state = {
    activeStages: new Set(DATA.countryEngagement.stages.map((s) => s.key)),
    ipFilter: "all",
    ipSearch: "",
    activeAiIndex: 0,
    activeGymId: DATA.cognitiveGym.tracks[0].id,
    progFilter: "all",
    progSearch: ""
  };

  /* -------------------- UTILITIES -------------------- */
  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let toastTimer = null;
  function showToast(message) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2600);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const tmp = document.createElement("textarea");
        tmp.value = text;
        tmp.style.position = "fixed";
        tmp.style.opacity = "0";
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand("copy");
        document.body.removeChild(tmp);
      }
      showToast(`Copied to clipboard: ${text}`);
    } catch {
      showToast(text);
    }
  }

  /* -------------------- PORTRAIT AUTO-DETECTION -------------------- */
  function initPortraitSlot() {
    const img = document.getElementById("executivePortraitImg");
    const crest = document.getElementById("admiraltyCrest");
    if (!img || !crest) return;

    const candidates = ["./assets/portrait.jpg", "./assets/portrait.png", "./assets/portrait.webp"];
    let idx = 0;

    function tryNext() {
      if (idx >= candidates.length) {
        img.classList.add("is-hidden");
        crest.classList.remove("is-hidden");
        return;
      }
      const probe = new Image();
      probe.onload = () => {
        img.src = candidates[idx];
        img.classList.remove("is-hidden");
        crest.classList.add("is-hidden");
      };
      probe.onerror = () => {
        idx += 1;
        tryNext();
      };
      probe.src = candidates[idx];
    }

    tryNext();
  }

  /* -------------------- HERO & PROFILE RENDERING -------------------- */
  function renderHeroAndProfile() {
    const disciplinesEl = document.getElementById("heroDisciplines");
    disciplinesEl.innerHTML = DATA.identity.tagline
      .map((item) => `<span class="discipline-tag">${esc(item)}</span>`)
      .join("");

    const kpiRibbon = document.getElementById("heroKpiRibbon");
    kpiRibbon.innerHTML = DATA.identity.heroHighlights
      .map(
        (kpi) => `
        <div class="kpi-ribbon-item">
          <span class="kpi-ribbon-val">${esc(kpi.value)}</span>
          <span class="kpi-ribbon-lbl">${esc(kpi.label)}</span>
        </div>`
      )
      .join("");

    document.getElementById("profileSubtitle").textContent = DATA.executiveProfile.subtitle;

    document.getElementById("profileParagraphs").innerHTML = DATA.executiveProfile.paragraphs
      .map(
        (p) => `
        <article class="profile-card">
          <span class="profile-card-lead">${esc(p.lead)}</span>
          <p>${p.html}</p>
        </article>`
      )
      .join("");

    document.getElementById("expertiseGrid").innerHTML = DATA.strategicExpertise
      .map(
        (exp) => `
        <article class="expertise-item">
          <span class="expertise-num">${esc(exp.num)}</span>
          <div>
            <h4>${esc(exp.title)}</h4>
            <p>${esc(exp.detail)}</p>
          </div>
        </article>`
      )
      .join("");

    document.getElementById("signatureBannerText").textContent = DATA.identity.signatureStatement;
  }

  /* -------------------- TOTAL DATA IMPACT & COUNTRY CHART -------------------- */
  function renderImpactSection() {
    document.getElementById("impactSubtitle").textContent = DATA.impactMetrics.period;
    document.getElementById("impactFootnote").textContent = DATA.impactMetrics.footnote;

    document.getElementById("impactCardsGrid").innerHTML = DATA.impactMetrics.items
      .map(
        (item, i) => `
        <article class="impact-card" data-count-target="${item.value}" data-count-suffix="${esc(item.suffix)}" data-count-idx="${i}">
          <span class="impact-value">${item.value}${esc(item.suffix)}</span>
          <span class="impact-label">${esc(item.label)}</span>
          <span class="impact-sub">${esc(item.sub)}</span>
        </article>`
      )
      .join("");

    document.getElementById("countrySubtitle").textContent = DATA.countryEngagement.subtitle;
    document.getElementById("countryNote").textContent = DATA.countryEngagement.note;

    renderStageLegend();
    renderCountryChart();
  }

  function renderStageLegend() {
    const legendEl = document.getElementById("stageLegend");
    legendEl.innerHTML = DATA.countryEngagement.stages
      .map((st) => {
        const active = state.activeStages.has(st.key);
        return `
          <button type="button" class="stage-toggle ${active ? "" : "is-off"}" data-stage="${st.key}" aria-pressed="${active}">
            <span class="stage-swatch" style="background:${st.color}"></span>
            <span>${esc(st.label)}</span>
          </button>`;
      })
      .join("");

    legendEl.querySelectorAll(".stage-toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.stage;
        if (state.activeStages.has(key) && state.activeStages.size > 1) {
          state.activeStages.delete(key);
        } else {
          state.activeStages.add(key);
        }
        renderStageLegend();
        renderCountryChart();
      });
    });
  }

  function renderCountryChart() {
    const container = document.getElementById("countryChartContainer");
    const tooltip = document.getElementById("chartTooltip");
    const countries = DATA.countryEngagement.countries;
    const stages = DATA.countryEngagement.stages.filter((s) => state.activeStages.has(s.key));

    const width = 940;
    const height = 340;
    const pad = { top: 34, right: 24, bottom: 56, left: 48 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const maxVal = 40;
    const groupW = plotW / countries.length;
    const barGap = 4;
    const maxClusterW = Math.min(groupW * 0.72, 84);
    const barW = Math.max(10, (maxClusterW - barGap * (stages.length - 1)) / stages.length);

    let gridLines = "";
    const isLight = document.documentElement.dataset.theme === "light";
    const gridStroke = isLight ? "rgba(11,22,44,0.12)" : "rgba(169,185,212,0.14)";
    const tickFill = isLight ? "#526585" : "#7c91b5";
    const valueFill = isLight ? "#8c6514" : "#f3dc96";
    const labelFill = isLight ? "#0b162c" : "#dce4f2";

    [0, 10, 20, 30, 40].forEach((tick) => {
      const y = pad.top + plotH - (tick / maxVal) * plotH;
      gridLines += `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="${gridStroke}" stroke-dasharray="${tick === 0 ? "none" : "4 5"}"/>
        <text x="${pad.left - 12}" y="${y + 4}" text-anchor="end" fill="${tickFill}" font-size="11" font-family="JetBrains Mono, monospace">${tick}</text>`;
    });

    let barsSvg = "";
    countries.forEach((country, cIdx) => {
      const groupCenter = pad.left + groupW * cIdx + groupW / 2;
      const clusterW = stages.length * barW + (stages.length - 1) * barGap;
      const startX = groupCenter - clusterW / 2;
      const topY = pad.top + plotH - (country.value / maxVal) * plotH;

      barsSvg += `
        <text x="${groupCenter}" y="${topY - 10}" text-anchor="middle" fill="${valueFill}" font-size="12.5" font-weight="700" font-family="JetBrains Mono, monospace">${country.value}</text>`;

      stages.forEach((st, sIdx) => {
        const val = country[st.key];
        const barH = (val / maxVal) * plotH;
        const x = startX + sIdx * (barW + barGap);
        const y = pad.top + plotH - barH;
        barsSvg += `
          <rect
            class="chart-bar"
            x="${x}"
            y="${y}"
            width="${barW}"
            height="${barH}"
            rx="4"
            fill="${st.color}"
            data-country="${esc(country.name)}"
            data-stage="${esc(st.label)}"
            data-value="${val}"
          />`;
      });

      barsSvg += `
        <text x="${groupCenter}" y="${height - 24}" text-anchor="middle" fill="${labelFill}" font-size="13" font-weight="600">${esc(country.name)}</text>`;
    });

    container.innerHTML = `
      <svg class="country-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Country-wise engagement grouped bar chart across 7 countries">
        ${gridLines}
        ${barsSvg}
      </svg>`;

    container.querySelectorAll(".chart-bar").forEach((bar) => {
      bar.addEventListener("mouseenter", (e) => {
        const { country, stage, value } = bar.dataset;
        tooltip.innerHTML = `
          <div style="font-family:var(--font-mono);font-size:10px;letter-spacing:0.14em;color:var(--gold-400);margin-bottom:4px;">${esc(country.toUpperCase())}</div>
          <div><strong>${esc(stage)} Stage:</strong> ${esc(value)} allocation</div>
          <div style="font-size:11px;color:var(--ink-400);margin-top:4px;">Planning allocation across programme lifecycle</div>`;
        tooltip.classList.add("is-visible");
        positionTooltip(e, tooltip, container.parentElement);
      });
      bar.addEventListener("mousemove", (e) => positionTooltip(e, tooltip, container.parentElement));
      bar.addEventListener("mouseleave", () => tooltip.classList.remove("is-visible"));
    });
  }

  function positionTooltip(event, tooltip, parent) {
    const rect = parent.getBoundingClientRect();
    const x = Math.min(rect.width - 210, Math.max(10, event.clientX - rect.left + 14));
    const y = Math.max(10, event.clientY - rect.top - 78);
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
  }

  /* -------------------- EXPERIENCE, QUALIFICATIONS & PROJECTS -------------------- */
  function renderExperienceSection() {
    document.getElementById("experienceSubtitle").textContent = DATA.experience.subtitle;

    document.getElementById("experienceTimeline").innerHTML = DATA.experience.roles
      .map(
        (role) => `
        <article class="role-card">
          <div class="role-header">
            <div>
              <span class="role-badge">${esc(role.badge)}</span>
              <h3 class="role-title">${esc(role.title)}</h3>
              <p class="role-org">${esc(role.organisation)}</p>
            </div>
            <div class="role-period">${esc(role.period)}</div>
          </div>
          <ul class="role-bullets">
            ${role.highlights.map((h) => `<li>${h}</li>`).join("")}
          </ul>
        </article>`
      )
      .join("");

    document.getElementById("qualificationsList").innerHTML = DATA.qualifications
      .map(
        (q) => `
        <div class="qual-row ${q.medal ? "is-gold" : ""}">
          <div>
            <div class="qual-degree">${esc(q.degree)}</div>
            <div class="qual-inst">${esc(q.institution)}</div>
          </div>
          <div class="qual-right">
            <span class="qual-year">${esc(q.year)}</span>
            <span class="qual-score">${esc(q.score)}</span>
            ${q.medal ? `<span class="medal-pill">★ ${esc(q.distinction)}</span>` : ""}
          </div>
        </div>`
      )
      .join("");

    document.getElementById("otherProjectsList").innerHTML = DATA.otherProjects
      .map((p) => {
        const cls = `status-${p.status.toLowerCase()}`;
        return `
          <div class="sector-row">
            <div>
              <div class="sector-title">${esc(p.project)}</div>
              <div class="sector-partner">${esc(p.partner)}</div>
            </div>
            <span class="status-pill ${cls}">${esc(p.status)}</span>
          </div>`;
      })
      .join("");
  }

  /* -------------------- INNOVATION & INTELLECTUAL PORTFOLIO (IP 01-15) -------------------- */
  function renderIpPortfolio() {
    const query = state.ipSearch.trim().toLowerCase();
    const filtered = DATA.ipPortfolio.filter((ip) => {
      const catMatch = state.ipFilter === "all" || ip.category === state.ipFilter;
      if (!catMatch) return false;
      if (!query) return true;
      const blob = `${ip.id} ${ip.title} ${ip.tags.join(" ")} ${ip.description} ${ip.impact}`.toLowerCase();
      return blob.includes(query);
    });

    document.getElementById("ipCountBar").textContent = `SHOWING ${filtered.length} OF ${DATA.ipPortfolio.length} INTELLECTUAL PROPERTY FRAMEWORKS`;

    const grid = document.getElementById("ipGrid");
    if (!filtered.length) {
      grid.innerHTML = `<div class="ai-card-inner" style="grid-column:1/-1;text-align:center;">No frameworks match "${esc(state.ipSearch)}". Try clearing the filter.</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map(
        (ip) => `
        <article class="ip-card">
          <div class="ip-rail">
            <span class="ip-rail-kicker">IP</span>
            <span class="ip-rail-num">${esc(ip.id)}</span>
          </div>
          <div class="ip-body">
            <div class="ip-top-row">
              <h3 class="ip-title">${esc(ip.title)}</h3>
              <span class="ip-metric-badge">${esc(ip.metricHighlight)}</span>
            </div>
            <div class="ip-tags">
              ${ip.tags.map((t) => `<span class="ip-tag">${esc(t)}</span>`).join("")}
            </div>
            <p class="ip-desc">${esc(ip.description)}</p>
            <div class="ip-impact">
              <strong>${esc(ip.impactLabel)}</strong>
              ${esc(ip.impact)}
            </div>
          </div>
        </article>`
      )
      .join("");
  }

  function initIpControls() {
    const pills = document.querySelectorAll("#ipFilterPills .filter-pill");
    pills.forEach((pill) => {
      pill.addEventListener("click", () => {
        pills.forEach((p) => p.classList.remove("is-active"));
        pill.classList.add("is-active");
        state.ipFilter = pill.dataset.filter;
        renderIpPortfolio();
      });
    });

    document.getElementById("ipSearchInput").addEventListener("input", (e) => {
      state.ipSearch = e.target.value;
      renderIpPortfolio();
    });
  }

  /* -------------------- AI INNOVATION STUDIO (PROJECTS 01-06) -------------------- */
  function renderAiSelector() {
    const selector = document.getElementById("aiSelectorGrid");
    selector.innerHTML = DATA.aiProjects
      .map(
        (proj, idx) => `
        <button type="button" class="ai-tab-btn ${idx === state.activeAiIndex ? "is-active" : ""}" data-ai-idx="${idx}" role="tab" aria-selected="${idx === state.activeAiIndex}">
          <span class="ai-tab-num">PROJECT ${esc(proj.num)}</span>
          <span class="ai-tab-title">${esc(proj.shortTitle)}</span>
        </button>`
      )
      .join("");

    selector.querySelectorAll(".ai-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeAiIndex = Number(btn.dataset.aiIdx);
        renderAiSelector();
        renderAiStudio();
      });
    });
  }

  function buildAiWidgetHtml(widget) {
    if (!widget) return "";

    if (widget.type === "reference") {
      return `
        <div class="ai-widget-panel">
          <h4 class="ai-mini-heading">${esc(widget.heading)}</h4>
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;">
            <div>
              <strong style="font-size:16px;color:var(--ink-100);display:block;">${esc(widget.title)}</strong>
              <span style="font-family:var(--font-mono);font-size:12px;color:var(--gold-400);">${esc(widget.linkText)}</span>
            </div>
            <div class="tools-row" style="margin-top:0;">
              ${widget.highlights.map((h) => `<span class="discipline-tag">${esc(h)}</span>`).join("")}
            </div>
          </div>
        </div>`;
    }

    if (widget.type === "psychometricWheel") {
      return `
        <div class="ai-widget-panel">
          <h4 class="ai-mini-heading">${esc(widget.heading)}</h4>
          <div class="widget-grid-4">
            ${widget.dimensions
              .map(
                (dim, i) => `
                <div class="widget-mini-card">
                  <strong>0${i + 1} • ${esc(dim)}</strong>
                  <span>Psychometric UTVQ construct alignment &amp; validation</span>
                </div>`
              )
              .join("")}
          </div>
        </div>`;
    }

    if (widget.type === "seasmart") {
      return `
        <div class="ai-widget-panel">
          <h4 class="ai-mini-heading">${esc(widget.heading)}</h4>
          <div class="widget-grid-2" style="margin-bottom:14px;">
            ${widget.companions
              .map(
                (c) => `
                <div class="widget-mini-card" style="border-left:3px solid var(--gold-400);">
                  <strong>${esc(c.name)} — ${esc(c.role)}</strong>
                  <span>${esc(c.focus)}</span>
                </div>`
              )
              .join("")}
          </div>
          <div class="tools-row">
            ${widget.capabilities.map((cap) => `<span class="discipline-tag">${esc(cap)}</span>`).join("")}
          </div>
        </div>`;
    }

    if (widget.type === "safetyDashboard") {
      return `
        <div class="ai-widget-panel">
          <h4 class="ai-mini-heading">${esc(widget.heading)}</h4>
          <div class="widget-kpi-row">
            ${widget.kpis
              .map(
                (k) => `
                <div class="widget-kpi-tile">
                  <strong>${esc(k.value)}</strong>
                  <span>${esc(k.label)}</span>
                </div>`
              )
              .join("")}
          </div>
          <div class="widget-bars">
            ${widget.themes
              .map(
                (t) => `
                <div class="widget-bar-row">
                  <span>${esc(t.name)}</span>
                  <div class="widget-bar-track"><div class="widget-bar-fill" style="width:${t.pct}%"></div></div>
                  <span style="font-family:var(--font-mono);color:var(--gold-300);text-align:right;">${t.pct}%</span>
                </div>`
              )
              .join("")}
          </div>
        </div>`;
    }

    if (widget.type === "roiDashboard") {
      return `
        <div class="ai-widget-panel">
          <h4 class="ai-mini-heading">${esc(widget.heading)}</h4>
          <div class="widget-kpi-row" style="margin-bottom:0;">
            ${widget.kpis
              .map(
                (k) => `
                <div class="widget-kpi-tile">
                  <strong>${esc(k.value)}</strong>
                  <span>${esc(k.label)}</span>
                </div>`
              )
              .join("")}
          </div>
        </div>`;
    }

    if (widget.type === "researchDomains") {
      return `
        <div class="ai-widget-panel">
          <h4 class="ai-mini-heading">${esc(widget.heading)}</h4>
          <div class="widget-grid-4">
            ${widget.domains
              .map(
                (d) => `
                <div class="widget-mini-card">
                  <strong>${esc(d.name)}</strong>
                  <span>${esc(d.desc)}</span>
                </div>`
              )
              .join("")}
          </div>
        </div>`;
    }

    return "";
  }

  function renderAiStudio() {
    const p = DATA.aiProjects[state.activeAiIndex];
    const panel = document.getElementById("aiStudioPanel");

    panel.innerHTML = `
      <div class="ai-studio-head">
        <div>
          <div class="ai-project-kicker">
            <span>PROJECT ${esc(p.num)} OF 06</span>
            <span class="ai-level-pill">${esc(p.level)}</span>
          </div>
          <h3 class="ai-studio-title">${esc(p.title)}</h3>
          <p class="ai-studio-sub">${esc(p.subtitle)}</p>
        </div>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn-ghost-sm" id="aiPrevBtn">← Prev</button>
          <button type="button" class="btn-ghost-sm" id="aiNextBtn">Next →</button>
        </div>
      </div>

      <div class="ai-purpose-box">
        <strong>PROJECT PURPOSE</strong>
        <span>${esc(p.purpose)}</span>
      </div>

      <div class="ai-pipeline">
        ${p.pipeline
          .map(
            (step) => `
            <div class="pipeline-node">
              <span class="pipeline-step-num">STEP ${esc(step.step)}</span>
              <h4>${esc(step.label)}</h4>
              <p>${esc(step.detail)}</p>
            </div>`
          )
          .join("")}
      </div>

      <div class="ai-studio-body">
        <div class="ai-card-inner">
          <h4 class="ai-mini-heading">Innovation Blueprint</h4>
          <p class="ai-blueprint-text">${esc(p.blueprint)}</p>
          <h4 class="ai-mini-heading">Technology &amp; Analytical Stack</h4>
          <div class="tools-row">
            ${p.tools.map((t) => `<span class="tool-chip">${esc(t)}</span>`).join("")}
          </div>
        </div>

        <div class="ai-card-inner">
          <h4 class="ai-mini-heading">Portfolio Deliverables</h4>
          <ul class="deliverables-list">
            ${p.deliverables.map((d) => `<li>${esc(d)}</li>`).join("")}
          </ul>
        </div>
      </div>

      ${buildAiWidgetHtml(p.extraWidget)}

      <div class="ai-governance-row">
        <div class="governance-card is-value">
          <h4 class="ai-mini-heading" style="color:var(--emerald-400);">Executive Value &amp; Evidence</h4>
          <p>${esc(p.executiveValue)}</p>
        </div>
        <div class="governance-card is-ethics">
          <h4 class="ai-mini-heading" style="color:var(--amber-400);">Responsible AI Use &amp; Limitations</h4>
          <p>${esc(p.responsibleUse)}</p>
        </div>
      </div>`;

    document.getElementById("aiPrevBtn").addEventListener("click", () => {
      state.activeAiIndex = (state.activeAiIndex - 1 + DATA.aiProjects.length) % DATA.aiProjects.length;
      renderAiSelector();
      renderAiStudio();
    });

    document.getElementById("aiNextBtn").addEventListener("click", () => {
      state.activeAiIndex = (state.activeAiIndex + 1) % DATA.aiProjects.length;
      renderAiSelector();
      renderAiStudio();
    });
  }

  /* -------------------- COGNITIVE GYM ARCHITECTURE -------------------- */
  function buildRadarSvg(axes, values) {
    const width = 460;
    const height = 340;
    const cx = width / 2;
    const cy = height / 2;
    const radius = 96;
    const count = axes.length;

    const isLight = document.documentElement.dataset.theme === "light";
    const ringStroke = isLight ? "rgba(11,22,44,0.14)" : "rgba(169,185,212,0.18)";
    const spokeStroke = isLight ? "rgba(140,101,20,0.28)" : "rgba(212,175,78,0.2)";
    const textFill = isLight ? "#0b162c" : "#dce4f2";
    const polyFill = isLight ? "rgba(184, 140, 44, 0.22)" : "rgba(212, 175, 78, 0.24)";
    const polyStroke = isLight ? "#8c6514" : "#e3c267";
    const dotFill = isLight ? "#0b162c" : "#f3dc96";
    const dotStroke = isLight ? "#ffffff" : "#081226";

    let rings = "";
    [0.25, 0.5, 0.75, 1].forEach((scale) => {
      const pts = axes
        .map((_, i) => {
          const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
          return `${(cx + Math.cos(angle) * radius * scale).toFixed(1)},${(cy + Math.sin(angle) * radius * scale).toFixed(1)}`;
        })
        .join(" ");
      rings += `<polygon points="${pts}" fill="none" stroke="${ringStroke}" stroke-width="1"/>`;
    });

    let spokes = "";
    let labels = "";
    const dataPts = [];

    axes.forEach((label, i) => {
      const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
      const x2 = cx + Math.cos(angle) * radius;
      const y2 = cy + Math.sin(angle) * radius;
      spokes += `<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${spokeStroke}" stroke-width="1"/>`;

      const valScale = (values[i] || 85) / 100;
      const px = cx + Math.cos(angle) * radius * valScale;
      const py = cy + Math.sin(angle) * radius * valScale;
      dataPts.push({ x: px, y: py });

      const lx = cx + Math.cos(angle) * (radius + 22);
      const ly = cy + Math.sin(angle) * (radius + 22);
      const anchor = Math.cos(angle) > 0.2 ? "start" : Math.cos(angle) < -0.2 ? "end" : "middle";
      const words = label.split(" ");
      if (words.length > 1 && Math.abs(Math.cos(angle)) > 0.2) {
        const line1 = words[0];
        const line2 = words.slice(1).join(" ");
        labels += `<text x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="${anchor}" fill="${textFill}" font-size="11" font-weight="600"><tspan x="${lx.toFixed(1)}" dy="0">${esc(line1)}</tspan><tspan x="${lx.toFixed(1)}" dy="13">${esc(line2)}</tspan></text>`;
      } else {
        const yOff = Math.sin(angle) < -0.5 ? -4 : Math.sin(angle) > 0.5 ? 12 : 4;
        labels += `<text x="${lx.toFixed(1)}" y="${(ly + yOff).toFixed(1)}" text-anchor="${anchor}" fill="${textFill}" font-size="11" font-weight="600">${esc(label)}</text>`;
      }
    });

    const polyStr = dataPts.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
    const dots = dataPts
      .map((pt) => `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4" fill="${dotFill}" stroke="${dotStroke}" stroke-width="1.5"/>`)
      .join("");

    return `
      <svg class="radar-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="8-axis Leadership Competency Radar">
        ${rings}
        ${spokes}
        <polygon points="${polyStr}" fill="${polyFill}" stroke="${polyStroke}" stroke-width="2"/>
        ${dots}
        ${labels}
      </svg>`;
  }

  function renderCognitiveGym() {
    document.getElementById("cognitiveIntro").textContent = DATA.cognitiveGym.intro;

    const tabsEl = document.getElementById("rankTabs");
    tabsEl.innerHTML = DATA.cognitiveGym.tracks
      .map(
        (t) => `
        <button type="button" class="rank-tab ${t.id === state.activeGymId ? "is-active" : ""}" data-gym-id="${t.id}" role="tab" aria-selected="${t.id === state.activeGymId}">
          <small>${esc(t.rankBadge)}</small>
          <strong>${esc(t.tabLabel)}</strong>
          <span>${esc(t.duration)}</span>
        </button>`
      )
      .join("");

    tabsEl.querySelectorAll(".rank-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeGymId = btn.dataset.gymId;
        renderCognitiveGym();
      });
    });

    const track = DATA.cognitiveGym.tracks.find((t) => t.id === state.activeGymId);
    const workspace = document.getElementById("gymWorkspace");

    const zenzHtml = track.zenzAcronym
      ? `
        <div class="zenz-strip">
          ${track.zenzAcronym
            .map(
              (z) => `
              <div class="zenz-card">
                <span class="zenz-letter">${esc(z.letter)}</span>
                <strong>${esc(z.title)}</strong>
                <span>${esc(z.desc)}</span>
              </div>`
            )
            .join("")}
        </div>`
      : "";

    const scoreboardHtml = track.scoreboard
      ? `
        <div style="margin-top:16px;padding-top:14px;border-top:1px solid rgba(212,175,78,0.18);">
          <h4 class="ai-mini-heading" style="text-align:left;margin-bottom:6px;">Illustrative Deck Leadership Scoreboard</h4>
          <table class="scoreboard-mini">
            <thead>
              <tr><th>#</th><th>Officer</th><th>Score</th><th>Gain</th><th>Team</th></tr>
            </thead>
            <tbody>
              ${track.scoreboard
                .map(
                  (r) => `
                  <tr>
                    <td>${esc(r.rank)}</td>
                    <td><strong>${esc(r.participant)}</strong></td>
                    <td>${esc(r.score)}</td>
                    <td class="delta-up">↑ ${esc(r.delta)}</td>
                    <td>${esc(r.team)}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`
      : "";

    workspace.innerHTML = `
      <div class="gym-header-row">
        <div>
          <span class="ai-project-kicker">${esc(track.rankBadge)}</span>
          <h3 class="ai-studio-title">${esc(track.title)}</h3>
          <p class="ai-studio-sub">${esc(track.subtitle)} • Target: ${esc(track.audience)}</p>
        </div>
        <div class="gym-duration-pill">${esc(track.duration)}</div>
      </div>

      ${zenzHtml}

      <div class="widget-grid-2" style="margin-bottom:24px;">
        ${track.focusAreas
          .map(
            (f) => `
            <div class="widget-mini-card" style="border-left:3px solid var(--gold-400);">
              <strong>${esc(f.title)}</strong>
              <span>${esc(f.desc)}</span>
            </div>`
          )
          .join("")}
      </div>

      <h4 class="ai-mini-heading">10-Stage Gamified Learning Journey (10 × 45 Minutes)</h4>
      <div class="stages-grid">
        ${track.stages
          .map(
            (stage, i) => `
            <div class="stage-step">
              <div class="stage-step-top">
                <span>STAGE ${String(i + 1).padStart(2, "0")}</span>
                <span>45m</span>
              </div>
              <div class="stage-step-title">${esc(stage)}</div>
            </div>`
          )
          .join("")}
      </div>

      <div class="gym-lower-grid">
        <div class="gym-info-stack">
          <div class="gym-list-card">
            <h4 class="ai-mini-heading">Participation &amp; Learning Experience</h4>
            <ul class="deliverables-list">
              ${track.participants.map((item) => `<li>${esc(item)}</li>`).join("")}
            </ul>
          </div>
          <div class="gym-list-card">
            <h4 class="ai-mini-heading">Expected Behavioural Outcomes</h4>
            <ul class="deliverables-list">
              ${track.outcomes.map((item) => `<li>${esc(item)}</li>`).join("")}
            </ul>
          </div>
        </div>

        <div class="radar-box">
          <h4 class="ai-mini-heading">Leadership Competency Radar Profile</h4>
          ${buildRadarSvg(DATA.cognitiveGym.radarAxes, track.radarValues)}
          ${scoreboardHtml}
        </div>
      </div>`;

    document.getElementById("principlesGrid").innerHTML = DATA.cognitiveGym.designPrinciples
      .map(
        (pr) => `
        <article class="principle-card">
          <h4>${esc(pr.element)}</h4>
          <p>${esc(pr.application)}</p>
        </article>`
      )
      .join("");
  }

  /* -------------------- 21 MARITIME BEHAVIOURAL PROGRAMMES -------------------- */
  function renderProgrammes() {
    const query = state.progSearch.trim().toLowerCase();
    const list = DATA.behaviouralProgrammes.filter((p) => {
      const catMatch = state.progFilter === "all" || p.category === state.progFilter;
      if (!catMatch) return false;
      if (!query) return true;
      return `${p.code} ${p.title} ${p.scope} ${p.objective} ${p.outcome}`.toLowerCase().includes(query);
    });

    const tbody = document.getElementById("progTableBody");
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:28px;color:var(--ink-400);">No training programmes match "${esc(state.progSearch)}".</td></tr>`;
      return;
    }

    tbody.innerHTML = list
      .map(
        (p) => `
        <tr>
          <td class="prog-code">${esc(p.code)}</td>
          <td class="prog-name">${esc(p.title)}</td>
          <td><span class="scope-pill">${esc(p.scope)}</span></td>
          <td>${esc(p.objective)}</td>
          <td>${esc(p.outcome)}</td>
        </tr>`
      )
      .join("");
  }

  function initProgControls() {
    const pills = document.querySelectorAll("#progFilterPills .filter-pill");
    pills.forEach((pill) => {
      pill.addEventListener("click", () => {
        pills.forEach((p) => p.classList.remove("is-active"));
        pill.classList.add("is-active");
        state.progFilter = pill.dataset.filter;
        renderProgrammes();
      });
    });

    document.getElementById("progSearchInput").addEventListener("input", (e) => {
      state.progSearch = e.target.value;
      renderProgrammes();
    });
  }

  /* -------------------- YOUTUBE SHOWCASE, RESEARCH & SPEAKING -------------------- */
  const YT_STORAGE_KEY = "dr_soundria_youtube_videos_v1";

  function extractYouTubeId(input) {
    if (!input) return "";
    const trimmed = input.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const patterns = [
      /[?&]v=([a-zA-Z0-9_-]{11})/,
      /youtu\.be\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/live\/([a-zA-Z0-9_-]{11})/
    ];
    for (const regex of patterns) {
      const match = trimmed.match(regex);
      if (match && match[1]) return match[1];
    }
    return "";
  }

  function loadYouTubeVideos() {
    const defaults = DATA.thoughtLeadership.youtubeShowcase.videos.map((v) => ({ ...v }));
    try {
      const saved = localStorage.getItem(YT_STORAGE_KEY);
      if (!saved) return defaults;
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch {
      // Ignore storage errors
    }
    return defaults;
  }

  function saveYouTubeVideos(videos) {
    try {
      localStorage.setItem(YT_STORAGE_KEY, JSON.stringify(videos));
    } catch {
      // Ignore storage errors
    }
  }

  function renderYouTubeGallery() {
    const grid = document.getElementById("youtubeGrid");
    if (!grid) return;
    const videos = loadYouTubeVideos();

    grid.innerHTML = videos
      .map((v) => {
        const videoId = extractYouTubeId(v.youtubeUrl);
        const mediaHtml = videoId
          ? `
            <button type="button" class="yt-thumb-btn" data-play-yt="${esc(videoId)}" aria-label="Play ${esc(v.title)}">
              <img src="https://img.youtube.com/vi/${esc(videoId)}/hqdefault.jpg" alt="${esc(v.title)}" loading="lazy" />
              <span class="yt-play-circle" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              </span>
            </button>`
          : `
            <div class="yt-placeholder">
              <div class="yt-placeholder-ring" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              </div>
              <span>READY FOR YOUTUBE LINK</span>
              <button type="button" class="btn-ghost-sm" data-fill-slot="${esc(v.id)}">+ Add YouTube Video Here</button>
            </div>`;

        const watchLink = videoId
          ? `<a href="https://www.youtube.com/watch?v=${esc(videoId)}" target="_blank" rel="noopener noreferrer" class="btn-text-link">Watch on YouTube ↗</a>`
          : `<button type="button" class="btn-text-link" data-fill-slot="${esc(v.id)}">Attach Link →</button>`;

        const removeBtn = v.isCustom
          ? `<button type="button" class="copy-mini-btn" data-remove-yt="${esc(v.id)}">Remove</button>`
          : "";

        return `
          <article class="yt-card" data-yt-card="${esc(v.id)}">
            <div class="yt-media-frame">${mediaHtml}</div>
            <div class="yt-card-body">
              <div class="yt-meta-row">
                <span>${esc(v.category || "Video")}</span>
                <span>${esc(videoId ? "YouTube Embedded" : v.duration || "Video Slot")}</span>
              </div>
              <h4>${esc(v.title)}</h4>
              <p>${esc(v.description || "")}</p>
              <div class="yt-card-actions">
                ${watchLink}
                ${removeBtn}
              </div>
            </div>
          </article>`;
      })
      .join("");

    // Click thumbnail to load live privacy-enhanced YouTube player
    grid.querySelectorAll("[data-play-yt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.playYt;
        const frame = btn.parentElement;
        frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
      });
    });

    // Click slot CTA to pre-fill adder drawer
    grid.querySelectorAll("[data-fill-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slotId = btn.dataset.fillSlot;
        const drawer = document.getElementById("ytAdderDrawer");
        const slotSelect = document.getElementById("ytSlotSelect");
        const videosList = loadYouTubeVideos();
        const found = videosList.find((item) => item.id === slotId);
        drawer.classList.remove("is-hidden");
        if (slotSelect.querySelector(`option[value="${slotId}"]`)) {
          slotSelect.value = slotId;
        }
        if (found) {
          document.getElementById("ytTitleInput").value = found.title || "";
          document.getElementById("ytDescInput").value = found.description || "";
        }
        document.getElementById("ytUrlInput").focus();
      });
    });

    // Remove custom video
    grid.querySelectorAll("[data-remove-yt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.removeYt;
        const updated = loadYouTubeVideos().filter((v) => v.id !== id);
        saveYouTubeVideos(updated);
        renderYouTubeGallery();
        showToast("Removed video preview.");
      });
    });
  }

  function renderThoughtLeadership() {
    const tl = DATA.thoughtLeadership;
    if (!tl) return;

    document.getElementById("mediaSubtitle").textContent = tl.subtitle;
    document.getElementById("ytChannelTitle").textContent = tl.youtubeShowcase.channelTitle;
    document.getElementById("ytChannelDesc").textContent = tl.youtubeShowcase.channelDescription;

    const ytBtn = document.getElementById("ytChannelBtn");
    if (ytBtn && DATA.identity.contact.youtubeChannelUrl) {
      ytBtn.href = DATA.identity.contact.youtubeChannelUrl;
    }

    renderYouTubeGallery();

    document.getElementById("researchGrid").innerHTML = tl.researchHighlights
      .map(
        (r) => `
        <article class="research-card">
          <div class="research-card-top">
            <span>${esc(r.domain)}</span>
            <span>${esc(r.count)}</span>
          </div>
          <h4>${esc(r.title)}</h4>
          <div class="research-venue">${esc(r.venue)}</div>
          <p>${esc(r.summary)}</p>
          ${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" class="btn-text-link" style="margin-top:8px;">Read Publication ↗</a>` : ""}
        </article>`
      )
      .join("");

    document.getElementById("speakingGrid").innerHTML = tl.speakingEngagements
      .map(
        (s) => `
        <article class="speaking-card">
          <small>${esc(s.format)}</small>
          <h4>${esc(s.title)}</h4>
          <p>${esc(s.detail)}</p>
          <span class="speaking-mode">${esc(s.mode)}</span>
        </article>`
      )
      .join("");

    // YouTube Adder Controls
    const drawer = document.getElementById("ytAdderDrawer");
    const toggleBtn = document.getElementById("toggleYtStudioBtn");
    const closeBtn = document.getElementById("closeYtStudioBtn");
    const form = document.getElementById("ytAdderForm");

    toggleBtn.addEventListener("click", () => {
      drawer.classList.toggle("is-hidden");
      if (!drawer.classList.contains("is-hidden")) {
        document.getElementById("ytUrlInput").focus();
      }
    });

    closeBtn.addEventListener("click", () => drawer.classList.add("is-hidden"));

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const urlVal = document.getElementById("ytUrlInput").value.trim();
      const titleVal = document.getElementById("ytTitleInput").value.trim();
      const catVal = document.getElementById("ytCategoryInput").value;
      const slotVal = document.getElementById("ytSlotSelect").value;
      const descVal = document.getElementById("ytDescInput").value.trim();

      const videoId = extractYouTubeId(urlVal);
      if (!videoId) {
        showToast("Please paste a valid YouTube link (youtube.com/watch?v=... or youtu.be/...)");
        return;
      }

      const videos = loadYouTubeVideos();
      const cleanUrl = `https://www.youtube.com/watch?v=${videoId}`;

      if (slotVal !== "new") {
        const idx = videos.findIndex((v) => v.id === slotVal);
        if (idx >= 0) {
          videos[idx] = {
            ...videos[idx],
            youtubeUrl: cleanUrl,
            category: catVal,
            title: titleVal || videos[idx].title,
            description: descVal || videos[idx].description
          };
        }
      } else {
        videos.unshift({
          id: `custom-${Date.now()}`,
          youtubeUrl: cleanUrl,
          category: catVal,
          duration: "YouTube Video",
          title: titleVal,
          description: descVal || "Executive video showcase from Dr. Soundria Arun Deepak.",
          isCustom: true
        });
      }

      saveYouTubeVideos(videos);
      renderYouTubeGallery();
      form.reset();
      drawer.classList.add("is-hidden");
      showToast("YouTube video embedded in gallery!");
    });

    document.getElementById("exportYtConfigBtn").addEventListener("click", () => {
      const videos = loadYouTubeVideos();
      const snippet = `videos: ${JSON.stringify(videos, null, 2)}`;
      copyText(snippet);
      showToast("Copied videos array — paste into data.js for permanent GitHub Pages hosting!");
    });

    document.getElementById("resetYtVideosBtn").addEventListener("click", () => {
      try {
        localStorage.removeItem(YT_STORAGE_KEY);
      } catch {
        // Ignore
      }
      renderYouTubeGallery();
      showToast("Restored default video showcase slots.");
    });
  }

  /* -------------------- EXECUTIVE INQUIRY FORM & PDF CV HANDLER -------------------- */
  function initInquiryAndCv() {
    const topicSelect = document.getElementById("inqTopic");
    if (topicSelect && Array.isArray(DATA.inquiryOptions)) {
      topicSelect.innerHTML = DATA.inquiryOptions
        .map((opt) => `<option value="${esc(opt)}">${esc(opt)}</option>`)
        .join("");
    }

    const form = document.getElementById("executiveInquiryForm");
    const statusEl = document.getElementById("inquiryFormStatus");

    function buildInquiryPayload() {
      const name = document.getElementById("inqName").value.trim();
      const org = document.getElementById("inqOrg").value.trim();
      const email = document.getElementById("inqEmail").value.trim();
      const topic = document.getElementById("inqTopic").value;
      const message = document.getElementById("inqMessage").value.trim();

      if (!name || !email || !message) {
        statusEl.textContent = "Please complete your Name, Work Email, and Mandate / Inquiry Details.";
        statusEl.classList.add("is-error");
        return null;
      }

      statusEl.classList.remove("is-error");
      const subject = `Executive Inquiry: ${topic} — ${name}${org ? ` (${org})` : ""}`;
      const body = [
        `Dear Dr. Soundria Arun Deepak,`,
        ``,
        `Engagement Area: ${topic}`,
        `Name: ${name}`,
        `Organisation: ${org || "Not specified"}`,
        `Email: ${email}`,
        ``,
        `Mandate / Inquiry Details:`,
        message,
        ``,
        `Sent via Executive Portfolio`
      ].join("\n");

      return { subject, body };
    }

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const payload = buildInquiryPayload();
        if (!payload) return;
        const mailto = `mailto:${DATA.identity.contact.email}?subject=${encodeURIComponent(payload.subject)}&body=${encodeURIComponent(payload.body)}`;
        window.location.href = mailto;
        statusEl.textContent = "Opening your executive email client with your formatted inquiry...";
        showToast("Executive inquiry prepared in your email app.");
      });
    }

    const waBtn = document.getElementById("sendWhatsAppBtn");
    if (waBtn) {
      waBtn.addEventListener("click", () => {
        const payload = buildInquiryPayload();
        if (!payload) return;
        const waUrl = `https://wa.me/${DATA.identity.contact.whatsappNumber}?text=${encodeURIComponent(payload.body)}`;
        window.open(waUrl, "_blank", "noopener,noreferrer");
        statusEl.textContent = "Opening WhatsApp with your formatted executive inquiry...";
      });
    }

    const copyBriefBtn = document.getElementById("copyBriefBtn");
    if (copyBriefBtn) {
      copyBriefBtn.addEventListener("click", () => {
        const payload = buildInquiryPayload();
        if (!payload) return;
        copyText(`${payload.subject}\n\n${payload.body}`);
        statusEl.textContent = "Formatted executive brief copied to clipboard.";
      });
    }

    // Smart PDF CV Download (downloads PDF if present in assets/, else prints clean Executive Dossier)
    ["headerDownloadCvBtn", "heroDownloadCvBtn", "contactDownloadCvBtn"].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener("click", async (e) => {
        const pdfUrl = DATA.identity.contact.cvPdfPath;
        if (window.location.protocol === "http:" || window.location.protocol === "https:") {
          e.preventDefault();
          try {
            const res = await fetch(pdfUrl, { method: "HEAD" });
            if (res.ok) {
              const link = document.createElement("a");
              link.href = pdfUrl;
              link.download = DATA.identity.contact.cvPdfFilename;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              showToast("Downloading Executive PDF CV...");
              return;
            }
          } catch {
            // Fall through to print dossier
          }
          showToast("Opening Print-Ready Executive PDF Dossier (place CV PDF in assets/ for direct download).");
          window.print();
        }
      });
    });
  }

  /* -------------------- EXECUTIVE LIGHT / DARK THEME TOGGLE -------------------- */
  function initThemeToggle() {
    const THEME_KEY = "dr_soundria_portfolio_theme";
    const root = document.documentElement;
    const btn = document.getElementById("themeToggleBtn");

    function applyTheme(theme, silent) {
      if (theme === "light") {
        root.dataset.theme = "light";
      } else {
        delete root.dataset.theme;
      }
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch {
        // Ignore
      }
      // Refresh theme-sensitive SVGs
      renderCountryChart();
      renderCognitiveGym();
      if (!silent) {
        showToast(theme === "light" ? "Switched to Executive Ivory (Light) Theme" : "Switched to Admiralty Midnight (Dark) Theme");
      }
    }

    try {
      const urlTheme = new URLSearchParams(window.location.search).get("theme");
      const saved = urlTheme || localStorage.getItem(THEME_KEY);
      if (saved === "light") root.dataset.theme = "light";
    } catch {
      // Ignore
    }

    if (btn) {
      btn.addEventListener("click", () => {
        const next = root.dataset.theme === "light" ? "dark" : "light";
        applyTheme(next, false);
      });
    }
  }

  /* -------------------- FUTURE PIPELINE & VISION -------------------- */
  function renderFutureAndVision() {
    document.getElementById("futureSubtitle").textContent = DATA.futurePipeline.subtitle;
    document.getElementById("futureIntro").textContent = DATA.futurePipeline.intro;

    document.getElementById("filmsGrid").innerHTML = DATA.futurePipeline.films
      .map(
        (f) => `
        <article class="film-card">
          <div class="film-num-col">${esc(f.num)}</div>
          <div class="film-body">
            <span class="film-tag">${esc(f.tag)}</span>
            <h3>${esc(f.title)}</h3>
            <p><strong>Focus:</strong> ${esc(f.focus)}</p>
          </div>
        </article>`
      )
      .join("");

    document.getElementById("capabilityList").innerHTML = DATA.futurePipeline.capabilities
      .map((cap, idx) => `<li><span>0${idx + 1}</span>${esc(cap)}</li>`)
      .join("");

    document.getElementById("visionStatement").textContent = `“${DATA.identity.vision}”`;
  }

  /* -------------------- SUBTLE MARITIME HERO CANVAS -------------------- */
  function initMaritimeCanvas() {
    const canvas = document.getElementById("maritimeCanvas");
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let nodes = [];
    let rafId = null;

    function resize() {
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
      const count = Math.min(36, Math.max(16, Math.floor(width / 42)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.2,
        r: Math.random() * 1.6 + 0.8
      }));
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);

      // Subtle nautical latitude arcs
      ctx.strokeStyle = "rgba(212, 175, 78, 0.05)";
      ctx.lineWidth = 1;
      for (let y = 70; y < height; y += 95) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(width * 0.35, y - 16, width * 0.65, y + 16, width, y);
        ctx.stroke();
      }

      // Cognitive constellation connections
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > width) a.vx *= -1;
        if (a.y < 0 || a.y > height) a.vy *= -1;

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 155) {
            ctx.strokeStyle = `rgba(92, 200, 255, ${(1 - dist / 155) * 0.14})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = "rgba(243, 220, 150, 0.45)";
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    }

    resize();
    draw();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && rafId) cancelAnimationFrame(rafId);
      else if (!document.hidden) draw();
    });
  }

  /* -------------------- SCROLL PROGRESS, SPY, REVEALS & COUNTERS -------------------- */
  function initInteractions() {
    // Copy buttons
    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", () => copyText(btn.dataset.copy));
    });

    // Print dossier
    const printBtn = document.getElementById("printDossierBtn");
    if (printBtn) {
      printBtn.addEventListener("click", () => window.print());
    }

    // Mobile drawer
    const menuBtn = document.getElementById("mobileMenuBtn");
    const drawer = document.getElementById("mobileDrawer");
    if (menuBtn && drawer) {
      menuBtn.addEventListener("click", () => {
        const open = drawer.classList.toggle("is-open");
        menuBtn.setAttribute("aria-expanded", String(open));
        drawer.setAttribute("aria-hidden", String(!open));
      });
      drawer.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          drawer.classList.remove("is-open");
          menuBtn.setAttribute("aria-expanded", "false");
          drawer.setAttribute("aria-hidden", "true");
        });
      });
    }

    // Scroll progress bar & active nav link
    const progressEl = document.getElementById("scrollProgress");
    const navLinks = Array.from(document.querySelectorAll(".main-nav .nav-link"));
    const sections = navLinks
      .map((l) => document.querySelector(l.getAttribute("href")))
      .filter(Boolean);

    function onScroll() {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
      progressEl.style.width = `${pct}%`;

      let currentId = "";
      for (const sec of sections) {
        if (window.scrollY >= sec.offsetTop - 160) {
          currentId = sec.id;
        }
      }
      navLinks.forEach((l) => {
        l.classList.toggle("is-active", l.getAttribute("href") === `#${currentId}`);
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // Progressive reveal animations (only animate elements genuinely below viewport)
    const revealEls = Array.from(document.querySelectorAll(".reveal"));
    if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const revealObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.remove("is-pending");
              entry.target.classList.add("is-visible");
              revealObs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.02, rootMargin: "0px 0px 80px 0px" }
      );

      const revealAboveOrInView = () => {
        revealEls.forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.top <= window.innerHeight + 60) {
            el.classList.remove("is-pending");
            el.classList.add("is-visible");
            revealObs.unobserve(el);
          }
        });
      };

      revealEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top > window.innerHeight + 60) {
          el.classList.add("is-pending");
          revealObs.observe(el);
        } else {
          el.classList.add("is-visible");
        }
      });

      window.addEventListener("hashchange", () => setTimeout(revealAboveOrInView, 120));
      window.addEventListener("scroll", revealAboveOrInView, { passive: true });

      // Impact count-up animation
      const impactGrid = document.getElementById("impactCardsGrid");
      if (impactGrid) {
        const countObs = new IntersectionObserver(
          (entries) => {
            if (!entries[0].isIntersecting) return;
            impactGrid.querySelectorAll(".impact-card").forEach((card) => {
              const target = Number(card.dataset.countTarget);
              const suffix = card.dataset.countSuffix || "";
              const valEl = card.querySelector(".impact-value");
              const duration = 900;
              const start = performance.now();
              function tick(now) {
                const progress = Math.min(1, (now - start) / duration);
                const eased = 1 - Math.pow(1 - progress, 3);
                valEl.textContent = `${Math.round(target * eased)}${suffix}`;
                if (progress < 1) requestAnimationFrame(tick);
              }
              requestAnimationFrame(tick);
            });
            countObs.disconnect();
          },
          { threshold: 0.2 }
        );
        countObs.observe(impactGrid);
      }
    } else {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    }
  }

  /* -------------------- BOOTSTRAP -------------------- */
  function init() {
    initThemeToggle();
    initPortraitSlot();
    renderHeroAndProfile();
    renderImpactSection();
    renderExperienceSection();
    renderIpPortfolio();
    initIpControls();
    renderAiSelector();
    renderAiStudio();
    renderCognitiveGym();
    renderProgrammes();
    initProgControls();
    renderThoughtLeadership();
    renderFutureAndVision();
    initInquiryAndCv();
    initMaritimeCanvas();
    initInteractions();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
