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
  // 1. Multi-Language & Theme Initialization
  initI18n();
  initThemeToggle();

  // 2. Smooth Scroll (Lenis + GSAP ScrollTrigger)
  const lenis = initSmoothScroll();

  // 3. Magnetic Buttons, Navigation Drawer, Clock & Footer Curve
  initMagneticButtons();
  initNavigationDrawer(lenis, { triggerOffset: window.innerHeight * 0.65 });
  initLocalTimeClock();
  bindTransitionLinks();

  // 4. Homepage Preloader Sequence (Multi-Language Greeting Curtain)
  const urlParams = new URLSearchParams(window.location.search);
  const skipPreloader = urlParams.get("skip") === "1";

  if (skipPreloader) {
    window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
    runSubpageEntryCurtain(lenis, () => {
      if (window.location.hash) {
        const target = document.querySelector(window.location.hash);
        if (target) lenis.scrollTo(target, { immediate: true });
      }
    });
  } else {
    runHomePreloader(lenis);
  }

  // 5. Hero Portrait Subtle Scroll Parallax + Giant Direction-Reversing Name Marquee + Interactive Skill Aura
  initHeroMotion();
  initHeroSkillAura();

  // 6. About Section Scroll Reveal + Floating Circle Parallax + Modal
  initAboutSection(lenis);

  // 7. Recent Work (Top 4 Featured Projects) + Floating Preview Modal + Blue "View" Cursor
  const hoverPreview = createProjectHoverPreview();
  const featuredProjects = projectsData.slice(0, 4);

  function renderRecentWork(lang = getSavedLanguage()) {
    const listEl = document.getElementById("recent-work-list");
    const countEl = document.getElementById("more-work-count");
    if (countEl) countEl.textContent = String(projectsData.length);
    if (!listEl) return;

    listEl.innerHTML = featuredProjects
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
              <div class="work-row-meta">
                <span class="work-row-role">${role}</span>
                <span class="work-row-year">${date}</span>
              </div>
            </a>
          </li>
        `;
      })
      .join("");

    hoverPreview.populate(featuredProjects);
    hoverPreview.bindRows(listEl);
    bindTransitionLinks(listEl);
    bindBidirectionalReveals(listEl.querySelectorAll(".work-row-item"), {
      yDown: 38,
      yUp: -30,
      duration: 0.8,
      staggerStep: 0.04,
    });
  }

  renderRecentWork(getSavedLanguage());
  window.addEventListener("languageChanged", (e) => {
    renderRecentWork(e.detail?.lang || getSavedLanguage());
  });

  // 8. 2-Row Horizontal Media Showcase Gallery (Scrubbed opposite directions on scroll)
  initHorizontalShowcase();

  // 8.5 Real-Time GitHub Contributions Activity Heatmap
  initGitHubContributions();

  // 9. Curved Footer Transition & CTA Parallax + Bidirectional Section Fade-In
  initFooterCurvedReveal();
  initPageScrollReveals();

  ScrollTrigger.refresh();
});

/**
 * Multi-Language Greeting Preloader
 */
function runHomePreloader(lenis) {
  const screen = document.getElementById("loading-screen");
  const wordsWrap = document.getElementById("loading-words");
  const bottomCurve = screen ? screen.querySelector(".rounded-div-wrap.bottom") : null;
  const words = wordsWrap ? Array.from(wordsWrap.querySelectorAll("h2")) : [];
  const onceIns = document.querySelectorAll(".once-in");

  if (!screen || !words.length) {
    document.body.classList.remove("is-loading");
    return;
  }

  lenis.stop();
  gsap.set(onceIns, { y: 90, opacity: 0 });
  gsap.set(words, { opacity: 0 });
  gsap.set(words[0], { opacity: 1 });

  const tl = gsap.timeline({
    onComplete: () => {
      document.body.classList.remove("is-loading");
      lenis.start();
    },
  });

  tl.to(wordsWrap, {
    opacity: 1,
    duration: 0.55,
    ease: "power3.out",
    delay: 0.15,
  });

  // Rapid cut through international greetings
  words.forEach((word, i) => {
    if (i === 0) return;
    const isLast = i === words.length - 1;
    tl.to(words[i - 1], { opacity: 0, duration: 0.01 }, i === 1 ? "+=0.22" : "+=0.11");
    tl.to(word, { opacity: 1, duration: 0.01 }, "<");
    if (isLast) {
      tl.to({}, { duration: 0.28 });
    }
  });

  // Lift curtain upward while flattening convex bottom arc
  tl.to(wordsWrap, {
    opacity: 0,
    y: -30,
    duration: 0.3,
    ease: "power2.in",
  });

  tl.to(
    screen,
    {
      y: "-105%",
      duration: 0.85,
      ease: "power4.inOut",
    },
    "-=0.15"
  );

  if (bottomCurve) {
    tl.to(
      bottomCurve,
      {
        height: "0vh",
        duration: 0.9,
        ease: "power4.inOut",
      },
      "<"
    );
  }

  tl.to(
    onceIns,
    {
      y: 0,
      opacity: 1,
      duration: 1.35,
      stagger: 0.07,
      ease: "expo.out",
    },
    "-=0.6"
  );
}

/**
 * Giant Continuous Name Marquee that reverses travel direction based on scroll direction
 */
function initHeroMotion() {
  const hero = document.getElementById("home");
  const track = document.getElementById("hero-marquee-track");
  const trackInvert = document.getElementById("hero-marquee-track-invert");
  const invertClip = document.getElementById("big-name-invert-clip");
  const portrait = document.getElementById("hero-portrait");
  const spotlight = document.getElementById("hero-spotlight");
  const archRings = document.getElementById("hero-arch-rings");

  let lastMaskKey = "";
  const syncPortraitMask = () => {
    if (!invertClip || !portrait) return;
    const natW = portrait.naturalWidth;
    const natH = portrait.naturalHeight;
    if (!natW || !natH) return;

    const clipRect = invertClip.getBoundingClientRect();
    const imgRect = portrait.getBoundingClientRect();
    if (imgRect.width <= 0 || imgRect.height <= 0) return;

    // Exact rendered rectangle for object-fit: contain + object-position: bottom center
    const natRatio = natW / natH;
    const boxRatio = imgRect.width / imgRect.height;
    let drawW, drawH;
    if (boxRatio > natRatio) {
      drawH = imgRect.height;
      drawW = drawH * natRatio;
    } else {
      drawW = imgRect.width;
      drawH = drawW / natRatio;
    }

    const drawLeft = imgRect.left + (imgRect.width - drawW) / 2;
    const drawTop = imgRect.bottom - drawH;
    const maskX = drawLeft - clipRect.left;
    const maskY = drawTop - clipRect.top;

    const key = `${drawW.toFixed(1)},${drawH.toFixed(1)},${maskX.toFixed(1)},${maskY.toFixed(1)}`;
    if (key === lastMaskKey) return;
    lastMaskKey = key;

    const sizeStr = `${drawW.toFixed(2)}px ${drawH.toFixed(2)}px`;
    const posStr = `${maskX.toFixed(2)}px ${maskY.toFixed(2)}px`;
    invertClip.style.webkitMaskSize = sizeStr;
    invertClip.style.maskSize = sizeStr;
    invertClip.style.webkitMaskPosition = posStr;
    invertClip.style.maskPosition = posStr;
  };

  if (portrait) {
    if (portrait.complete) syncPortraitMask();
    else portrait.addEventListener("load", syncPortraitMask, { once: true });
    window.addEventListener("resize", () => {
      lastMaskKey = "";
      syncPortraitMask();
    });
  }

  if (portrait) {
    gsap.to(portrait, {
      yPercent: 10,
      ease: "none",
      scrollTrigger: {
        trigger: ".home-header",
        start: "top top",
        end: "bottom top",
        scrub: true,
      },
    });
  }

  // Interactive Cursor Studio Spotlight + Gentle Depth Parallax
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  if (hero && !isTouch) {
    const moveSpotX = spotlight ? gsap.quickTo(spotlight, "left", { duration: 0.75, ease: "power3.out" }) : null;
    const moveSpotY = spotlight ? gsap.quickTo(spotlight, "top", { duration: 0.75, ease: "power3.out" }) : null;
    const moveRingsX = archRings ? gsap.quickTo(archRings, "x", { duration: 0.9, ease: "power3.out" }) : null;
    const moveRingsY = archRings ? gsap.quickTo(archRings, "y", { duration: 0.9, ease: "power3.out" }) : null;
    const movePortraitX = portrait ? gsap.quickTo(portrait, "x", { duration: 0.9, ease: "power3.out" }) : null;

    hero.addEventListener("mousemove", (e) => {
      const rect = hero.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const normX = x / rect.width - 0.5;
      const normY = y / rect.height - 0.5;

      if (moveSpotX && moveSpotY) {
        moveSpotX(x);
        moveSpotY(y);
      }
      if (moveRingsX && moveRingsY) {
        moveRingsX(-normX * 26);
        moveRingsY(-normY * 18);
      }
      if (movePortraitX) {
        movePortraitX(normX * 12);
      }
    });

    hero.addEventListener("mouseleave", () => {
      const rect = hero.getBoundingClientRect();
      if (moveSpotX && moveSpotY) {
        moveSpotX(rect.width * 0.5);
        moveSpotY(rect.height * 0.5);
      }
      if (moveRingsX && moveRingsY) {
        moveRingsX(0);
        moveRingsY(0);
      }
      if (movePortraitX) {
        movePortraitX(0);
      }
    });
  }

  if (!track) return;

  let xPercent = 0;
  let direction = -1; // default moving left
  let scrollBoost = 0;

  ScrollTrigger.create({
    trigger: document.documentElement,
    start: 0,
    end: "max",
    onUpdate: (self) => {
      if (self.direction !== 0) {
        direction = self.direction === 1 ? -1 : 1;
      }
      const velocity = Math.abs(self.getVelocity());
      scrollBoost = Math.min(velocity / 900, 1.35);
    },
  });

  gsap.ticker.add(() => {
    const speed = (0.045 + scrollBoost * 0.09) * direction;
    xPercent += speed;
    scrollBoost *= 0.92;

    // Seamless infinite wrap across 1/3 of the 3-copy track (-33.333% to 0%)
    if (xPercent <= -33.3333) {
      xPercent += 33.3333;
    } else if (xPercent > 0) {
      xPercent -= 33.3333;
    }

    gsap.set(track, { xPercent });
    if (trackInvert) gsap.set(trackInvert, { xPercent });
    syncPortraitMask();
  });
}

/**
 * Interactive Hero Portrait Hover / Click -> Smoothly hides surrounding hero elements
 * and fades in floating skill pills symmetrically on the left & right sides of Faiz
 */
function initHeroSkillAura() {
  const hero = document.getElementById("home");
  const hitbox = document.getElementById("hero-portrait-hitbox");
  const portrait = document.getElementById("hero-portrait");
  const stage = document.getElementById("hero-skills-stage");
  if (!hero || !hitbox || !stage) return;

  const hanger = hero.querySelector(".hanger");
  const roleBlock = hero.querySelector(".hero-role-block");
  const bigName = hero.querySelector(".big-name");
  const navBar = document.querySelector("#main-wrapper > .nav-bar");
  const archRings = document.getElementById("hero-arch-rings");
  const nodes = Array.from(stage.querySelectorAll(".hero-skill-node"));
  const leftNodes = nodes.filter((n) => n.dataset.side === "left");
  const rightNodes = nodes.filter((n) => n.dataset.side === "right");

  let isActive = false;
  let isLocked = false;
  let leaveTimer = null;
  let activeTl = null;
  let floatTweens = [];

  const stopFloatTweens = () => {
    floatTweens.forEach((tw) => tw.kill());
    floatTweens = [];
  };

  const startFloatTweens = () => {
    stopFloatTweens();
    nodes.forEach((node, i) => {
      const amp = 5 + (i % 3) * 2;
      const dur = 2.6 + (i % 4) * 0.35;
      const tw = gsap.to(node, {
        y: i % 2 === 0 ? -amp : amp,
        duration: dur,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      });
      floatTweens.push(tw);
    });
  };

  const enterSkillMode = () => {
    if (leaveTimer) {
      clearTimeout(leaveTimer);
      leaveTimer = null;
    }
    if (isActive) return;
    isActive = true;
    hero.classList.add("skill-mode");
    hitbox.setAttribute("aria-pressed", "true");
    stage.setAttribute("aria-hidden", "false");

    stopFloatTweens();
    if (activeTl) activeTl.kill();
    activeTl = gsap.timeline({
      onComplete: () => {
        if (isActive) startFloatTweens();
      },
    });

    // 1. Smoothly fade out all surrounding hero elements
    if (hanger) {
      activeTl.to(
        hanger,
        { x: -42, yPercent: -50, opacity: 0, duration: 0.48, ease: "power3.inOut", overwrite: "auto" },
        0
      );
    }
    if (roleBlock) {
      activeTl.to(
        roleBlock,
        { x: 42, opacity: 0, duration: 0.48, ease: "power3.inOut", overwrite: "auto" },
        0
      );
    }
    if (bigName) {
      activeTl.to(
        bigName,
        { y: 55, opacity: 0, duration: 0.52, ease: "power3.inOut", overwrite: "auto" },
        0
      );
    }
    if (navBar) {
      activeTl.to(
        navBar,
        { y: -18, opacity: 0, duration: 0.44, ease: "power3.inOut", overwrite: "auto" },
        0
      );
    }
    if (archRings) {
      activeTl.to(
        archRings,
        { scale: 1.04, opacity: 0.9, duration: 0.75, ease: "power3.out", overwrite: "auto" },
        0.04
      );
    }

    // 2. Gently emphasize Faiz's portrait
    if (portrait) {
      activeTl.to(
        portrait,
        { scale: 1.03, duration: 0.72, ease: "power3.out", overwrite: "auto" },
        0.04
      );
    }

    // 3. Smoothly fade in & glide left and right skill pills outward around portrait
    if (leftNodes.length) {
      activeTl.fromTo(
        leftNodes,
        { x: 32, y: 10, scale: 0.86, opacity: 0 },
        {
          x: 0,
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.65,
          stagger: 0.045,
          ease: "power3.out",
          overwrite: "auto",
        },
        0.16
      );
    }
    if (rightNodes.length) {
      activeTl.fromTo(
        rightNodes,
        { x: -32, y: 10, scale: 0.86, opacity: 0 },
        {
          x: 0,
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.65,
          stagger: 0.045,
          ease: "power3.out",
          overwrite: "auto",
        },
        0.16
      );
    }
  };

  const exitSkillMode = () => {
    if (!isActive) return;
    isActive = false;
    isLocked = false;
    hero.classList.remove("skill-mode");
    hitbox.setAttribute("aria-pressed", "false");
    stage.setAttribute("aria-hidden", "true");

    stopFloatTweens();
    if (activeTl) activeTl.kill();
    activeTl = gsap.timeline();

    // 1. Smoothly pull left & right skill pills inward and fade out
    if (leftNodes.length) {
      activeTl.to(
        leftNodes,
        {
          x: 24,
          y: 6,
          scale: 0.88,
          opacity: 0,
          duration: 0.36,
          stagger: 0.02,
          ease: "power2.in",
          overwrite: "auto",
        },
        0
      );
    }
    if (rightNodes.length) {
      activeTl.to(
        rightNodes,
        {
          x: -24,
          y: 6,
          scale: 0.88,
          opacity: 0,
          duration: 0.36,
          stagger: 0.02,
          ease: "power2.in",
          overwrite: "auto",
        },
        0
      );
    }

    // 2. Smoothly restore portrait & surrounding hero elements
    if (portrait) {
      activeTl.to(
        portrait,
        { scale: 1, duration: 0.65, ease: "power3.out", overwrite: "auto" },
        0.14
      );
    }
    if (archRings) {
      activeTl.to(
        archRings,
        { scale: 1, opacity: 1, duration: 0.6, ease: "power2.out", overwrite: "auto" },
        0.14
      );
    }
    if (hanger) {
      activeTl.to(
        hanger,
        { x: 0, yPercent: -50, opacity: 1, duration: 0.65, ease: "power3.out", overwrite: "auto" },
        0.16
      );
    }
    if (roleBlock) {
      activeTl.to(
        roleBlock,
        { x: 0, opacity: 1, duration: 0.65, ease: "power3.out", overwrite: "auto" },
        0.16
      );
    }
    if (bigName) {
      activeTl.to(
        bigName,
        { y: 0, opacity: 1, duration: 0.7, ease: "power3.out", overwrite: "auto" },
        0.16
      );
    }
    if (navBar) {
      activeTl.to(
        navBar,
        { y: 0, opacity: 1, duration: 0.6, ease: "power3.out", overwrite: "auto" },
        0.18
      );
    }
  };

  // Hover on desktop
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  if (!isTouch) {
    hitbox.addEventListener("mouseenter", () => {
      if (!document.body.classList.contains("is-loading")) {
        enterSkillMode();
      }
    });

    hitbox.addEventListener("mouseleave", () => {
      if (isLocked) return;
      leaveTimer = setTimeout(() => {
        if (!isLocked) exitSkillMode();
      }, 180);
    });
  }

  // Click / Tap toggles lock on portrait (works on both desktop & mobile!)
  hitbox.addEventListener("click", (e) => {
    e.stopPropagation();
    if (document.body.classList.contains("is-loading")) return;
    if (isLocked) {
      exitSkillMode();
    } else {
      isLocked = true;
      enterSkillMode();
    }
  });

  // Clicking outside the portrait while locked exits smoothly
  hero.addEventListener("click", (e) => {
    if (isLocked && e.target !== hitbox) {
      exitSkillMode();
    }
  });

  // Escape key or scrolling down exits smoothly
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isActive) {
      exitSkillMode();
    }
  });

  window.addEventListener(
    "scroll",
    () => {
      if (isActive && window.scrollY > window.innerHeight * 0.25) {
        exitSkillMode();
      }
    },
    { passive: true }
  );
}

/**
 * About Section Reveals, Floating Circle Parallax, and Clean About Modal
 */
function initAboutSection(lenis) {
  let aboutCharTweens = [];

  const splitTextToChars = (element) => {
    if (!element) return [];
    const text = element.textContent.trim();
    const words = text.split(/\s+/);
    element.innerHTML = words
      .map((word) => {
        const chars = Array.from(word)
          .map((ch) => `<span class="char">${ch}</span>`)
          .join("");
        return `<span class="word">${chars}</span>`;
      })
      .join(" ");
    return element.querySelectorAll(".char");
  };

  const setupAboutCharReveal = () => {
    aboutCharTweens.forEach((tw) => {
      if (tw.scrollTrigger) tw.scrollTrigger.kill();
      tw.kill();
    });
    aboutCharTweens = [];

    const heading = document.querySelector(".home-intro-left h4");
    const paragraph = document.querySelector(".home-intro-right p");

    if (heading) {
      const headingChars = splitTextToChars(heading);
      const tw1 = gsap.fromTo(
        headingChars,
        { opacity: 0.16 },
        {
          opacity: 1,
          stagger: 0.02,
          ease: "none",
          scrollTrigger: {
            trigger: ".home-intro",
            start: "top 78%",
            end: "top 20%",
            scrub: 0.45,
          },
        }
      );
      aboutCharTweens.push(tw1);
    }

    if (paragraph) {
      const paragraphChars = splitTextToChars(paragraph);
      const tw2 = gsap.fromTo(
        paragraphChars,
        { opacity: 0.16 },
        {
          opacity: 1,
          stagger: 0.015,
          ease: "none",
          scrollTrigger: {
            trigger: ".home-intro",
            start: "top 72%",
            end: "bottom 58%",
            scrub: 0.45,
          },
        }
      );
      aboutCharTweens.push(tw2);
    }

    ScrollTrigger.refresh();
  };

  setupAboutCharReveal();
  window.addEventListener("languageChanged", () => {
    setupAboutCharReveal();
  });

  // Floating "About me" circle subtle vertical parallax
  const aboutCircle = document.getElementById("about-circle-wrap");
  if (aboutCircle) {
    gsap.fromTo(
      aboutCircle,
      { y: 35 },
      {
        y: -35,
        ease: "none",
        scrollTrigger: {
          trigger: ".home-intro",
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      }
    );
  }

  // Modal Open / Close
  const openBtn = document.getElementById("open-about-modal");
  const closeBtn = document.getElementById("close-about-modal");
  const modal = document.getElementById("about-modal");

  const openModal = () => {
    if (!modal) return;
    modal.classList.add("open");
    document.body.classList.add("modal-open");
    lenis.stop();
  };

  const closeModal = () => {
    if (!modal) return;
    modal.classList.remove("open");
    document.body.classList.remove("modal-open");
    lenis.start();
  };

  if (openBtn) openBtn.addEventListener("click", openModal);
  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && modal.classList.contains("open")) {
      closeModal();
    }
  });
}

/**
 * 2-Row Continuous Infinite Horizontal Media Showcase Gallery (Seamless Auto-Loop + Velocity Boost)
 */
function initHorizontalShowcase() {
  const upperRow = document.getElementById("showcase-row-upper");
  const lowerRow = document.getElementById("showcase-row-lower");
  const section = document.getElementById("horizontal-showcase");
  if (!upperRow || !lowerRow || !section) return;

  const cardBg = getMatteColor();
  const upperItems = [
    { src: "/sigapbumi/sigapbumi.webp", type: "image", bg: cardBg, slug: "sigap-bumi", title: "SIGAP BUMI" },
    { src: "/macabae/macabaeplay.mp4", type: "video", bg: cardBg, slug: "macabae", title: "MACABAE" },
    { src: "/hematcuy/hematcuy1.webp", type: "image", bg: cardBg, slug: "hematcuy", title: "HEMATCUY" },
    { src: "/taksibarang/taksibarang.webp", type: "image", bg: cardBg, slug: "taksi-barang", title: "TAKSI BARANG" },
    { src: "/thriftspace/thriftspace.webp", type: "image", bg: cardBg, slug: "thrift-space", title: "THRIFT SPACE" },
    { src: "/makaronilestari/makaronilestari.webp", type: "image", bg: cardBg, slug: "makaroni-lestari", title: "MAKARONI KEJU LESTARI" },
    { src: "/humic/humic.webp", type: "image", bg: cardBg, slug: "internship-humic-engineering", title: "INTERNSHIP HUMIC ENGINEERING" },
  ];

  const lowerItems = [
    { src: "/wedoraerawaluyo/wedoraerawaluyo.webp", type: "image", bg: cardBg, slug: "wedora-era-waluyo", title: "WEDORA ERA WALUYO" },
    { src: "/akurapartyplanner/akurapartyplanner.webp", type: "image", bg: cardBg, slug: "akura-party-planner", title: "AKURA PARTY PLANNER" },
    { src: "/macabae/macabaeplay1.mp4", type: "video", bg: cardBg, slug: "macabae", title: "MACABAE" },
    { src: "/nextdesign/nextdesign.webp", type: "image", bg: cardBg, slug: "next-design", title: "NEXT DESIGN" },
    { src: "/reesen/reesen.webp", type: "image", bg: cardBg, slug: "reesen", title: "REESEN" },
    { src: "/blindpix/blindpix.webp", type: "image", bg: cardBg, slug: "blindpix", title: "BLINDPIX" },
  ];

  const renderTile = (item) => {
    const media =
      item.type === "video"
        ? `<video src="${item.src}" autoplay loop muted playsinline></video>`
        : `<img src="${item.src}" alt="${item.title}" loading="lazy" />`;

    return `
      <a
        href="/portfolio/${item.slug}"
        class="showcase-tile transition-link"
        data-transition-label="${item.title}"
        style="background-color: ${item.bg};"
      >
        ${media}
      </a>
    `;
  };

  // Render 2 identical tracks per row so -50% wraps back to 0% with zero gap or stutter
  const upperSet = upperItems.map(renderTile).join("");
  const lowerSet = lowerItems.map(renderTile).join("");

  upperRow.innerHTML = `<div class="showcase-track">${upperSet}</div><div class="showcase-track" aria-hidden="true">${upperSet}</div>`;
  lowerRow.innerHTML = `<div class="showcase-track">${lowerSet}</div><div class="showcase-track" aria-hidden="true">${lowerSet}</div>`;
  bindTransitionLinks(section);

  let upperX = 0;
  let lowerX = -50;
  let scrollBoost = 0;

  ScrollTrigger.create({
    trigger: section,
    start: "top bottom",
    end: "bottom top",
    onUpdate: (self) => {
      const vel = Math.abs(self.getVelocity());
      scrollBoost = Math.min(vel / 1200, 1.2);
    },
  });

  gsap.ticker.add(() => {
    const delta = 0.018 + scrollBoost * 0.045;
    scrollBoost *= 0.92;

    // Row 1 glides continuously to the left
    upperX -= delta;
    if (upperX <= -50) upperX += 50;

    // Row 2 glides continuously to the right
    lowerX += delta * 0.92;
    if (lowerX >= 0) lowerX -= 50;

    gsap.set(upperRow, { xPercent: upperX });
    gsap.set(lowerRow, { xPercent: lowerX });
  });
}

/**
 * Real-Time GitHub Contributions Heatmap (@Xoltvez) with 30-min sessionStorage Cache & EN/ID Sync
 */
function initGitHubContributions() {
  const calendarContainer = document.getElementById("github-calendar-inner");
  const totalCountEl = document.getElementById("gh-total-count");
  if (!calendarContainer || !totalCountEl) return;

  const USERNAME = "Xoltvez";
  const CACHE_KEY = `gh_contributions_${USERNAME}`;
  const CACHE_TTL = 30 * 60 * 1000;

  let cachedData = null;
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Date.now() - parsed.timestamp < CACHE_TTL) {
        cachedData = parsed.data;
      }
    }
  } catch {}

  const getMonthNames = (lang) =>
    lang === "id"
      ? ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
      : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const getDayLabels = (lang) =>
    lang === "id" ? { 1: "Sen", 3: "Rab", 5: "Jum" } : { 1: "Mon", 3: "Wed", 5: "Fri" };

  const formatDate = (dateStr, lang) => {
    try {
      const [y, m, d] = dateStr.split("-");
      const mName = getMonthNames(lang)[parseInt(m, 10) - 1] || "";
      return lang === "id" ? `${parseInt(d, 10)} ${mName} ${y}` : `${mName} ${parseInt(d, 10)}, ${y}`;
    } catch {
      return dateStr;
    }
  };

  let tooltip = document.querySelector(".gh-tooltip");
  if (!tooltip) {
    tooltip = document.createElement("div");
    tooltip.className = "gh-tooltip";
    document.body.appendChild(tooltip);
  }

  let activeData = null;

  function renderHeatmap(data) {
    activeData = data;
    const lang = getSavedLanguage();
    const monthNames = getMonthNames(lang);
    const dayLabels = getDayLabels(lang);
    const dict = (translations[lang] || translations.en).github;

    const contributions = data.contributions || [];
    if (!contributions.length) return;

    const total =
      data.total?.lastYear ??
      contributions.reduce((acc, c) => acc + (c.count || 0), 0);

    // Smooth count-up animation
    const duration = 900;
    const startTime = performance.now();
    const animateCount = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      totalCountEl.textContent = Math.floor(progress * total).toLocaleString();
      if (progress < 1) requestAnimationFrame(animateCount);
      else totalCountEl.textContent = total.toLocaleString();
    };
    requestAnimationFrame(animateCount);

    // Group into Sunday-to-Saturday columns
    const weeks = [];
    let currentWeek = [];
    contributions.forEach((c) => {
      const d = new Date(`${c.date}T00:00:00`);
      const dayOfWeek = d.getDay();
      if (dayOfWeek === 0 && currentWeek.length > 0) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
      currentWeek.push({ ...c, dayOfWeek, d });
    });
    if (currentWeek.length > 0) weeks.push(currentWeek);

    const cellSize = 13;
    const cellGap = 4;
    const leftMargin = 38;
    const topMargin = 24;
    const svgWidth = leftMargin + weeks.length * (cellSize + cellGap) + 4;
    const svgHeight = topMargin + 7 * (cellSize + cellGap) + 6;

    let svgHTML = `<svg class="gh-calendar-svg" viewBox="0 0 ${svgWidth} ${svgHeight}">`;

    [1, 3, 5].forEach((dayIdx) => {
      const y = topMargin + dayIdx * (cellSize + cellGap) + cellSize - 1.5;
      svgHTML += `<text class="gh-day-label" x="2" y="${y}">${dayLabels[dayIdx] || ""}</text>`;
    });

    let lastMonthIdx = -1;
    let lastMonthCol = -99;

    weeks.forEach((week, colIdx) => {
      const colX = leftMargin + colIdx * (cellSize + cellGap);
      const firstDay = week[0]?.d;
      if (firstDay) {
        const mIdx = firstDay.getMonth();
        if (mIdx !== lastMonthIdx && colIdx - lastMonthCol >= 3) {
          lastMonthIdx = mIdx;
          lastMonthCol = colIdx;
          svgHTML += `<text class="gh-month-label" x="${colX}" y="12">${monthNames[mIdx]}</text>`;
        }
      }

      week.forEach((day) => {
        const rowY = topMargin + day.dayOfWeek * (cellSize + cellGap);
        const lvl = Math.max(0, Math.min(4, day.level || (day.count > 0 ? 1 : 0)));
        svgHTML += `<rect class="gh-day-cell level-${lvl}" x="${colX}" y="${rowY}" width="${cellSize}" height="${cellSize}" rx="2.5" data-date="${day.date}" data-count="${day.count}"></rect>`;
      });
    });

    svgHTML += `</svg>`;
    calendarContainer.innerHTML = svgHTML;

    calendarContainer.querySelectorAll(".gh-day-cell").forEach((cell) => {
      cell.addEventListener("mouseenter", () => {
        const count = parseInt(cell.getAttribute("data-count") || "0", 10);
        const dateStr = cell.getAttribute("data-date") || "";
        const formatted = formatDate(dateStr, getSavedLanguage());
        const dDict = (translations[getSavedLanguage()] || translations.en).github;
        const label =
          count === 0
            ? `${dDict.no_contrib} ${formatted}`
            : count === 1
            ? `1 ${dDict.contrib_single} ${formatted}`
            : `${count} ${dDict.contrib_plural} ${formatted}`;

        tooltip.textContent = label;
        const rect = cell.getBoundingClientRect();
        tooltip.style.left = `${rect.left + rect.width / 2}px`;
        tooltip.style.top = `${rect.top}px`;
        tooltip.classList.add("visible");
      });

      cell.addEventListener("mouseleave", () => {
        tooltip.classList.remove("visible");
      });
    });

    ScrollTrigger.refresh();
  }

  window.addEventListener("languageChanged", () => {
    if (activeData) renderHeatmap(activeData);
  });

  if (cachedData) {
    renderHeatmap(cachedData);
    return;
  }

  fetch(`https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=last`)
    .then((res) => {
      if (!res.ok) throw new Error("GitHub API error");
      return res.json();
    })
    .then((data) => {
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), data }));
      } catch {}
      renderHeatmap(data);
    })
    .catch(() => {
      calendarContainer.innerHTML = `<div class="github-calendar-loader"><span>Unable to load live GitHub contributions right now.</span></div>`;
    });
}
