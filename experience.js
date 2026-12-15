import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { experienceData, educationData, certificatesData } from "./data.js";
import { initI18n, getSavedLanguage, translations } from "./i18n.js";
import {
  initThemeToggle,
  initSmoothScroll,
  initMagneticButtons,
  initNavigationDrawer,
  bindTransitionLinks,
  runSubpageEntryCurtain,
  initLocalTimeClock,
  initFooterCurvedReveal,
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
  const recapController = runExperienceRecapIntro(lenis);

  const watchRecapBtn = document.getElementById("watch-exp-recap-btn");
  if (watchRecapBtn && recapController) {
    watchRecapBtn.addEventListener("click", () => {
      recapController.replayWithSound();
    });
  }

  const expListEl = document.getElementById("experience-list");
  const eduGridEl = document.getElementById("education-grid");
  const certGridEl = document.getElementById("certificates-grid");

  let activeExpFilter = "all";
  let activeCertFilter = "all";
  let filteredExps = [...experienceData];
  let filteredCerts = [...certificatesData];
  let activeExpModalIdx = 0;
  let activeLightboxIdx = 0;

  const pad2 = (n) => String(n).padStart(2, "0");

  // Reusable Photo Slider Controller (supports string paths or { src, caption, caption_id })
  function createMediaSlider({ stageEl, imgEl, prevBtn, nextBtn, captionEl, countEl, thumbsEl, barEl, fallbackEl }) {
    let slides = [];
    let currentIdx = 0;
    let touchStartX = 0;
    let loadToken = 0;

    const renderSlide = (direction = 0) => {
      const hasSlides = slides.length > 0;
      if (fallbackEl) fallbackEl.hidden = hasSlides;
      if (imgEl) imgEl.style.display = hasSlides ? "block" : "none";
      if (barEl) barEl.style.display = hasSlides ? "flex" : "none";

      const showArrows = slides.length > 1;
      if (prevBtn) prevBtn.style.display = showArrows ? "inline-flex" : "none";
      if (nextBtn) nextBtn.style.display = showArrows ? "inline-flex" : "none";

      if (!hasSlides) {
        if (stageEl) stageEl.classList.remove("is-loading");
        if (thumbsEl) {
          thumbsEl.innerHTML = "";
          thumbsEl.style.display = "none";
        }
        return;
      }

      const slide = slides[currentIdx];
      if (imgEl) {
        const nextSrc = encodeURI(slide.src);
        const token = ++loadToken;
        imgEl.alt = slide.caption || "";

        const finishReveal = () => {
          if (token !== loadToken) return;
          if (stageEl) stageEl.classList.remove("is-loading");
          if (direction !== 0) {
            gsap.killTweensOf(imgEl);
            gsap.fromTo(
              imgEl,
              { x: direction * 46, opacity: 0.15, scale: 0.985 },
              { x: 0, opacity: 1, scale: 1, duration: 0.36, ease: "power3.out", clearProps: "transform,opacity" }
            );
          } else {
            gsap.killTweensOf(imgEl);
            gsap.set(imgEl, { clearProps: "transform,opacity" });
          }
        };

        if (imgEl.getAttribute("src") === nextSrc && imgEl.complete && imgEl.naturalWidth > 0) {
          finishReveal();
        } else {
          if (stageEl) stageEl.classList.add("is-loading");
          imgEl.onload = finishReveal;
          imgEl.onerror = finishReveal;
          imgEl.src = nextSrc;
          if (imgEl.complete && imgEl.naturalWidth > 0) {
            finishReveal();
          }
        }
      }
      if (captionEl) captionEl.textContent = slide.caption || "";
      if (countEl) countEl.textContent = `${pad2(currentIdx + 1)} / ${pad2(slides.length)}`;

      if (thumbsEl) {
        thumbsEl.style.display = "flex";
        thumbsEl.innerHTML = slides
          .map(
            (s, i) => `
              <button type="button" class="lb-thumb-btn is-loading ${i === currentIdx ? "active" : ""}" data-slide-i="${i}" aria-label="${s.caption || `Slide ${i + 1}`}">
                <img src="${encodeURI(s.src)}" alt="${s.caption || `Slide ${i + 1}`}" loading="lazy" decoding="async" />
              </button>
            `
          )
          .join("");
        thumbsEl.querySelectorAll(".lb-thumb-btn").forEach((btn) => {
          const tImg = btn.querySelector("img");
          if (tImg) {
            const done = () => btn.classList.remove("is-loading");
            if (tImg.complete && tImg.naturalWidth > 0) done();
            else {
              tImg.addEventListener("load", done, { once: true });
              tImg.addEventListener("error", done, { once: true });
            }
          }
          btn.addEventListener("click", () => {
            const idx = parseInt(btn.getAttribute("data-slide-i") || "0", 10);
            if (idx !== currentIdx) {
              const dir = idx > currentIdx ? 1 : -1;
              currentIdx = idx;
              renderSlide(dir);
            }
          });
        });
      }
    };

    const go = (delta) => {
      if (slides.length <= 1) return;
      currentIdx = (currentIdx + delta + slides.length) % slides.length;
      renderSlide(delta >= 0 ? 1 : -1);
    };

    if (prevBtn) prevBtn.addEventListener("click", (e) => { e.stopPropagation(); go(-1); });
    if (nextBtn) nextBtn.addEventListener("click", (e) => { e.stopPropagation(); go(1); });

    if (stageEl) {
      stageEl.addEventListener(
        "touchstart",
        (e) => {
          if (e.touches && e.touches.length === 1) touchStartX = e.touches[0].clientX;
        },
        { passive: true }
      );
      stageEl.addEventListener(
        "touchend",
        (e) => {
          if (!e.changedTouches || !e.changedTouches.length) return;
          const dx = e.changedTouches[0].clientX - touchStartX;
          if (Math.abs(dx) > 42) go(dx < 0 ? 1 : -1);
        },
        { passive: true }
      );
    }

    return {
      setSlides(nextSlides, startIndex = 0) {
        slides = nextSlides || [];
        currentIdx = slides.length ? Math.max(0, Math.min(startIndex, slides.length - 1)) : 0;
        renderSlide(0);
      },
      go,
      hasMultiple: () => slides.length > 1,
    };
  }

  function normalizePhotos(photos, isId, fallbackLabel) {
    if (!Array.isArray(photos)) return [];
    return photos
      .filter(Boolean)
      .map((entry, idx) => {
        if (typeof entry === "string") {
          return { src: entry, caption: `${fallbackLabel} ${pad2(idx + 1)}` };
        }
        return {
          src: entry.src,
          caption: (isId ? entry.caption_id : entry.caption) || `${fallbackLabel} ${pad2(idx + 1)}`,
        };
      })
      .filter((s) => Boolean(s.src));
  }

  // Populate editorial counts
  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  };
  setTxt("jump-exp-count", experienceData.length);
  setTxt("jump-cert-count", certificatesData.length);
  setTxt("stat-exp-num", pad2(experienceData.length));
  setTxt("stat-cert-num", pad2(certificatesData.length));
  setTxt("stat-edu-num", pad2(educationData.length));

  const expCounts = { internship: 0, freelance: 0, project: 0 };
  experienceData.forEach((item) => {
    if (expCounts[item.category] !== undefined) expCounts[item.category]++;
  });
  Object.entries(expCounts).forEach(([k, v]) => {
    const el = document.querySelector(`[data-exp-count="${k}"]`);
    if (el) el.textContent = String(v);
  });

  const certCounts = { all: certificatesData.length, internship: 0, competition: 0, training: 0 };
  certificatesData.forEach((item) => {
    if (certCounts[item.category] !== undefined) certCounts[item.category]++;
  });
  Object.entries(certCounts).forEach(([k, v]) => {
    const el = document.querySelector(`[data-cert-count="${k}"]`);
    if (el) el.textContent = String(v);
  });

  function renderExperience(lang = getSavedLanguage()) {
    if (!expListEl) return;
    const isId = lang === "id";
    const tExp = (translations[lang] || translations.en).experience_page;
    filteredExps =
      activeExpFilter === "all"
        ? [...experienceData]
        : experienceData.filter((e) => e.category === activeExpFilter);

    expListEl.innerHTML = filteredExps
      .map((item, idx) => {
        const period = isId ? item.period_id : item.period;
        const type = isId ? item.type_id : item.type;
        const role = isId ? item.role_id : item.role;
        const org = isId ? item.organization_id : item.organization;
        const summary = isId ? item.summary_id : item.summary;
        const bullets = isId ? item.highlights_id : item.highlights;
        const extLinkHtml = item.link
          ? `<div class="exp-row-link-wrap">
              <a href="${item.link}" target="_blank" rel="noopener noreferrer" class="exp-row-link exp-row-ext-link">
                <span>${isId ? "Kunjungi" : "Visit"} ${item.linkLabel || item.link.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</span>
                <svg class="inline-ext-arrow" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path d="M1 13L13 1M13 1H3.5M13 1V10.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </a>
            </div>`
          : "";

        return `
          <li class="exp-row exp-row-clickable" data-exp-index="${idx}" tabindex="0" role="button" aria-label="${role} — ${org}">
            <div class="exp-row-left">
              <span class="exp-row-num">${pad2(idx + 1)}</span>
              <div class="exp-row-time-wrap">
                <span class="exp-row-period">${period}</span>
                <span class="exp-row-loc">${item.location}</span>
              </div>
              <span class="exp-type-pill">${type}</span>
            </div>

            <div class="exp-row-right">
              <div class="exp-row-title-bar">
                <div>
                  <h3 class="exp-row-role">${role}</h3>
                  <p class="exp-row-org">${org}</p>
                </div>
                <span class="exp-row-arrow-btn" aria-hidden="true">
                  <span class="cert-arrow-track">
                    <svg class="cert-arrow-svg arrow-main" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M1 13L13 1M13 1H3.5M13 1V10.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                    <svg class="cert-arrow-svg arrow-clone" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M1 13L13 1M13 1H3.5M13 1V10.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  </span>
                </span>
              </div>
              <p class="exp-row-summary">${summary}</p>
              <ul class="exp-row-bullets">
                ${bullets.slice(0, 2).map((b) => `<li>${b}</li>`).join("")}
              </ul>
              ${extLinkHtml}
            </div>
          </li>
        `;
      })
      .join("");

    expListEl.querySelectorAll(".exp-row-clickable").forEach((row) => {
      const openHandler = () => {
        const idx = parseInt(row.getAttribute("data-exp-index") || "0", 10);
        openExpDetailModal(idx);
      };
      row.addEventListener("click", (e) => {
        if (e.target.closest(".exp-row-ext-link")) return;
        openHandler();
      });
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          if (document.activeElement && document.activeElement.closest(".exp-row-ext-link")) return;
          e.preventDefault();
          openHandler();
        }
      });
    });

    bindBidirectionalReveals(expListEl.querySelectorAll(".exp-row"), {
      yDown: 32,
      yUp: -24,
      duration: 0.72,
      staggerStep: 0.04,
    });
    ScrollTrigger.refresh();
  }

  function renderEducation(lang = getSavedLanguage()) {
    if (!eduGridEl) return;
    const isId = lang === "id";
    eduGridEl.innerHTML = educationData
      .map((ed) => {
        const period = isId ? ed.period_id : ed.period;
        const inst = isId ? ed.institution_id : ed.institution;
        const major = isId ? ed.major_id : ed.major;
        const note = isId ? ed.note_id : ed.note;
        return `
          <article class="exp-edu-card">
            <div class="exp-edu-card-top">
              <span class="exp-edu-period">${period}</span>
            </div>
            <h4 class="exp-edu-inst">${inst}</h4>
            <p class="exp-edu-major">${major}</p>
            <p class="exp-edu-note">${note}</p>
          </article>
        `;
      })
      .join("");

    bindBidirectionalReveals(eduGridEl.querySelectorAll(".exp-edu-card"), {
      yDown: 28,
      yUp: -22,
      duration: 0.7,
      staggerStep: 0.05,
    });
  }

  function renderCertificates(lang = getSavedLanguage()) {
    if (!certGridEl) return;
    const isId = lang === "id";

    filteredCerts =
      activeCertFilter === "all"
        ? [...certificatesData]
        : certificatesData.filter((c) => c.category === activeCertFilter);

    certGridEl.innerHTML = filteredCerts
      .map((cert, idx) => {
        const title = isId ? cert.title_id : cert.title;
        const date = isId ? cert.date_id : cert.date;
        const badge = isId ? cert.badge_id : cert.badge;
        const encodedImg = encodeURI(cert.image);

        return `
          <article class="cert-card" data-cert-index="${idx}" tabindex="0" role="button" aria-label="${title}">
            <div class="cert-card-thumb is-loading">
              <div class="cert-skeleton" aria-hidden="true">
                <div class="cert-skeleton-sheet">
                  <span class="cert-skeleton-seal"></span>
                  <span class="cert-skeleton-line w-lg"></span>
                  <span class="cert-skeleton-line w-md"></span>
                  <span class="cert-skeleton-line w-sm"></span>
                </div>
              </div>
              <img src="${encodedImg}" alt="${title}" loading="lazy" decoding="async" />
              <span class="cert-card-arrow-btn" aria-hidden="true">
                <span class="cert-arrow-track">
                  <svg class="cert-arrow-svg arrow-main" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M1 13L13 1M13 1H3.5M13 1V10.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                  <svg class="cert-arrow-svg arrow-clone" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M1 13L13 1M13 1H3.5M13 1V10.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </span>
              </span>
            </div>
            <div class="cert-card-meta">
              <div class="cert-card-meta-top">
                <span class="cert-badge">${badge}</span>
                <span class="cert-date">${date}</span>
              </div>
              <h3 class="cert-card-title">${title}</h3>
              <p class="cert-card-issuer">${cert.issuer}</p>
            </div>
          </article>
        `;
      })
      .join("");

    certGridEl.querySelectorAll(".cert-card-thumb").forEach((thumb) => {
      const img = thumb.querySelector("img");
      if (!img) return;
      const markLoaded = () => {
        thumb.classList.remove("is-loading");
        thumb.classList.add("is-loaded");
      };
      if (img.complete && img.naturalWidth > 0) {
        markLoaded();
      } else {
        img.addEventListener("load", markLoaded, { once: true });
        img.addEventListener("error", markLoaded, { once: true });
      }
    });

    certGridEl.querySelectorAll(".cert-card").forEach((card) => {
      const openHandler = () => {
        const idx = parseInt(card.getAttribute("data-cert-index") || "0", 10);
        openLightbox(idx);
      };
      card.addEventListener("click", openHandler);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openHandler();
        }
      });
    });

    bindBidirectionalReveals(certGridEl.querySelectorAll(".cert-card"), {
      yDown: 36,
      yUp: -26,
      duration: 0.76,
      staggerStep: 0.04,
    });
    ScrollTrigger.refresh();
  }

  // Certificate Lightbox + Activity Photo Slider Controller
  const lightbox = document.getElementById("cert-lightbox");
  const lbImg = document.getElementById("cert-lb-img");
  const lbBadge = document.getElementById("cert-lb-badge");
  const lbTitle = document.getElementById("cert-lb-title");
  const lbDesc = document.getElementById("cert-lb-desc");
  const lbIssuer = document.getElementById("cert-lb-issuer");
  const lbDate = document.getElementById("cert-lb-date");
  const lbCred = document.getElementById("cert-lb-cred");
  const lbCounter = document.getElementById("cert-lb-counter");
  const lbPrev = document.getElementById("cert-lb-prev");
  const lbNext = document.getElementById("cert-lb-next");
  const lbClose = document.getElementById("cert-lb-close");

  const certSlider = createMediaSlider({
    stageEl: document.getElementById("cert-slider-stage"),
    imgEl: lbImg,
    prevBtn: document.getElementById("cert-slide-prev"),
    nextBtn: document.getElementById("cert-slide-next"),
    captionEl: document.getElementById("cert-slide-caption"),
    countEl: document.getElementById("cert-slide-count"),
    thumbsEl: document.getElementById("cert-slide-thumbs"),
    barEl: lightbox?.querySelector(".lb-slider-bar"),
  });

  function updateLightboxContent() {
    const cert = filteredCerts[activeLightboxIdx];
    if (!cert) return;
    const lang = getSavedLanguage();
    const isId = lang === "id";
    const tExp = (translations[lang] || translations.en).experience_page;

    const certSlides = [
      {
        src: cert.image,
        caption: tExp.official_certificate,
      },
      ...normalizePhotos(cert.photos, isId, tExp.activity_photo),
    ];
    certSlider.setSlides(certSlides, 0);

    if (lbBadge) lbBadge.textContent = isId ? cert.badge_id : cert.badge;
    if (lbTitle) lbTitle.textContent = isId ? cert.title_id : cert.title;
    if (lbDesc) lbDesc.textContent = isId ? cert.description_id : cert.description;
    if (lbIssuer) lbIssuer.textContent = cert.issuer;
    if (lbDate) lbDate.textContent = isId ? cert.date_id : cert.date;
    if (lbCred) lbCred.textContent = cert.credentialNo || "—";
    if (lbCounter) lbCounter.textContent = `${pad2(activeLightboxIdx + 1)} / ${pad2(filteredCerts.length)}`;
    const lbCard = lightbox?.querySelector(".cert-lightbox-card");
    if (lbCard) lbCard.scrollTop = 0;
  }

  function openLightbox(index) {
    if (!lightbox || !filteredCerts.length) return;
    if (expModal && expModal.classList.contains("open")) closeExpDetailModal(true);
    activeLightboxIdx = (index + filteredCerts.length) % filteredCerts.length;
    updateLightboxContent();
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    if (lenis) lenis.stop();
  }

  function closeLightbox(keepScrollLocked = false) {
    if (!lightbox) return;
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    if (!keepScrollLocked) {
      document.body.classList.remove("modal-open");
      if (lenis) lenis.start();
    }
  }

  // Smooth Directional Modal Body Slide (direction: 1 = from right, -1 = from left)
  function slideModalTransition(modalEl, direction, updateFn) {
    const bodyEl = modalEl?.querySelector(".cert-lightbox-body");
    if (!bodyEl || !direction) {
      updateFn();
      return;
    }
    gsap.killTweensOf(bodyEl);
    gsap.to(bodyEl, {
      x: -direction * 34,
      opacity: 0,
      duration: 0.16,
      ease: "power2.in",
      onComplete: () => {
        updateFn();
        gsap.fromTo(
          bodyEl,
          { x: direction * 46, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.36,
            ease: "power3.out",
            clearProps: "transform,opacity",
          }
        );
      },
    });
  }

  function stepCertificate(delta) {
    if (!filteredCerts.length) return;
    activeLightboxIdx = (activeLightboxIdx + delta + filteredCerts.length) % filteredCerts.length;
    slideModalTransition(lightbox, delta >= 0 ? 1 : -1, updateLightboxContent);
  }

  if (lbPrev) lbPrev.addEventListener("click", () => stepCertificate(-1));
  if (lbNext) lbNext.addEventListener("click", () => stepCertificate(1));
  if (lbClose) lbClose.addEventListener("click", () => closeLightbox(false));
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox(false);
    });
  }

  // Career & Experience Detail Modal + Photo Slider Controller
  const expModal = document.getElementById("exp-detail-modal");
  const expDmCounter = document.getElementById("exp-dm-counter");
  const expDmPrev = document.getElementById("exp-dm-prev");
  const expDmNext = document.getElementById("exp-dm-next");
  const expDmClose = document.getElementById("exp-dm-close");
  const expDmType = document.getElementById("exp-dm-type");
  const expDmTitle = document.getElementById("exp-dm-title");
  const expDmOrg = document.getElementById("exp-dm-org");
  const expDmDesc = document.getElementById("exp-dm-desc");
  const expDmBullets = document.getElementById("exp-dm-bullets");
  const expDmSkillsWrap = document.getElementById("exp-dm-skills-wrap");
  const expDmSkills = document.getElementById("exp-dm-skills");
  const expDmPeriod = document.getElementById("exp-dm-period");
  const expDmLocation = document.getElementById("exp-dm-location");
  const expDmActions = document.getElementById("exp-dm-actions");
  const expFallbackBadge = document.getElementById("exp-fallback-badge");
  const expFallbackRole = document.getElementById("exp-fallback-role");
  const expFallbackOrg = document.getElementById("exp-fallback-org");
  const expFallbackPeriod = document.getElementById("exp-fallback-period");

  const expSlider = createMediaSlider({
    stageEl: document.getElementById("exp-slider-stage"),
    imgEl: document.getElementById("exp-dm-img"),
    prevBtn: document.getElementById("exp-slide-prev"),
    nextBtn: document.getElementById("exp-slide-next"),
    captionEl: document.getElementById("exp-slide-caption"),
    countEl: document.getElementById("exp-slide-count"),
    thumbsEl: document.getElementById("exp-slide-thumbs"),
    barEl: document.getElementById("exp-slider-bar"),
    fallbackEl: document.getElementById("exp-slide-fallback"),
  });

  function updateExpModalContent() {
    const item = filteredExps[activeExpModalIdx];
    if (!item) return;
    const lang = getSavedLanguage();
    const isId = lang === "id";
    const tExp = (translations[lang] || translations.en).experience_page;

    const period = isId ? item.period_id : item.period;
    const type = isId ? item.type_id : item.type;
    const role = isId ? item.role_id : item.role;
    const org = isId ? item.organization_id : item.organization;
    const desc = (isId ? item.details_id : item.details) || (isId ? item.summary_id : item.summary);
    const bullets = isId ? item.highlights_id : item.highlights;
    const skills = Array.isArray(item.skills) ? item.skills : [];

    const slides = normalizePhotos(item.photos, isId, tExp.activity_photo);
    expSlider.setSlides(slides, 0);

    if (expFallbackBadge) expFallbackBadge.textContent = type;
    if (expFallbackRole) expFallbackRole.textContent = role;
    if (expFallbackOrg) expFallbackOrg.textContent = org;
    if (expFallbackPeriod) expFallbackPeriod.textContent = `${period} • ${item.location}`;

    if (expDmCounter) expDmCounter.textContent = `${pad2(activeExpModalIdx + 1)} / ${pad2(filteredExps.length)}`;
    if (expDmType) expDmType.textContent = type;
    if (expDmTitle) expDmTitle.textContent = role;
    if (expDmOrg) expDmOrg.textContent = org;
    if (expDmDesc) expDmDesc.textContent = desc;
    if (expDmBullets) expDmBullets.innerHTML = bullets.map((b) => `<li>${b}</li>`).join("");
    if (expDmSkillsWrap) expDmSkillsWrap.style.display = skills.length ? "flex" : "none";
    if (expDmSkills) expDmSkills.innerHTML = skills.map((s) => `<span class="exp-skill-chip">${s}</span>`).join("");
    if (expDmPeriod) expDmPeriod.textContent = period;
    if (expDmLocation) expDmLocation.textContent = item.location;

    if (expDmActions) {
      const actions = [];
      if (item.link) {
        actions.push(`
          <a href="${item.link}" target="_blank" rel="noopener noreferrer" class="exp-row-link">
            <span>${isId ? "Kunjungi" : "Visit"} ${item.linkLabel || item.link.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</span>
            <svg class="inline-ext-arrow" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M1 13L13 1M13 1H3.5M13 1V10.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </a>
        `);
      }
      if (item.relatedCertId) {
        actions.push(`
          <button type="button" class="exp-row-detail-btn" id="exp-open-related-cert" data-cert-id="${item.relatedCertId}">
            <span>${tExp.view_certificate}</span>
            <svg class="inline-ext-arrow" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M1 13L13 1M13 1H3.5M13 1V10.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        `);
      }
      expDmActions.innerHTML = actions.join("");
      expDmActions.style.display = actions.length ? "flex" : "none";

      const relCertBtn = document.getElementById("exp-open-related-cert");
      if (relCertBtn) {
        relCertBtn.addEventListener("click", () => {
          const targetId = relCertBtn.getAttribute("data-cert-id");
          let certIdx = filteredCerts.findIndex((c) => c.id === targetId);
          if (certIdx === -1) {
            activeCertFilter = "all";
            document.querySelectorAll("[data-cert-filter]").forEach((b) => {
              b.classList.toggle("active", b.getAttribute("data-cert-filter") === "all");
            });
            renderCertificates(getSavedLanguage());
            certIdx = filteredCerts.findIndex((c) => c.id === targetId);
          }
          if (certIdx !== -1) openLightbox(certIdx);
        });
      }
    }

    const dmCard = expModal?.querySelector(".cert-lightbox-card");
    if (dmCard) dmCard.scrollTop = 0;
  }

  function openExpDetailModal(index) {
    if (!expModal || !filteredExps.length) return;
    if (lightbox && lightbox.classList.contains("open")) closeLightbox(true);
    activeExpModalIdx = (index + filteredExps.length) % filteredExps.length;
    updateExpModalContent();
    expModal.classList.add("open");
    expModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    if (lenis) lenis.stop();
  }

  function closeExpDetailModal(keepScrollLocked = false) {
    if (!expModal) return;
    expModal.classList.remove("open");
    expModal.setAttribute("aria-hidden", "true");
    if (!keepScrollLocked) {
      document.body.classList.remove("modal-open");
      if (lenis) lenis.start();
    }
  }

  function stepExperience(delta) {
    if (!filteredExps.length) return;
    activeExpModalIdx = (activeExpModalIdx + delta + filteredExps.length) % filteredExps.length;
    slideModalTransition(expModal, delta >= 0 ? 1 : -1, updateExpModalContent);
  }

  if (expDmPrev) expDmPrev.addEventListener("click", () => stepExperience(-1));
  if (expDmNext) expDmNext.addEventListener("click", () => stepExperience(1));
  if (expDmClose) expDmClose.addEventListener("click", () => closeExpDetailModal(false));
  if (expModal) {
    expModal.addEventListener("click", (e) => {
      if (e.target === expModal) closeExpDetailModal(false);
    });
  }

  document.addEventListener("keydown", (e) => {
    const certOpen = lightbox && lightbox.classList.contains("open");
    const expOpen = expModal && expModal.classList.contains("open");
    if (!certOpen && !expOpen) return;

    if (e.key === "Escape") {
      if (certOpen) closeLightbox(false);
      if (expOpen) closeExpDetailModal(false);
    } else if (e.key === "ArrowLeft") {
      if (certOpen) stepCertificate(-1);
      else if (expOpen) stepExperience(-1);
    } else if (e.key === "ArrowRight") {
      if (certOpen) stepCertificate(1);
      else if (expOpen) stepExperience(1);
    }
  });

  // Experience Filter Clicks
  document.querySelectorAll("[data-exp-filter]").forEach((btnWrap) => {
    btnWrap.addEventListener("click", () => {
      const f = btnWrap.getAttribute("data-exp-filter");
      if (!f || f === activeExpFilter) return;
      activeExpFilter = f;
      document.querySelectorAll("[data-exp-filter]").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-exp-filter") === f);
      });
      renderExperience(getSavedLanguage());
    });
  });

  // Certificate Filter Clicks
  document.querySelectorAll("[data-cert-filter]").forEach((btnWrap) => {
    btnWrap.addEventListener("click", () => {
      const f = btnWrap.getAttribute("data-cert-filter");
      if (!f || f === activeCertFilter) return;
      activeCertFilter = f;
      document.querySelectorAll("[data-cert-filter]").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-cert-filter") === f);
      });
      renderCertificates(getSavedLanguage());
    });
  });

  // Initial render
  const initialLang = getSavedLanguage();
  renderExperience(initialLang);
  renderEducation(initialLang);
  renderCertificates(initialLang);

  window.addEventListener("languageChanged", (e) => {
    const lang = e.detail?.lang || getSavedLanguage();
    renderExperience(lang);
    renderEducation(lang);
    renderCertificates(lang);
    if (lightbox && lightbox.classList.contains("open")) {
      updateLightboxContent();
    }
    if (expModal && expModal.classList.contains("open")) {
      updateExpModalContent();
    }
  });

  initFooterCurvedReveal();
  initPageScrollReveals();
});

function runExperienceRecapIntro(lenis) {
  const screen = document.getElementById("loading-screen");
  const wordsWrap = document.getElementById("loading-words");
  const overlay = document.getElementById("exp-recap-overlay");
  const video = document.getElementById("exp-recap-video");
  const controls = document.getElementById("exp-recap-controls");
  const muteBtn = document.getElementById("exp-recap-mute-btn");
  const muteLabel = document.getElementById("exp-recap-mute-label");
  const skipBtn = document.getElementById("exp-recap-skip-btn");
  const progressFill = document.getElementById("exp-recap-progress-fill");
  const bottomCurve = overlay ? overlay.querySelector(".rounded-div-wrap.bottom") : null;

  if (!overlay || !video) {
    runSubpageEntryCurtain(lenis);
    return null;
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

  const startPlayback = async (forceUnmuted = false) => {
    video.currentTime = 0;
    if (!forceUnmuted && userPrefersMuted) {
      video.muted = true;
      try { await video.play(); } catch {}
      syncMuteUI();
      return;
    }

    try {
      video.muted = false;
      video.volume = 0.85;
      await video.play();
      browserForcedMute = false;
    } catch {
      browserForcedMute = true;
      video.muted = true;
      try { await video.play(); } catch {}
      window.addEventListener("pointerdown", unlockAudioOnFirstGesture, true);
      window.addEventListener("keydown", unlockAudioOnFirstGesture, true);
    }
    syncMuteUI();
  };

  const exitToExperience = () => {
    if (hasExited) return;
    hasExited = true;
    cleanupGestureUnlock();

    const onceIns = document.querySelectorAll(".once-in");
    const exitTl = gsap.timeline({
      onComplete: () => {
        try { video.pause(); } catch {}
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
    if (!video.muted && video.volume > 0) {
      exitTl.to(video, { volume: 0, duration: 0.45, ease: "power2.out" }, 0);
    }
    exitTl.to(overlay, { y: "-120%", duration: 0.9, ease: "power4.inOut" }, 0.08);
    if (bottomCurve) {
      exitTl.to(bottomCurve, { height: "0vh", duration: 0.9, ease: "power4.inOut" }, 0.08);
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

  const replayWithSound = () => {
    hasExited = false;
    overlay.classList.remove("is-hidden");
    if (lenis) lenis.stop();
    document.body.classList.add("is-loading");
    if (progressFill) progressFill.style.width = "0%";
    if (bottomCurve) gsap.set(bottomCurve, { height: "10vh" });
    gsap.set(video, { opacity: 1, scale: 1 });
    gsap.fromTo(
      overlay,
      { y: "-105%" },
      {
        y: "0%",
        duration: 0.78,
        ease: "power4.out",
        onComplete: () => {
          startPlayback(true);
        },
      }
    );
    if (controls) {
      gsap.fromTo(controls, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.55, delay: 0.25, ease: "power3.out" });
    }
  };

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
  if (skipBtn) skipBtn.addEventListener("click", exitToExperience);
  video.addEventListener("ended", exitToExperience);
  video.addEventListener("error", exitToExperience);
  video.addEventListener("timeupdate", () => {
    if (progressFill && video.duration) {
      progressFill.style.width = `${Math.min(100, (video.currentTime / video.duration) * 100).toFixed(2)}%`;
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !hasExited) {
      exitToExperience();
    }
  });

  if (screen) gsap.set(screen, { y: "0%", opacity: 1 });

  let bounceChars = [];
  if (wordsWrap) {
    const labelSpan = wordsWrap.querySelector('span[data-i18n="nav.experience"]');
    if (labelSpan) {
      const wordText = (labelSpan.textContent || "Experience").trim();
      labelSpan.innerHTML = Array.from(wordText)
        .map(
          (ch, idx) =>
            `<span class="work-bounce-char" style="--char-i:${idx}">${ch === " " ? "&nbsp;" : ch}</span>`
        )
        .join("");
      bounceChars = Array.from(labelSpan.querySelectorAll(".work-bounce-char"));
    }
    wordsWrap.classList.add("is-bouncing");
    gsap.fromTo(wordsWrap, { opacity: 0 }, { opacity: 1, duration: 0.28, ease: "power2.out" });
  }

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

    if (wordsWrap) wordsWrap.classList.remove("is-bouncing");
    if (bounceChars.length) {
      bounceChars.forEach((ch) => { ch.style.animation = "none"; });
      revealTl.to(bounceChars, {
        y: -18,
        opacity: 0,
        duration: 0.32,
        stagger: 0.032,
        ease: "power2.in",
      });
    }
    if (wordsWrap) {
      revealTl.to(wordsWrap, { opacity: 0, duration: 0.24, ease: "power2.in" }, bounceChars.length ? "-=0.18" : 0);
    }

    revealTl.add(() => { startPlayback(false); });

    if (screen) {
      const screenBottomCurve = screen.querySelector(".rounded-div-wrap.bottom");
      if (screenBottomCurve) gsap.set(screenBottomCurve, { height: "0vh" });
      revealTl.to(
        screen,
        {
          opacity: 0,
          duration: 0.65,
          ease: "power2.inOut",
          onComplete: () => { gsap.set(screen, { y: "-125%", opacity: 1 }); },
        },
        "+=0.02"
      );
    }

    revealTl.to(video, { opacity: 1, scale: 1, duration: 0.95, ease: "power3.out" }, "<0.05");
    if (controls) {
      revealTl.to(controls, { opacity: 1, y: 0, duration: 0.65, ease: "power3.out" }, "-=0.45");
    }
  });

  window.addEventListener("languageChanged", syncMuteUI);
  return { replayWithSound };
}
