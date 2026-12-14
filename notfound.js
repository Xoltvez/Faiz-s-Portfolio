import { gsap } from "gsap";
import { initI18n } from "./i18n.js";
import {
  initThemeToggle,
  initMagneticButtons,
  initNavigationDrawer,
  bindTransitionLinks,
  initLocalTimeClock,
} from "./core.js";

document.addEventListener("DOMContentLoaded", () => {
  initI18n();
  initThemeToggle();
  initMagneticButtons();
  initNavigationDrawer(null, { triggerOffset: 99999 });
  initLocalTimeClock();
  bindTransitionLinks();

  // Display attempted path cleanly
  const pathText = document.getElementById("nf-path-text");
  if (pathText) {
    const p = window.location.pathname || "/404";
    pathText.textContent = p === "/404.html" ? "/404" : p;
  }

  // Smooth editorial entrance
  const animItems = document.querySelectorAll(".nf-anim");
  if (animItems.length) {
    gsap.fromTo(
      animItems,
      { y: 28, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.78,
        stagger: 0.075,
        ease: "power3.out",
        clearProps: "transform",
      }
    );
  }
});
