import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projectsData } from "./data.js";
import {
  initI18n,
  getSavedLanguage,
  getProjectRole,
  getProjectDate,
} from "./i18n.js";
import {
  getMatteColor,
  initSmoothScroll,
  initMagneticButtons,
  initNavigationDrawer,
  bindTransitionLinks,
  runSubpageEntryCurtain,
  initLocalTimeClock,
  initFooterCurvedReveal,
  createProjectHoverPreview,
  bindBidirectionalReveals,
  initPageScrollReveals,
} from "./core.js";

document.addEventListener("DOMContentLoaded", () => {
  initI18n();
  const lenis = initSmoothScroll();
  initMagneticButtons();
  initNavigationDrawer(lenis, { triggerOffset: 140 });
  initLocalTimeClock();
  bindTransitionLinks();
  runSubpageEntryCurtain(lenis);

  const hoverPreview = createProjectHoverPreview();
  const listView = document.getElementById("work-list-view");
  const gridView = document.getElementById("work-grid-view");
  const listBody = document.getElementById("work-list-body");
  const tilesGrid = document.getElementById("work-tiles-grid");

  let activeFilter = "all";
  let activeView = "list";

  function getCategory(project) {
    const r = project.role.toLowerCase();
    if (r.includes("ui") || r.includes("ux")) return "ui-ux";
    if (r.includes("design") || r.includes("graphic") || r.includes("multimedia")) return "design";
    return "development";
  }

  // Populate filter counts
  const counts = { "ui-ux": 0, design: 0, development: 0 };
  projectsData.forEach((p) => {
    counts[getCategory(p)]++;
  });
  Object.entries(counts).forEach(([key, val]) => {
    const el = document.querySelector(`[data-count="${key}"]`);
    if (el) el.textContent = String(val);
  });

  function renderCatalog(lang = getSavedLanguage()) {
    const filtered = projectsData.filter(
      (p) => activeFilter === "all" || getCategory(p) === activeFilter
    );

    // List HTML
    if (listBody) {
      listBody.innerHTML = filtered
        .map((project, idx) => {
          const role = getProjectRole(project, lang);
          const date = getProjectDate(project, lang);
          const matte = getMatteColor(idx);
          return `
            <li class="work-row-item">
              <a
                href="/portfolio/${project.slug}"
                class="work-row-link transition-link"
                data-preview-index="${idx}"
                data-transition-label="${project.title}"
              >
                <div class="work-row-mobile-thumb" style="background-color: ${matte};">
                  <img src="${project.image}" alt="${project.title}" loading="lazy" />
                </div>
                <h4 class="work-row-title">${project.title}</h4>
                <span class="work-row-role">${role}</span>
                <span class="work-row-year">${date}</span>
              </a>
            </li>
          `;
        })
        .join("");

      hoverPreview.populate(filtered);
      hoverPreview.bindRows(listBody);
      bindTransitionLinks(listBody);
      if (activeView === "list") {
        bindBidirectionalReveals(listBody.querySelectorAll(".work-row-item"), {
          yDown: 36,
          yUp: -28,
          duration: 0.78,
          staggerStep: 0.03,
        });
      }
    }

    // Grid HTML
    if (tilesGrid) {
      tilesGrid.innerHTML = filtered
        .map((project, idx) => {
          const role = getProjectRole(project, lang);
          const date = getProjectDate(project, lang);
          const matte = getMatteColor(idx);
          return `
            <a
              href="/portfolio/${project.slug}"
              class="work-tile-card transition-link"
              data-transition-label="${project.title}"
            >
              <div class="work-tile-thumb-wrap" style="background-color: ${matte};">
                <img src="${project.image}" alt="${project.title}" loading="lazy" />
              </div>
              <h4 class="work-tile-title">${project.title}</h4>
              <div class="work-tile-meta">
                <span>${role}</span>
                <span>${date}</span>
              </div>
            </a>
          `;
        })
        .join("");

      hoverPreview.bindTiles(tilesGrid);
      bindTransitionLinks(tilesGrid);
      if (activeView === "grid") {
        bindBidirectionalReveals(tilesGrid.querySelectorAll(".work-tile-card"), {
          yDown: 40,
          yUp: -30,
          duration: 0.8,
          staggerStep: 0.04,
        });
      }
    }

    ScrollTrigger.refresh();
  }

  // Filter buttons
  const filterBtns = document.querySelectorAll("#portfolio-filters .btn");
  filterBtns.forEach((btnWrap) => {
    btnWrap.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btnWrap.classList.add("active");
      activeFilter = btnWrap.getAttribute("data-filter") || "all";
      renderCatalog();
    });
  });

  // View toggle buttons (List vs Grid)
  const viewBtns = document.querySelectorAll("#portfolio-views .btn");
  viewBtns.forEach((btnWrap) => {
    btnWrap.addEventListener("click", () => {
      viewBtns.forEach((b) => b.classList.remove("active"));
      btnWrap.classList.add("active");
      activeView = btnWrap.getAttribute("data-view") || "list";

      if (listView && gridView) {
        if (activeView === "grid") {
          listView.style.display = "none";
          gridView.style.display = "block";
        } else {
          listView.style.display = "block";
          gridView.style.display = "none";
        }
      }
      hoverPreview.hideModal();
      renderCatalog();
      ScrollTrigger.refresh();
    });
  });

  renderCatalog(getSavedLanguage());
  window.addEventListener("languageChanged", (e) => {
    renderCatalog(e.detail?.lang || getSavedLanguage());
  });

  initFooterCurvedReveal();
  initPageScrollReveals();
});
