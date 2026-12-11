import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projectsData } from "./data.js";
import {
  initI18n,
  getSavedLanguage,
  translations,
  getProjectRole,
  getProjectDate,
  getProjectDescription,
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

gsap.registerPlugin(ScrollTrigger);

document.addEventListener("DOMContentLoaded", () => {
  initI18n();
  const lenis = initSmoothScroll();
  initMagneticButtons();
  initNavigationDrawer(lenis, { triggerOffset: 140 });
  initLocalTimeClock();
  bindTransitionLinks();
  runWorkShowreelIntro(lenis);

  const hoverPreview = createProjectHoverPreview();
  const museumView = document.getElementById("work-museum-view");
  const museumStage = document.getElementById("museum-stage");
  const museumRotunda = document.getElementById("museum-rotunda");
  const museumCamera = document.getElementById("museum-camera");
  const museumWallRibs = document.getElementById("museum-wall-ribs");
  const museumFloorPlane = document.getElementById("museum-floor-plane");
  const museumDots = document.getElementById("museum-dots");
  const museumCounter = document.getElementById("museum-counter");
  const museumScrollHint = document.getElementById("museum-scroll-hint");
  const museumProgressFill = document.getElementById("museum-progress-fill");
  const museumActiveNum = document.getElementById("museum-active-num");
  const museumActiveRole = document.getElementById("museum-active-role");
  const museumActiveYear = document.getElementById("museum-active-year");
  const museumActiveTitle = document.getElementById("museum-active-title");
  const museumActiveDesc = document.getElementById("museum-active-desc");
  const museumOpenLink = document.getElementById("museum-open-link");
  const museumPrevBtn = document.getElementById("museum-prev");
  const museumNextBtn = document.getElementById("museum-next");

  const listView = document.getElementById("work-list-view");
  const gridView = document.getElementById("work-grid-view");
  const listBody = document.getElementById("work-list-body");
  const tilesGrid = document.getElementById("work-tiles-grid");

  let activeFilter = "all";
  let activeView = "museum";
  let currentFiltered = [];
  let museumTrigger = null;
  let currentProgressFloat = 0;
  let activeExhibitIndex = 0;
  let exhibitNodes = [];
  let dotNodes = [];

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

  // Subtle 3D Mouse Head-Turn Camera Parallax Inside Museum
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  if (museumStage && museumCamera && !isTouch) {
    const rotYTo = gsap.quickTo(museumCamera, "rotationY", { duration: 0.9, ease: "power3.out" });
    const rotXTo = gsap.quickTo(museumCamera, "rotationX", { duration: 0.9, ease: "power3.out" });

    museumStage.addEventListener("mousemove", (e) => {
      const rect = museumStage.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      rotYTo(nx * 5.5);
      rotXTo(-ny * 3.5);
    });

    museumStage.addEventListener("mouseleave", () => {
      rotYTo(0);
      rotXTo(0);
    });
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function updateMuseumHUD(idx, progressRatio) {
    const total = currentFiltered.length;
    if (!total) return;
    const clampedIdx = Math.max(0, Math.min(total - 1, idx));
    const project = currentFiltered[clampedIdx];
    const lang = getSavedLanguage();
    const dict = translations[lang] || translations.en;
    const exhibitWord = dict.portfolio_page?.museum_exhibit || "EXHIBIT";

    if (museumCounter) {
      museumCounter.textContent = `${pad2(clampedIdx + 1)} / ${pad2(total)}`;
    }
    if (museumProgressFill) {
      museumProgressFill.style.width = `${(progressRatio * 100).toFixed(2)}%`;
    }
    if (museumScrollHint) {
      museumScrollHint.classList.toggle("is-dimmed", progressRatio > 0.06);
    }

    if (activeExhibitIndex !== clampedIdx || !museumActiveTitle?.dataset.bound) {
      activeExhibitIndex = clampedIdx;
      if (museumActiveNum) museumActiveNum.textContent = `${exhibitWord} ${pad2(clampedIdx + 1)}`;
      if (museumActiveRole) museumActiveRole.textContent = getProjectRole(project, lang);
      if (museumActiveYear) museumActiveYear.textContent = getProjectDate(project, lang);
      if (museumActiveTitle) {
        museumActiveTitle.textContent = project.title;
        museumActiveTitle.dataset.bound = "1";
      }
      if (museumActiveDesc) {
        museumActiveDesc.textContent = getProjectDescription(project, lang);
      }
      if (museumOpenLink) {
        museumOpenLink.setAttribute("href", `/portfolio/${project.slug}`);
        museumOpenLink.setAttribute("data-transition-label", project.title);
      }
      dotNodes.forEach((dot, i) => {
        dot.classList.toggle("active", i === clampedIdx);
        dot.setAttribute("aria-selected", i === clampedIdx ? "true" : "false");
      });
    }
  }

  /**
   * Core 3D Curved Museum Layout Engine
   * Exhibits sweep smoothly around the visitor in a concave architectural rotunda
   * from RIGHT (+X, angled inward) -> CENTER (hero spotlight) -> LEFT (-X, curving past)
   */
  function layoutMuseumRotunda(progressFloat) {
    currentProgressFloat = progressFloat;
    const total = exhibitNodes.length;
    if (!total) return;

    const vw = window.innerWidth;
    const isMobile = vw <= 768;
    const radius = isMobile
      ? Math.max(vw * 1.18, 430)
      : Math.min(Math.max(vw * 0.72, 760), 1160);
    const stepDeg = isMobile ? 35 : 29;
    const stepRad = (stepDeg * Math.PI) / 180;
    const maxVisibleDelta = isMobile ? 2.1 : 2.65;

    // Parallax architectural gallery wall seams & 3D perspective floor
    if (museumWallRibs) {
      museumWallRibs.style.backgroundPosition = `${(-progressFloat * 140).toFixed(1)}px 0`;
    }
    if (museumFloorPlane) {
      museumFloorPlane.style.backgroundPosition = `${(-progressFloat * 165).toFixed(1)}px 0`;
    }

    for (let i = 0; i < total; i++) {
      const el = exhibitNodes[i];
      const delta = i - progressFloat; // >0 = Right, 0 = Center, <0 = Left
      const absDelta = Math.abs(delta);

      if (absDelta > maxVisibleDelta) {
        el.style.opacity = "0";
        el.style.visibility = "hidden";
        el.style.pointerEvents = "none";
        el.classList.remove("is-focused");
        continue;
      }

      const theta = delta * stepRad;
      // Right-to-left curved semicircular museum trajectory
      const x = Math.sin(theta) * radius;
      // Concave gallery curve: center stands proud in spotlight (+75px), flanks sweep around in 3D depth
      const z = 75 - (1 - Math.cos(theta)) * (radius * 0.44);
      // Negative rotateY on right (+delta) angles artwork inward toward the viewer like a real rotunda wall
      const rotY = -delta * stepDeg * 1.16;
      const yOffset = Math.pow(absDelta, 1.35) * (isMobile ? 10 : 14);
      const scale = Math.max(0.76, 1 - absDelta * 0.085);
      const opacity = Math.max(0, 1 - Math.pow(absDelta / maxVisibleDelta, 1.75));
      const zIndex = Math.round(50 - absDelta * 10);

      el.style.visibility = "visible";
      el.style.pointerEvents = absDelta < 1.65 ? "auto" : "none";
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = String(zIndex);
      el.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${yOffset.toFixed(
        1
      )}px), ${z.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      el.classList.toggle("is-focused", absDelta < 0.36);
    }

    const nearest = Math.round(progressFloat);
    const ratio = total > 1 ? progressFloat / (total - 1) : 1;
    updateMuseumHUD(nearest, ratio);
  }

  function scrollToExhibit(targetIndex) {
    const total = currentFiltered.length;
    if (!total) return;
    const clamped = Math.max(0, Math.min(total - 1, targetIndex));

    if (museumTrigger && total > 1) {
      const ratio = clamped / (total - 1);
      const targetScroll = museumTrigger.start + ratio * (museumTrigger.end - museumTrigger.start);
      lenis.scrollTo(targetScroll, { duration: 1.05 });
    } else {
      layoutMuseumRotunda(clamped);
    }
  }

  function destroyMuseumTrigger() {
    if (museumTrigger) {
      museumTrigger.kill();
      museumTrigger = null;
    }
  }

  function buildMuseumGallery(filtered, lang) {
    destroyMuseumTrigger();
    if (!museumRotunda || !museumStage) return;

    const total = filtered.length;
    museumRotunda.innerHTML = filtered
      .map((project, idx) => {
        const role = getProjectRole(project, lang);
        const matte = getMatteColor(idx);
        return `
          <a
            href="/portfolio/${project.slug}"
            class="museum-exhibit transition-link"
            data-exhibit-index="${idx}"
            data-transition-label="${project.title}"
          >
            <div class="museum-exhibit-frame">
              <div class="museum-artwork-box" style="background-color: ${matte};">
                <img src="${project.image}" alt="${project.title}" loading="${idx < 3 ? "eager" : "lazy"}" />
              </div>
              <div class="museum-plaque">
                <div class="museum-plaque-left">
                  <span class="museum-plaque-num">${pad2(idx + 1)}</span>
                  <span class="museum-plaque-title">${project.title}</span>
                </div>
                <span class="museum-plaque-role">${role}</span>
              </div>
            </div>
            <div class="museum-floor-shadow" aria-hidden="true"></div>
          </a>
        `;
      })
      .join("");

    exhibitNodes = Array.from(museumRotunda.querySelectorAll(".museum-exhibit"));

    // Build compass dots
    if (museumDots) {
      museumDots.innerHTML = filtered
        .map(
          (p, idx) =>
            `<button type="button" class="museum-dot${idx === 0 ? " active" : ""}" data-dot-index="${idx}" aria-label="${p.title}" title="${p.title}"></button>`
        )
        .join("");
      dotNodes = Array.from(museumDots.querySelectorAll(".museum-dot"));
      dotNodes.forEach((dot) => {
        dot.addEventListener("click", () => {
          const targetIdx = parseInt(dot.dataset.dotIndex || "0", 10);
          scrollToExhibit(targetIdx);
        });
      });
    }

    // Intercept side exhibit clicks to glide camera to center; focused exhibit opens case study!
    exhibitNodes.forEach((node) => {
      node.addEventListener("click", (e) => {
        const idx = parseInt(node.dataset.exhibitIndex || "0", 10);
        if (Math.abs(idx - currentProgressFloat) > 0.38) {
          e.preventDefault();
          e.stopImmediatePropagation();
          scrollToExhibit(idx);
        }
      });
    });

    bindTransitionLinks(museumRotunda);
    hoverPreview.bindTiles(museumRotunda);

    // Reset HUD binding so title/role/desc always refresh on filter/lang change
    if (museumActiveTitle) delete museumActiveTitle.dataset.bound;

    // Initial placement at Exhibit 0 (first project center, others curving on the right)
    layoutMuseumRotunda(0);

    if (activeView === "museum" && total > 1) {
      museumTrigger = ScrollTrigger.create({
        trigger: museumStage,
        start: "top top",
        end: () => `+=${(total - 1) * (window.innerWidth <= 768 ? 360 : 480)}`,
        pin: true,
        pinSpacing: true,
        scrub: 0.75,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          layoutMuseumRotunda(self.progress * (total - 1));
        },
      });
    }
  }

  // Prev / Next step buttons & keyboard navigation
  if (museumPrevBtn) {
    museumPrevBtn.addEventListener("click", () => {
      scrollToExhibit(Math.round(currentProgressFloat) - 1);
    });
  }
  if (museumNextBtn) {
    museumNextBtn.addEventListener("click", () => {
      scrollToExhibit(Math.round(currentProgressFloat) + 1);
    });
  }
  document.addEventListener("keydown", (e) => {
    if (activeView !== "museum") return;
    if (e.key === "ArrowRight") {
      scrollToExhibit(Math.round(currentProgressFloat) + 1);
    } else if (e.key === "ArrowLeft") {
      scrollToExhibit(Math.round(currentProgressFloat) - 1);
    }
  });

  window.addEventListener("resize", () => {
    if (activeView === "museum") {
      layoutMuseumRotunda(currentProgressFloat);
    }
  });

  function renderCatalog(lang = getSavedLanguage()) {
    const filtered = projectsData.filter(
      (p) => activeFilter === "all" || getCategory(p) === activeFilter
    );
    currentFiltered = filtered;

    // 1. 3D Museum Gallery
    if (activeView === "museum") {
      buildMuseumGallery(filtered, lang);
    } else {
      destroyMuseumTrigger();
    }

    // 2. List HTML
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

    // 3. Grid HTML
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

  // View toggle buttons (3D Museum vs List vs Grid)
  const viewBtns = document.querySelectorAll("#portfolio-views .btn");
  viewBtns.forEach((btnWrap) => {
    btnWrap.addEventListener("click", () => {
      viewBtns.forEach((b) => b.classList.remove("active"));
      btnWrap.classList.add("active");
      activeView = btnWrap.getAttribute("data-view") || "museum";

      if (museumView) museumView.style.display = activeView === "museum" ? "block" : "none";
      if (listView) listView.style.display = activeView === "list" ? "block" : "none";
      if (gridView) gridView.style.display = activeView === "grid" ? "block" : "none";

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

/**
 * Smooth Work Page Entry:
 * 1) "• Work" fades in and smoothly fades out
 * 2) Full-viewport Showreel video smoothly fades/scales in & auto-plays
 * 3) On video end (or Skip / Escape), curved exit reveals the 3D Portfolio page
 */
function runWorkShowreelIntro(lenis) {
  const screen = document.getElementById("loading-screen");
  const wordsWrap = document.getElementById("loading-words");
  const overlay = document.getElementById("work-showreel-overlay");
  const video = document.getElementById("work-showreel-video");
  const controls = document.getElementById("work-showreel-controls");
  const muteBtn = document.getElementById("showreel-mute-btn");
  const muteLabel = document.getElementById("showreel-mute-label");
  const skipBtn = document.getElementById("showreel-skip-btn");
  const progressFill = document.getElementById("showreel-progress-fill");
  const bottomCurve = overlay ? overlay.querySelector(".rounded-div-wrap.bottom") : null;

  if (!overlay || !video) {
    runSubpageEntryCurtain(lenis);
    return;
  }

  let hasExited = false;
  let browserForcedMute = false;
  const userPrefersMuted = localStorage.getItem("showreel_muted") === "1";
  if (lenis) lenis.stop();
  document.documentElement.classList.add("is-loading");
  document.body.classList.add("is-loading");

  const syncMuteUI = () => {
    if (!muteBtn) return;
    const iconMuted = muteBtn.querySelector(".icon-muted");
    const iconUnmuted = muteBtn.querySelector(".icon-unmuted");
    const lang = getSavedLanguage();
    const dict = translations[lang] || translations.en;
    if (video.muted) {
      if (iconMuted) iconMuted.style.display = "block";
      if (iconUnmuted) iconUnmuted.style.display = "none";
      if (muteLabel) muteLabel.textContent = dict.portfolio_page?.showreel_sound_off || "Sound Off";
    } else {
      if (iconMuted) iconMuted.style.display = "none";
      if (iconUnmuted) iconUnmuted.style.display = "block";
      if (muteLabel) muteLabel.textContent = dict.portfolio_page?.showreel_sound_on || "Sound On";
    }
  };

  const unlockAudioOnFirstGesture = (e) => {
    if (hasExited || !browserForcedMute) return;
    if (e.target && (muteBtn?.contains(e.target) || skipBtn?.contains(e.target))) return;
    browserForcedMute = false;
    video.muted = false;
    video.volume = 0;
    video.play().catch(() => {});
    gsap.to(video, { volume: 0.85, duration: 0.4, ease: "power2.out" });
    syncMuteUI();
    cleanupGestureUnlock();
  };

  const cleanupGestureUnlock = () => {
    window.removeEventListener("pointerdown", unlockAudioOnFirstGesture, true);
    window.removeEventListener("keydown", unlockAudioOnFirstGesture, true);
  };

  const startPlayback = async () => {
    video.currentTime = 0;
    if (userPrefersMuted) {
      video.muted = true;
      try {
        await video.play();
      } catch {}
      syncMuteUI();
      return;
    }

    try {
      video.muted = false;
      video.volume = 0.85;
      await video.play();
      browserForcedMute = false;
    } catch {
      // Modern browser autoplay policy blocks unmuted play on fresh F5 refresh without user gesture
      // Start muted so video never stalls, and auto-unmute smoothly on the first tap/click/key anywhere!
      browserForcedMute = true;
      video.muted = true;
      try {
        await video.play();
      } catch {}
      window.addEventListener("pointerdown", unlockAudioOnFirstGesture, true);
      window.addEventListener("keydown", unlockAudioOnFirstGesture, true);
    }
    syncMuteUI();
  };

  const exitToPortfolio = () => {
    if (hasExited) return;
    hasExited = true;
    cleanupGestureUnlock();

    const onceIns = document.querySelectorAll(".once-in");
    const exitTl = gsap.timeline({
      onComplete: () => {
        try {
          video.pause();
        } catch {}
        overlay.classList.add("is-hidden");
        document.documentElement.classList.remove("page-entering", "skip-preloader", "is-loading");
        document.body.classList.remove("is-loading");
        if (lenis) lenis.start();
        ScrollTrigger.refresh();
      },
    });

    if (controls) {
      exitTl.to(controls, { opacity: 0, y: 12, duration: 0.25, ease: "power2.in" }, 0);
    }

    // Gentle volume fade out if unmuted
    if (!video.muted && video.volume > 0) {
      exitTl.to(video, { volume: 0, duration: 0.45, ease: "power2.out" }, 0);
    }

    exitTl.to(
      overlay,
      {
        y: "-120%",
        duration: 0.9,
        ease: "power4.inOut",
      },
      0.08
    );

    if (bottomCurve) {
      exitTl.to(
        bottomCurve,
        {
          height: "0vh",
          duration: 0.9,
          ease: "power4.inOut",
        },
        0.08
      );
    }

    if (onceIns.length) {
      exitTl.fromTo(
        onceIns,
        { y: 55, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.0,
          stagger: 0.06,
          ease: "expo.out",
          clearProps: "transform",
        },
        "-=0.52"
      );
    }
  };

  // Interactive Controls
  if (muteBtn) {
    muteBtn.addEventListener("click", () => {
      browserForcedMute = false;
      cleanupGestureUnlock();
      video.muted = !video.muted;
      localStorage.setItem("showreel_muted", video.muted ? "1" : "0");
      if (!video.muted) {
        video.volume = 0.85;
        video.play().catch(() => {});
      }
      syncMuteUI();
    });
  }
  if (skipBtn) {
    skipBtn.addEventListener("click", exitToPortfolio);
  }
  video.addEventListener("ended", exitToPortfolio);
  video.addEventListener("error", exitToPortfolio);
  video.addEventListener("timeupdate", () => {
    if (progressFill && video.duration) {
      progressFill.style.width = `${Math.min(100, (video.currentTime / video.duration) * 100).toFixed(2)}%`;
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !hasExited) {
      exitToPortfolio();
    }
  });

  // Entry Sequence: Smooth sequential per-letter bouncy "• Work" while video buffers -> smooth dissolve into Showreel
  if (screen) {
    gsap.set(screen, { y: "0%", opacity: 1 });
  }

  let bounceTl = null;
  let dotTween = null;
  let bounceChars = [];

  if (wordsWrap) {
    const labelSpan = wordsWrap.querySelector('span[data-i18n="nav.work"]');
    const dotEl = wordsWrap.querySelector(".dot");
    if (labelSpan) {
      const wordText = (labelSpan.textContent || "Work").trim();
      labelSpan.innerHTML = Array.from(wordText)
        .map((ch) => `<span class="work-bounce-char">${ch === " " ? "&nbsp;" : ch}</span>`)
        .join("");
      bounceChars = Array.from(labelSpan.querySelectorAll(".work-bounce-char"));
    }

    gsap.fromTo(
      wordsWrap,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.32, ease: "power2.out" }
    );

    if (bounceChars.length) {
      bounceTl = gsap.timeline({ repeat: -1, repeatDelay: 0.22, delay: 0.14 });
      bounceTl.to(bounceChars, {
        keyframes: [
          { y: -18, scaleY: 1.08, scaleX: 0.96, duration: 0.28, ease: "power2.out" },
          { y: 3, scaleY: 0.94, scaleX: 1.04, duration: 0.23, ease: "power2.in" },
          { y: -4, scaleY: 1.02, scaleX: 0.99, duration: 0.15, ease: "power1.out" },
          { y: 0, scaleY: 1, scaleX: 1, duration: 0.18, ease: "power2.out" },
        ],
        stagger: 0.085,
      });
    }

    if (dotEl) {
      dotTween = gsap.to(dotEl, {
        scale: 1.35,
        opacity: 0.65,
        duration: 0.55,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      });
    }
  }

  // Wait for both minimum bounce showcase (1.15s) AND video ready to play smoothly (max 5s safety)
  const minShowcasePromise = new Promise((res) => setTimeout(res, 1150));
  const videoReadyPromise = new Promise((res) => {
    if (video.readyState >= 3) {
      res();
      return;
    }
    let resolved = false;
    const done = () => {
      if (resolved) return;
      resolved = true;
      video.removeEventListener("canplay", done);
      video.removeEventListener("canplaythrough", done);
      video.removeEventListener("loadeddata", done);
      res();
    };
    video.addEventListener("canplay", done, { once: true });
    video.addEventListener("canplaythrough", done, { once: true });
    video.addEventListener("loadeddata", done, { once: true });
    setTimeout(done, 5000);
  });

  Promise.all([minShowcasePromise, videoReadyPromise]).then(() => {
    if (hasExited) return;

    if (bounceTl) bounceTl.kill();
    if (dotTween) dotTween.kill();

    const revealTl = gsap.timeline();

    // Smooth staggered exit of bouncy letters + dot
    if (bounceChars.length) {
      revealTl.to(bounceChars, {
        y: -18,
        scaleY: 1,
        scaleX: 1,
        opacity: 0,
        duration: 0.36,
        stagger: 0.04,
        ease: "power2.in",
      });
    }
    if (wordsWrap) {
      revealTl.to(
        wordsWrap,
        {
          opacity: 0,
          duration: 0.28,
          ease: "power2.in",
        },
        bounceChars.length ? "-=0.22" : 0
      );
    }

    // Trigger video playback right as "• Work" completes fade out
    revealTl.add(() => {
      startPlayback();
    });

    // Smoothly crossfade dark curtain away while video glides & fades in smoothly
    if (screen) {
      const screenBottomCurve = screen.querySelector(".rounded-div-wrap.bottom");
      if (screenBottomCurve) gsap.set(screenBottomCurve, { height: "0vh" });
      revealTl.to(
        screen,
        {
          opacity: 0,
          duration: 0.65,
          ease: "power2.inOut",
          onComplete: () => {
            gsap.set(screen, { y: "-125%", opacity: 1 });
          },
        },
        "+=0.02"
      );
    }

    revealTl.to(
      video,
      {
        opacity: 1,
        scale: 1,
        duration: 0.95,
        ease: "power3.out",
      },
      "<0.05"
    );

    if (controls) {
      revealTl.to(
        controls,
        {
          opacity: 1,
          y: 0,
          duration: 0.65,
          ease: "power3.out",
        },
        "-=0.45"
      );
    }
  });
}
