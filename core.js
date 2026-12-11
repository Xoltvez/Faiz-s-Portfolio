import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Theme-aware matte background for every project card & hover preview
export const PROJECT_CARD_BG = "var(--color-card-matte)";

export function getMatteColor() {
  return PROJECT_CARD_BG;
}

const THEME_STORAGE_KEY = "faiz-theme";

export function getSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {}
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function updateThemeToggleButtons(theme) {
  const isDark = theme === "dark";
  const lang = document.documentElement.lang === "id" ? "id" : "en";
  const label = isDark
    ? lang === "id"
      ? "Ganti ke mode terang"
      : "Switch to light mode"
    : lang === "id"
      ? "Ganti ke mode gelap"
      : "Switch to dark mode";

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(isDark));
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
  });
}

export function applyTheme(theme, { animate = false } = {}) {
  const next = theme === "dark" ? "dark" : "light";
  const root = document.documentElement;

  if (animate) {
    root.classList.add("theme-transitioning");
    window.clearTimeout(window.__themeTransitionTimer);
    window.__themeTransitionTimer = window.setTimeout(() => {
      root.classList.remove("theme-transitioning");
    }, 380);
  }

  root.setAttribute("data-theme", next);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {}
  updateThemeToggleButtons(next);
  window.dispatchEvent(new CustomEvent("themeChanged", { detail: { theme: next } }));
}

let activeThemeTransition = null;

function runCircularThemeTransition(nextTheme, triggerEl) {
  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Compute exact center of the circular toggle button (fallback to top-right if missing)
  let x = window.innerWidth - 48;
  let y = 40;
  if (triggerEl && typeof triggerEl.getBoundingClientRect === "function") {
    const rect = triggerEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }
  }

  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  // Primary path: buttery 60fps native View Transition circular clip-path reveal
  if (!prefersReduced && typeof document.startViewTransition === "function") {
    if (activeThemeTransition) {
      try { activeThemeTransition.skipTransition(); } catch {}
    }

    const root = document.documentElement;
    root.classList.remove("theme-transitioning");
    root.classList.add("is-theme-switching");

    // Pause continuous GSAP marquees during the 620ms wipe so GPU & main thread stay 100% dedicated to the circle
    gsap.globalTimeline.pause();

    const transition = document.startViewTransition(() => {
      // Ultra-minimal synchronous DOM flip so snapshot capture takes < 2ms
      root.setAttribute("data-theme", nextTheme);
    });
    activeThemeTransition = transition;

    transition.ready
      .then(() => {
        // Start the GPU compositor animation FIRST (zero forced reflow before clip-path starts!)
        const anim = document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${maxRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 620,
            easing: "cubic-bezier(0.32, 0.72, 0, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
        return anim.finished.catch(() => {});
      })
      .catch(() => {
        applyTheme(nextTheme, { animate: false });
      });

    transition.finished.finally(() => {
      if (activeThemeTransition === transition) {
        activeThemeTransition = null;
        root.classList.remove("is-theme-switching");
        try { localStorage.setItem(THEME_STORAGE_KEY, nextTheme); } catch {}
        updateThemeToggleButtons(nextTheme);
        window.dispatchEvent(new CustomEvent("themeChanged", { detail: { theme: nextTheme } }));
        gsap.globalTimeline.resume();
      }
    });
    return;
  }

  // Fallback for browsers without View Transitions API: expanding circular veil
  if (!prefersReduced) {
    const veil = document.createElement("div");
    veil.className = "theme-ripple-fallback";
    veil.style.left = `${x}px`;
    veil.style.top = `${y}px`;
    veil.style.backgroundColor = nextTheme === "dark" ? "#0a0a0c" : "#ffffff";
    document.body.appendChild(veil);

    const targetScale = (maxRadius * 2.1) / 20;
    const anim = veil.animate(
      [
        { transform: "translate(-50%, -50%) scale(0)", opacity: 0.96 },
        { transform: `translate(-50%, -50%) scale(${targetScale})`, opacity: 0.96, offset: 0.72 },
        { transform: `translate(-50%, -50%) scale(${targetScale})`, opacity: 0 },
      ],
      { duration: 600, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "forwards" }
    );

    window.setTimeout(() => applyTheme(nextTheme, { animate: false }), 260);
    anim.onfinish = () => veil.remove();
    return;
  }

  applyTheme(nextTheme, { animate: false });
}

export function initThemeToggle() {
  const initial = getSavedTheme();
  applyTheme(initial, { animate: false });

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    if (btn.dataset.themeBound === "true") return;
    btn.dataset.themeBound = "true";
    btn.addEventListener("click", () => {
      const current = getSavedTheme();
      const next = current === "dark" ? "light" : "dark";
      runCircularThemeTransition(next, btn);
    });
  });

  window.addEventListener("languageChanged", () => {
    updateThemeToggleButtons(getSavedTheme());
  });
}

/**
 * Initialize Lenis smooth scroll synced with GSAP ScrollTrigger
 */
export function initSmoothScroll() {
  const lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.5,
  });

  lenis.on("scroll", ScrollTrigger.update);

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  // Smooth anchor scrolling for same-page #links
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const targetId = anchor.getAttribute("href");
      if (!targetId || targetId === "#") return;
      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        closeNavDrawer(lenis);
        lenis.scrollTo(target, { offset: 0, duration: 1.3 });
      }
    });
  });

  return lenis;
}

/**
 * Dual-Layer Magnetic Buttons + Liquid Fill Wave (.magnetic)
 */
export function initMagneticButtons(root = document) {
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  const magnets = root.querySelectorAll(".magnetic");

  magnets.forEach((magnet) => {
    if (magnet.dataset.magneticBound === "true") return;
    magnet.dataset.magneticBound = "true";

    const btnFill = magnet.querySelector(".btn-fill");
    const btnText = magnet.querySelector(".btn-text");
    const strength = parseFloat(magnet.dataset.strength || "35");
    const strengthText = parseFloat(magnet.dataset.strengthText || String(strength * 0.5));

    if (!isTouch) {
      magnet.addEventListener("mousemove", (e) => {
        const rect = magnet.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width - 0.5;
        const relY = (e.clientY - rect.top) / rect.height - 0.5;

        gsap.to(magnet, {
          x: relX * strength,
          y: relY * strength,
          duration: 0.9,
          ease: "power4.out",
          overwrite: "auto",
        });

        if (btnText) {
          gsap.to(btnText, {
            x: relX * strengthText,
            y: relY * strengthText,
            duration: 0.9,
            ease: "power4.out",
            overwrite: "auto",
          });
        }
      });

      magnet.addEventListener("mouseenter", () => {
        if (btnFill) {
          gsap.killTweensOf(btnFill);
          gsap.fromTo(
            btnFill,
            { y: "76%" },
            { y: "0%", duration: 0.55, ease: "power2.inOut" }
          );
        }
      });

      magnet.addEventListener("mouseleave", () => {
        gsap.to(magnet, {
          x: 0,
          y: 0,
          duration: 1.15,
          ease: "elastic.out(1, 0.3)",
          overwrite: "auto",
        });

        if (btnText) {
          gsap.to(btnText, {
            x: 0,
            y: 0,
            duration: 1.15,
            ease: "elastic.out(1, 0.3)",
            overwrite: "auto",
          });
        }

        if (btnFill) {
          gsap.to(btnFill, {
            y: "-76%",
            duration: 0.55,
            ease: "power2.inOut",
            onComplete: () => {
              gsap.set(btnFill, { y: "76%" });
            },
          });
        }
      });
    }
  });
}

/**
 * Floating Hamburger & Curved Slide-Out Drawer
 */
export function closeNavDrawer(lenis) {
  document.body.classList.remove("nav-active");
  if (lenis) lenis.start();
}

export function initNavigationDrawer(lenis, { triggerOffset = 180 } = {}) {
  const hamburger = document.getElementById("btn-hamburger");
  const backdrop = document.getElementById("fixed-nav-back");
  const mobileTrigger = document.getElementById("nav-mobile-trigger");

  const toggleNav = () => {
    const isActive = document.body.classList.toggle("nav-active");
    if (lenis) {
      isActive ? lenis.stop() : lenis.start();
    }
  };

  if (hamburger) {
    hamburger.addEventListener("click", toggleNav);
  }
  if (mobileTrigger) {
    mobileTrigger.addEventListener("click", toggleNav);
  }
  if (backdrop) {
    backdrop.addEventListener("click", () => closeNavDrawer(lenis));
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeNavDrawer(lenis);
    }
  });

  // Show floating hamburger after scrolling past top navbar
  const updateHamburgerVisibility = () => {
    if (!hamburger) return;
    if (window.scrollY > triggerOffset || document.body.classList.contains("nav-active")) {
      hamburger.classList.add("visible");
    } else {
      hamburger.classList.remove("visible");
    }
  };

  window.addEventListener("scroll", updateHamburgerVisibility, { passive: true });
  updateHamburgerVisibility();
}

/**
 * Curved Page Transition Curtain Navigation
 */
export function navigateWithTransition(url, label = "") {
  const screen = document.getElementById("loading-screen");
  const wordsWrap = document.getElementById("loading-words");
  const topCurve = screen ? screen.querySelector(".rounded-div-wrap.top") : null;
  const bottomCurve = screen ? screen.querySelector(".rounded-div-wrap.bottom") : null;

  if (!screen) {
    window.location.href = url;
    return;
  }

  // Show destination page title inside curtain (with smooth per-letter bounce for Work)
  if (wordsWrap && label) {
    const isWorkDest = url.includes("/portfolio") && !url.includes("/portfolio/");
    if (isWorkDest) {
      const charSpans = Array.from(label.trim())
        .map(
          (ch, idx) =>
            `<span class="work-bounce-char" style="--char-i:${idx}">${ch === " " ? "&nbsp;" : ch}</span>`
        )
        .join("");
      wordsWrap.classList.add("is-bouncing");
      wordsWrap.innerHTML = `<h2 class="active"><span class="dot"></span><span>${charSpans}</span></h2>`;
    } else {
      wordsWrap.classList.remove("is-bouncing");
      wordsWrap.innerHTML = `<h2 class="active"><span class="dot"></span><span>${label}</span></h2>`;
    }
  }

  const tl = gsap.timeline({
    onComplete: () => {
      window.location.href = url;
    },
  });

  gsap.set(screen, { y: "100%", top: 0 });
  if (topCurve) gsap.set(topCurve, { height: "10vh" });
  if (bottomCurve) gsap.set(bottomCurve, { height: "0vh" });
  if (wordsWrap) gsap.set(wordsWrap, { opacity: 0, y: 20 });

  tl.to(screen, {
    y: "0%",
    duration: 0.65,
    ease: "power4.inOut",
  });

  if (topCurve) {
    tl.to(
      topCurve,
      {
        height: "0vh",
        duration: 0.65,
        ease: "power4.inOut",
      },
      "<"
    );
  }

  if (wordsWrap && label) {
    tl.to(
      wordsWrap,
      {
        opacity: 1,
        y: 0,
        duration: 0.35,
        ease: "power3.out",
      },
      "-=0.35"
    );
  }
}

/**
 * Reveal page by lifting dark curved curtain upward (used on subpages or ?skip=1)
 */
export function runSubpageEntryCurtain(lenis, onReveal) {
  const screen = document.getElementById("loading-screen");
  const wordsWrap = document.getElementById("loading-words");
  const bottomCurve = screen ? screen.querySelector(".rounded-div-wrap.bottom") : null;

  if (!screen) {
    document.documentElement.classList.remove("page-entering", "skip-preloader");
    if (onReveal) onReveal();
    return;
  }

  if (lenis) lenis.stop();
  gsap.set(screen, { y: "0%" });
  if (bottomCurve) gsap.set(bottomCurve, { height: "10vh" });

  const tl = gsap.timeline({
    onComplete: () => {
      document.documentElement.classList.remove("page-entering", "skip-preloader");
      document.body.classList.remove("is-loading");
      if (lenis) lenis.start();
      ScrollTrigger.refresh();
      if (onReveal) onReveal();
    },
  });

  if (wordsWrap) {
    tl.to(wordsWrap, { opacity: 1, duration: 0.25, ease: "power2.out" });
    tl.to(wordsWrap, { opacity: 0, duration: 0.25, ease: "power2.in", delay: 0.15 });
  }

  tl.to(
    screen,
    {
      y: "-105%",
      duration: 0.8,
      ease: "power4.inOut",
    },
    wordsWrap ? "-=0.1" : "+=0.05"
  );

  if (bottomCurve) {
    tl.to(
      bottomCurve,
      {
        height: "0vh",
        duration: 0.85,
        ease: "power4.inOut",
      },
      "<"
    );
  }

  const onceIns = document.querySelectorAll(".once-in");
  if (onceIns.length) {
    tl.fromTo(
      onceIns,
      { y: 60, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 1.05,
        stagger: 0.06,
        ease: "expo.out",
        clearProps: "transform",
      },
      "-=0.55"
    );
  }
}

/**
 * Bind internal page links (.transition-link) to curved curtain navigation
 */
export function bindTransitionLinks(root = document) {
  root.querySelectorAll("a.transition-link").forEach((link) => {
    if (link.dataset.transitionBound === "true") return;
    link.dataset.transitionBound = "true";

    link.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const href = link.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("http")) {
        return;
      }
      e.preventDefault();
      closeNavDrawer();
      const label = link.getAttribute("data-transition-label") || "";
      navigateWithTransition(href, label);
    });
  });
}

/**
 * Live Ticking Indonesia Local Time (WIB / GMT+7)
 */
export function initLocalTimeClock() {
  const clockEls = document.querySelectorAll("#local-time, .local-time-clock");
  if (!clockEls.length) return;

  const updateClock = () => {
    const now = new Date();
    const formatted = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(now);

    clockEls.forEach((el) => {
      el.textContent = `${formatted} GMT+7`;
    });
  };

  updateClock();
  setInterval(updateClock, 10000);
}

/**
 * Curved White-to-Dark Footer Divider Scrub + CTA Circle Scroll Parallax
 */
export function initFooterCurvedReveal() {
  const roundedWrap = document.querySelector(".footer-rounded-div .rounded-div-wrap");
  const footerTrigger = document.querySelector(".footer-rounded-div");
  const ctaCircle = document.querySelector(".footer-cta-circle");

  if (roundedWrap && footerTrigger) {
    gsap.fromTo(
      roundedWrap,
      { height: "10vh" },
      {
        height: "0vh",
        ease: "none",
        scrollTrigger: {
          trigger: footerTrigger,
          start: "top bottom",
          end: "bottom 25%",
          scrub: true,
        },
      }
    );
  }

  if (ctaCircle && footerTrigger) {
    gsap.fromTo(
      ctaCircle,
      { x: -70 },
      {
        x: 0,
        ease: "none",
        scrollTrigger: {
          trigger: footerTrigger,
          start: "top bottom",
          end: "bottom 20%",
          scrub: true,
        },
      }
    );
  }
}

/**
 * Floating Image Preview Modal + Accent "View" Cursor Badge
 */
export function createProjectHoverPreview() {
  const modal = document.getElementById("mouse-pos-list-image");
  const modalWrap = document.getElementById("float-image-wrap");
  const viewBtn = document.getElementById("mouse-pos-list-btn");

  if (!modal || !viewBtn) {
    return { populate: () => {}, bindRows: () => {}, bindTiles: () => {} };
  }

  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let modalX = mouseX;
  let modalY = mouseY;
  let btnX = mouseX;
  let btnY = mouseY;
  let isHoveringRow = false;
  let isHoveringTile = false;

  if (!isTouch) {
    window.addEventListener(
      "mousemove",
      (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
      },
      { passive: true }
    );

    const tick = () => {
      modalX += (mouseX - modalX) * 0.11;
      modalY += (mouseY - modalY) * 0.11;
      btnX += (mouseX - btnX) * 0.18;
      btnY += (mouseY - btnY) * 0.18;

      if (isHoveringRow) {
        modal.style.left = `${modalX}px`;
        modal.style.top = `${modalY}px`;
      }
      if (isHoveringRow || isHoveringTile) {
        viewBtn.style.left = `${btnX}px`;
        viewBtn.style.top = `${btnY}px`;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function showModal(showImage) {
    if (isTouch) return;
    if (showImage) {
      isHoveringRow = true;
      gsap.to(modal, {
        scale: 1,
        opacity: 1,
        duration: 0.4,
        ease: "power3.out",
        overwrite: "auto",
      });
    } else {
      isHoveringTile = true;
    }
    gsap.to(viewBtn, {
      scale: 1,
      opacity: 1,
      duration: 0.35,
      ease: "power3.out",
      overwrite: "auto",
    });
  }

  function hideModal() {
    isHoveringRow = false;
    isHoveringTile = false;
    gsap.to(modal, {
      scale: 0,
      opacity: 0,
      duration: 0.32,
      ease: "power2.in",
      overwrite: "auto",
    });
    gsap.to(viewBtn, {
      scale: 0,
      opacity: 0,
      duration: 0.28,
      ease: "power2.in",
      overwrite: "auto",
    });
  }

  function populate(items) {
    if (!modalWrap) return;
    modalWrap.innerHTML = items
      .map(
        (item, idx) => `
      <div class="float-image-slide" style="background-color: ${getMatteColor(idx)};">
        <img src="${item.image}" alt="${item.title}" loading="eager" />
      </div>
    `
      )
      .join("");
  }

  function bindRows(container) {
    if (!container || isTouch) return;
    const rows = container.querySelectorAll(".work-row-link");
    rows.forEach((row) => {
      row.addEventListener("mouseenter", () => {
        const idx = parseInt(row.dataset.previewIndex || "0", 10);
        if (modalWrap) {
          modalWrap.style.transform = `translateY(${-idx * 100}%)`;
        }
        showModal(true);
      });
    });

    container.addEventListener("mouseleave", hideModal);
  }

  function bindTiles(container) {
    if (!container || isTouch) return;
    container.querySelectorAll(".work-tile-card, .museum-exhibit").forEach((tile) => {
      tile.addEventListener("mouseenter", () => showModal(false));
      tile.addEventListener("mouseleave", hideModal);
    });
  }

  return { populate, bindRows, bindTiles, hideModal };
}

/**
 * Bidirectional Scroll Fade-In Animations (Animates on BOTH scroll down & scroll up)
 */
const activeRevealTriggers = new WeakMap();

export function bindBidirectionalReveals(elements, { yDown = 44, yUp = -34, duration = 0.85, staggerStep = 0.05 } = {}) {
  const els = Array.from(elements || []).filter(Boolean);
  if (!els.length) return;

  els.forEach((el, idx) => {
    // Clean up any prior trigger attached to this element
    const prev = activeRevealTriggers.get(el);
    if (prev) {
      prev.kill();
      activeRevealTriggers.delete(el);
    }

    const delay = Math.min(idx * staggerStep, 0.22);

    const animateIn = (fromY) => {
      gsap.killTweensOf(el);
      gsap.fromTo(
        el,
        { y: fromY, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration,
          delay,
          ease: "power3.out",
          overwrite: "auto",
          clearProps: "transform",
        }
      );
    };

    const animateOut = (toY) => {
      gsap.killTweensOf(el);
      gsap.to(el, {
        y: toY,
        opacity: 0,
        duration: 0.35,
        ease: "power2.in",
        overwrite: "auto",
      });
    };

    // Hide initially only if element starts below the viewport
    const rect = el.getBoundingClientRect();
    if (rect.top > window.innerHeight * 0.95) {
      gsap.set(el, { y: yDown, opacity: 0 });
    }

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: "top 92%",
      end: "bottom 8%",
      onEnter: () => animateIn(yDown),
      onEnterBack: () => animateIn(yUp),
      onLeave: () => animateOut(-20),
      onLeaveBack: () => animateOut(24),
    });

    activeRevealTriggers.set(el, trigger);
  });
}

/**
 * Bind standard page sections + subtle hero re-entrance when scrolling back up to top
 */
export function initPageScrollReveals() {
  // Subtle fade-in when scrolling back up into the top hero/header section
  const topHeroEls = document.querySelectorAll(
    ".home-header .hanger, .home-header .hero-role-block, .work-page-hero .work-hero-title, .work-page-hero .portfolio-controls, .case-hero .case-title, .case-hero .case-meta-col"
  );

  topHeroEls.forEach((el) => {
    const prev = activeRevealTriggers.get(el);
    if (prev) prev.kill();

    const isHanger = el.classList.contains("hanger");

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: "top 95%",
      end: "bottom 5%",
      onEnterBack: () => {
        gsap.fromTo(
          el,
          isHanger ? { x: -32, yPercent: -50, opacity: 0 } : { y: -28, opacity: 0 },
          isHanger
            ? { x: 0, yPercent: -50, opacity: 1, duration: 0.85, ease: "power3.out", overwrite: "auto" }
            : { y: 0, opacity: 1, duration: 0.85, ease: "power3.out", overwrite: "auto", clearProps: "transform" }
        );
      },
      onLeave: () => {
        gsap.to(
          el,
          isHanger
            ? { opacity: 0, x: -20, yPercent: -50, duration: 0.3, ease: "power2.in", overwrite: "auto" }
            : { opacity: 0, y: -16, duration: 0.3, ease: "power2.in", overwrite: "auto" }
        );
      },
    });

    activeRevealTriggers.set(el, trigger);
  });

  // Main below-the-fold sections across all pages
  const sectionTargets = document.querySelectorAll(
    [
      ".work-section-header",
      ".center-grid-btn",
      ".horizontal-showcase",
      ".github-section-header",
      ".github-contrib-card",
      ".work-list-columns-head",
      ".case-banner-frame",
      ".case-matte-stage",
      ".case-flat-media",
      ".footer-headline-row",
      ".footer-pills-row",
      ".next-case-trigger",
      ".next-case-all-btn",
      ".bottom-footer",
    ].join(", ")
  );

  bindBidirectionalReveals(sectionTargets, {
    yDown: 42,
    yUp: -32,
    duration: 0.85,
    staggerStep: 0,
  });
}
