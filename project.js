import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projectsData } from "./data.js";
import {
  initI18n,
  getSavedLanguage,
  getProjectDescription,
  getProjectRole,
  getProjectDate,
} from "./i18n.js";
import {
  initThemeToggle,
  initSmoothScroll,
  initMagneticButtons,
  initNavigationDrawer,
  bindTransitionLinks,
  runSubpageEntryCurtain,
  initLocalTimeClock,
  initFooterCurvedReveal,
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

  // Resolve project from /portfolio/:slug or ?id=
  const urlParams = new URLSearchParams(window.location.search);
  const idParam = urlParams.get("id");
  let id = idParam !== null ? parseInt(idParam, 10) : null;

  const pathParts = window.location.pathname.split("/").filter(Boolean);
  if (pathParts[0] === "portfolio" && pathParts[1]) {
    const foundIndex = projectsData.findIndex((p) => p.slug === pathParts[1]);
    if (foundIndex !== -1) id = foundIndex;
  }

  if (id === null || isNaN(id) || !projectsData[id]) {
    id = 0;
  }

  const project = projectsData[id];
  const loadingName = document.getElementById("loading-case-name");
  if (loadingName) loadingName.textContent = project.title;

  const allCount = document.getElementById("all-work-count");
  if (allCount) allCount.textContent = String(projectsData.length);

  // Title
  const titleEl = document.getElementById("pm-banner-title");
  if (titleEl) {
    titleEl.textContent = project.title;
    if (project.title.length > 14) {
      titleEl.classList.add("title-long");
    }
  }

  // Localized Metadata + SEO
  const updateProjectDetails = (lang = getSavedLanguage()) => {
    const projectDesc = getProjectDescription(project, lang);
    const projectRole = getProjectRole(project, lang);
    const projectDate = getProjectDate(project, lang);

    const descEl = document.getElementById("pm-desc");
    if (descEl) descEl.textContent = projectDesc;

    const roleEl = document.getElementById("pm-role");
    if (roleEl) roleEl.textContent = projectRole;

    const yearEl = document.getElementById("pm-year");
    if (yearEl) yearEl.textContent = projectDate;

    const pageTitle = `${project.title} — Karya Faiz (Faiz Az-Zahra)`;
    document.title = pageTitle;

    const setMeta = (elId, attr, val) => {
      const el = document.getElementById(elId);
      if (el) el.setAttribute(attr, val);
    };

    const siteOrigin = "https://www.faizportfolio.my.id";
    const projectUrl = `${siteOrigin}/portfolio/${project.slug}`;
    const imgPath = project.image?.startsWith("/") ? project.image : `/${project.image || "og-preview.jpg"}`;
    const fullImg = `${siteOrigin}${imgPath}`;

    setMeta("meta-desc", "content", `${projectDesc} — Karya Faiz (Faiz Az-Zahra Winanto Putra).`);
    setMeta("canonical-link", "href", projectUrl);
    setMeta("og-url", "content", projectUrl);
    setMeta("og-title", "content", pageTitle);
    setMeta("og-desc", "content", projectDesc);
    setMeta("og-img", "content", fullImg);
    setMeta("twitter-url", "content", projectUrl);
    setMeta("twitter-title", "content", pageTitle);
    setMeta("twitter-desc", "content", projectDesc);
    setMeta("twitter-img", "content", fullImg);

    const jsonLdEl = document.getElementById("project-jsonld");
    if (jsonLdEl) {
      jsonLdEl.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "CreativeWork",
            "@id": `${projectUrl}#work`,
            name: project.title,
            headline: `${project.title} — Karya Faiz (Faiz Az-Zahra)`,
            description: projectDesc,
            url: projectUrl,
            image: fullImg,
            author: {
              "@type": "Person",
              "@id": `${siteOrigin}/#person`,
              name: "Faiz Az-Zahra Winanto Putra",
              alternateName: "Faiz",
              url: `${siteOrigin}/`,
            },
            creator: { "@id": `${siteOrigin}/#person` },
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Faiz", item: `${siteOrigin}/` },
              { "@type": "ListItem", position: 2, name: "Portfolio", item: `${siteOrigin}/portfolio` },
              { "@type": "ListItem", position: 3, name: project.title, item: projectUrl },
            ],
          },
        ],
      });
    }
  };

  updateProjectDetails(getSavedLanguage());
  window.addEventListener("languageChanged", (e) => {
    updateProjectDetails(e.detail?.lang || getSavedLanguage());
  });

  // Live Site Floating Circle Button
  const liveWrap = document.getElementById("case-live-circle-wrap");
  const liveLink = document.getElementById("pm-link");
  if (project.link && liveLink) {
    liveLink.href = project.link;
  } else if (liveWrap) {
    liveWrap.style.display = "none";
  }

  // Hero Parallax Banner Image
  const bannerBg = document.getElementById("pm-banner-bg");
  if (bannerBg && project.image) {
    bannerBg.style.backgroundImage = `url(${project.image})`;
    gsap.fromTo(
      bannerBg,
      { yPercent: -8 },
      {
        yPercent: 8,
        ease: "none",
        scrollTrigger: {
          trigger: ".case-banner-frame",
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      }
    );
  }

  // Render Device Mockups & Gallery
  const galleryWrapper = document.getElementById("pm-image-wrapper");
  if (galleryWrapper) {
    galleryWrapper.innerHTML = "";
    const imagesToRender = (
      project.detailImages && project.detailImages.length > 0
        ? project.detailImages
        : project.image
          ? [project.image]
          : []
    ).filter(Boolean);

    const isVideoFile = (src) => /\.(mp4|webm|ogg)$/i.test(src);
    const makeMediaTag = (src, alt, eager = false) =>
      isVideoFile(src)
        ? `<video src="${src}" autoplay loop muted playsinline></video>`
        : `<img src="${src}" alt="${alt}"${eager ? "" : ' loading="lazy"'} decoding="async" />`;

    const mockupType = project.mockupType || "laptop";

    if (mockupType === "phone") {
      const stage = document.createElement("div");
      stage.className = "case-matte-stage";
      const phonesHtml = imagesToRender
        .slice(0, 3)
        .map(
          (src, idx) => `
          <div class="phone-mockup">
            <div class="phone-screen">
              <div class="phone-dynamic-island"></div>
              <div class="phone-content">
                ${makeMediaTag(src, `${project.title} Mobile Preview ${idx + 1}`)}
              </div>
            </div>
          </div>
        `
        )
        .join("");
      stage.innerHTML = `<div class="pm-mockups-row">${phonesHtml}</div>`;
      galleryWrapper.appendChild(stage);

      imagesToRender.slice(3).forEach((src, idx) => {
        const flat = document.createElement("div");
        flat.className = "case-flat-media";
        flat.innerHTML = makeMediaTag(src, `${project.title} Detail ${idx + 4}`);
        galleryWrapper.appendChild(flat);
      });
    } else {
      imagesToRender.forEach((src, idx) => {
        if (idx === 0) {
          const stage = document.createElement("div");
          stage.className = "case-matte-stage";
          stage.innerHTML = `
            <div class="laptop-mockup">
              <div class="laptop-screen">
                <div class="laptop-camera"></div>
                <div class="laptop-content">
                  ${makeMediaTag(src, `${project.title} Preview`, true)}
                </div>
              </div>
              <div class="laptop-base">
                <div class="laptop-notch"></div>
              </div>
            </div>
          `;
          galleryWrapper.appendChild(stage);
        } else {
          const stage = document.createElement("div");
          stage.className = "case-matte-stage";
          stage.innerHTML = `<div class="case-flat-media">${makeMediaTag(
            src,
            `${project.title} Detail ${idx + 1}`
          )}</div>`;
          galleryWrapper.appendChild(stage);
        }
      });
    }
  }

  // Next Case Footer Setup
  const nextIndex = (id + 1) % projectsData.length;
  const nextProject = projectsData[nextIndex];
  const nextBtn = document.getElementById("next-case-btn");
  const nextTitle = document.getElementById("next-case-title");
  const nextImg = document.getElementById("next-case-img");

  if (nextProject) {
    if (nextTitle) nextTitle.textContent = nextProject.title;
    if (nextImg) {
      nextImg.src = nextProject.image;
      nextImg.alt = nextProject.title;
    }
    if (nextBtn) {
      nextBtn.href = `/portfolio/${nextProject.slug}`;
      nextBtn.setAttribute("data-transition-label", nextProject.title);
    }
  }

  bindTransitionLinks();
  initFooterCurvedReveal();
  initPageScrollReveals();
  runSubpageEntryCurtain(lenis);
});
