/**
 * ADCnode Interactive Cursor Animation
 * Adds a subtle mint-emerald trailing ring, hover expansion, fast-move dot trail,
 * and click burst ripple on desktop fine-pointer devices.
 * Automatically disabled on touch devices and when prefers-reduced-motion is set.
 */
(function () {
  "use strict";

  var isFinePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
  var prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!isFinePointer || prefersReduced) return;

  var ring = document.createElement("div");
  ring.className = "adc-cursor-ring";
  ring.setAttribute("aria-hidden", "true");

  var dot = document.createElement("div");
  dot.className = "adc-cursor-dot";
  dot.setAttribute("aria-hidden", "true");

  document.body.appendChild(ring);
  document.body.appendChild(dot);

  var mouseX = -100;
  var mouseY = -100;
  var ringX = -100;
  var ringY = -100;
  var visible = false;
  var lastTrailTime = 0;
  var lastTrailX = 0;
  var lastTrailY = 0;

  var INTERACTIVE_SELECTOR =
    "a, button, summary, input, select, textarea, [role='tab'], .category-link-card, .project-card, .college-logo-card";

  function showCursor() {
    if (!visible) {
      visible = true;
      ring.classList.add("is-visible");
      dot.classList.add("is-visible");
    }
  }

  function spawnTrailDot(x, y) {
    var el = document.createElement("span");
    el.className = "adc-cursor-trail";
    el.setAttribute("aria-hidden", "true");
    el.style.left = x + "px";
    el.style.top = y + "px";
    document.body.appendChild(el);
    window.setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 450);
  }

  function spawnClickBurst(x, y) {
    // Expanding ring ripple
    var ripple = document.createElement("span");
    ripple.className = "adc-click-ripple";
    ripple.setAttribute("aria-hidden", "true");
    ripple.style.left = x + "px";
    ripple.style.top = y + "px";
    document.body.appendChild(ripple);
    window.setTimeout(function () {
      if (ripple.parentNode) ripple.parentNode.removeChild(ripple);
    }, 600);

    // Subtle radial mint sparks
    var count = 6;
    for (var i = 0; i < count; i++) {
      var angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      var dist = 20 + Math.random() * 14;
      var spark = document.createElement("span");
      spark.className = "adc-click-spark";
      spark.setAttribute("aria-hidden", "true");
      spark.style.left = x + "px";
      spark.style.top = y + "px";
      spark.style.setProperty("--dx", Math.cos(angle) * dist + "px");
      spark.style.setProperty("--dy", Math.sin(angle) * dist + "px");
      document.body.appendChild(spark);
      (function (node) {
        window.setTimeout(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 520);
      })(spark);
    }
  }

  document.addEventListener("pointermove", function (e) {
    if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.transform = "translate3d(" + mouseX + "px, " + mouseY + "px, 0) translate(-50%, -50%)";
    showCursor();

    var now = performance.now();
    var dx = mouseX - lastTrailX;
    var dy = mouseY - lastTrailY;
    if (now - lastTrailTime > 36 && dx * dx + dy * dy > 160) {
      lastTrailTime = now;
      lastTrailX = mouseX;
      lastTrailY = mouseY;
      spawnTrailDot(mouseX, mouseY);
    }
  }, { passive: true });

  document.addEventListener("pointerover", function (e) {
    if (e.target && e.target.closest && e.target.closest(INTERACTIVE_SELECTOR)) {
      ring.classList.add("is-hover");
      dot.classList.add("is-hover");
    } else {
      ring.classList.remove("is-hover");
      dot.classList.remove("is-hover");
    }
  }, { passive: true });

  document.addEventListener("pointerdown", function (e) {
    if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    ring.classList.add("is-down");
    spawnClickBurst(e.clientX, e.clientY);
  }, { passive: true });

  document.addEventListener("pointerup", function () {
    ring.classList.remove("is-down");
  }, { passive: true });

  document.addEventListener("pointerleave", function () {
    visible = false;
    ring.classList.remove("is-visible");
    dot.classList.remove("is-visible");
  });

  // Smooth spring-lagged ring follow loop
  function tick() {
    ringX += (mouseX - ringX) * 0.18;
    ringY += (mouseY - ringY) * 0.18;
    ring.style.transform = "translate3d(" + ringX + "px, " + ringY + "px, 0) translate(-50%, -50%)";
    window.requestAnimationFrame(tick);
  }
  window.requestAnimationFrame(tick);
})();
