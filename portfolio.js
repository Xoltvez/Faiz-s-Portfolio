import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projectsData } from "./data.js";
import {
  initI18n,
  getSavedLanguage,
  translations,
  getProjectRole,
  getProjectDate,
} from "./i18n.js";
import {
  getMatteColor,
  initThemeToggle,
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
  initThemeToggle();
  const lenis = initSmoothScroll();
  initMagneticButtons();
  initNavigationDrawer(lenis, { triggerOffset: 140 });
  initLocalTimeClock();
  bindTransitionLinks();
  runWorkShowreelIntro(lenis);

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

    // 1. List HTML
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

    // 2. Grid HTML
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

  // Entry Sequence: Smooth sequential per-letter CSS bouncy "• Work" while video buffers -> smooth dissolve into Showreel
  if (screen) {
    gsap.set(screen, { y: "0%", opacity: 1 });
  }

  let bounceChars = [];

  if (wordsWrap) {
    const labelSpan = wordsWrap.querySelector('span[data-i18n="nav.work"]');
    if (labelSpan) {
      const wordText = (labelSpan.textContent || "Work").trim();
      labelSpan.innerHTML = Array.from(wordText)
        .map(
          (ch, idx) =>
            `<span class="work-bounce-char" style="--char-i:${idx}">${ch === " " ? "&nbsp;" : ch}</span>`
        )
        .join("");
      bounceChars = Array.from(labelSpan.querySelectorAll(".work-bounce-char"));
    }

    wordsWrap.classList.add("is-bouncing");
    gsap.fromTo(
      wordsWrap,
      { opacity: 0 },
      { opacity: 1, duration: 0.28, ease: "power2.out" }
    );
  }

  // Wait for both minimum bounce showcase (1.65s so user clearly sees smooth per-letter bounce) AND video ready
  const minShowcasePromise = new Promise((res) => setTimeout(res, 1650));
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

    const revealTl = gsap.timeline();

    // Smoothly stop CSS bounce and glide letters out sequentially
    if (wordsWrap) {
      wordsWrap.classList.remove("is-bouncing");
    }
    if (bounceChars.length) {
      bounceChars.forEach((ch) => {
        ch.style.animation = "none";
      });
      revealTl.to(bounceChars, {
        y: -18,
        opacity: 0,
        duration: 0.34,
        stagger: 0.04,
        ease: "power2.in",
      });
    }
    if (wordsWrap) {
      revealTl.to(
        wordsWrap,
        {
          opacity: 0,
          duration: 0.26,
          ease: "power2.in",
        },
        bounceChars.length ? "-=0.2" : 0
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
