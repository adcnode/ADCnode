/**
 * ADCnode Page Loading & Scroll Reveal Animations
 * - Branded ADCnode intro loader (auto-dismisses fast, never blocks content)
 * - Smooth top mint progress bar when navigating between internal pages
 * - Gentle IntersectionObserver fade-up reveal for sections & cards
 * Respects prefers-reduced-motion automatically.
 */
(function () {
  "use strict";

  var prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) return;

  // 1. Inject branded page loader immediately
  var loader = document.createElement("div");
  loader.className = "adc-page-loader";
  loader.setAttribute("aria-hidden", "true");
  loader.innerHTML =
    '<div class="adc-loader-inner">' +
    '  <div class="adc-loader-logo-wrap">' +
    '    <img src="assets/logo.png" alt="" width="800" height="168">' +
    '  </div>' +
    '  <div class="adc-loader-bar"><span></span></div>' +
    '</div>';

  // Top progress bar for internal link navigation
  var navBar = document.createElement("div");
  navBar.className = "adc-nav-progress";
  navBar.setAttribute("aria-hidden", "true");

  if (document.body) {
    document.body.appendChild(loader);
    document.body.appendChild(navBar);
  } else {
    document.addEventListener("DOMContentLoaded", function () {
      document.body.appendChild(loader);
      document.body.appendChild(navBar);
    });
  }

  var startTime = performance.now();
  var dismissed = false;

  function dismissLoader() {
    if (dismissed) return;
    dismissed = true;
    var elapsed = performance.now() - startTime;
    var wait = Math.max(0, 380 - elapsed);
    window.setTimeout(function () {
      loader.classList.add("is-hidden");
      window.setTimeout(function () {
        if (loader.parentNode) loader.parentNode.removeChild(loader);
      }, 420);
    }, wait);
  }

  if (document.readyState === "complete") {
    dismissLoader();
  } else {
    window.addEventListener("load", dismissLoader, { once: true });
    // Safety cap so slow networks/images never block the page
    window.setTimeout(dismissLoader, 1800);
  }

  // Handle back/forward bfcache cleanly
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) {
      loader.classList.add("is-hidden");
      navBar.classList.remove("is-active");
      document.body.classList.remove("is-navigating");
    }
  });

  // 2. Smooth progress bar & subtle exit fade on internal page links
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    var link = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!link) return;

    var href = link.getAttribute("href") || "";
    if (
      !href ||
      href.charAt(0) === "#" ||
      href.indexOf("mailto:") === 0 ||
      href.indexOf("tel:") === 0 ||
      href.indexOf("javascript:") === 0 ||
      link.target === "_blank" ||
      link.hasAttribute("download")
    ) {
      return;
    }

    var destUrl;
    try {
      destUrl = new URL(href, window.location.href);
    } catch (_err) {
      return;
    }
    if (destUrl.origin !== window.location.origin) return;
    if (destUrl.pathname === window.location.pathname && destUrl.search === window.location.search) {
      return;
    }

    e.preventDefault();
    navBar.classList.add("is-active");
    document.body.classList.add("is-navigating");
    window.setTimeout(function () {
      window.location.href = destUrl.href;
    }, 180);
  });

  // 3. Subtle scroll-in reveal for sections & cards below the fold
  function setupScrollReveal() {
    if (!("IntersectionObserver" in window)) return;

    var targets = document.querySelectorAll(
      ".category-link-card, .feature-card, .step-card, .why-card, .lead-card, .final-cta-card, .payment-box, .payment-gate-card, .faq-item, .order-info-box, .belief-card, .contact-detail-item, .contact-form-card, .legal-card, .cta-band"
    );

    if (!targets.length) return;

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );

    targets.forEach(function (el, idx) {
      var rect = el.getBoundingClientRect();
      // Keep above-the-fold items immediately visible
      if (rect.top < window.innerHeight * 0.92) {
        el.classList.add("is-revealed");
      } else {
        el.classList.add("adc-reveal");
        el.style.transitionDelay = Math.min((idx % 5) * 55, 220) + "ms";
        observer.observe(el);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupScrollReveal);
  } else {
    setupScrollReveal();
  }
})();
