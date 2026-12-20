/**
 * ADCnode Storefront Script
 * Handles catalog rendering, category filtering, dynamic UPI QR modal,
 * WhatsApp deep links, and accessible form validation.
 */
(function () {
  "use strict";

  var STORAGE_CONFIG_KEY = "adcnode_custom_config_v1";
  var STORAGE_PROJECTS_KEY = "adcnode_custom_projects_v1";

  function loadConfig() {
    var base = window.ADCNODE_CONFIG || {};
    try {
      var saved = localStorage.getItem(STORAGE_CONFIG_KEY);
      if (saved) {
        var merged = Object.assign({}, base, JSON.parse(saved));
        if (!merged.whatsappNumber) merged.whatsappNumber = base.whatsappNumber;
        if (!merged.phoneDisplay || merged.phoneDisplay === "[I will add my number]") {
          merged.phoneDisplay = base.phoneDisplay;
        }
        if (!merged.upiId || merged.upiId === "adcnode@upi") {
          merged.upiId = base.upiId;
        }
        return merged;
      }
    } catch (e) {
      // Ignore storage read errors
    }
    return base;
  }

  function loadProjects() {
    var base = Array.isArray(window.ADCNODE_PROJECTS) ? window.ADCNODE_PROJECTS : [];
    try {
      var saved = localStorage.getItem(STORAGE_PROJECTS_KEY);
      if (saved) {
        var parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      // Ignore storage read errors
    }
    return base;
  }

  var config = loadConfig();
  var categories = Array.isArray(window.ADCNODE_CATEGORIES) ? window.ADCNODE_CATEGORIES : [];
  var projects = loadProjects();
  var activeCategory = getInitialCategory();
  var currentModalProject = null;

  function getInitialCategory() {
    try {
      var params = new URLSearchParams(window.location.search);
      var requested = params.get("category");
      if (requested) {
        for (var i = 0; i < categories.length; i++) {
          if (categories[i].id === requested) return requested;
        }
      }
    } catch (e) {
      // Ignore invalid URL query strings
    }
    return "all";
  }

  function formatINR(amount) {
    var num = Number(amount) || 0;
    return "\u20B9" + num.toLocaleString("en-IN");
  }

  function buildWhatsAppUrl(messageText) {
    var cleanNumber = String(config.whatsappNumber || "").replace(/[^\d]/g, "");
    var encoded = encodeURIComponent(messageText || config.whatsappDefaultMessage || "Hi ADCnode, I would like to enquire about a project kit.");
    if (cleanNumber.length >= 10) {
      return "https://wa.me/" + cleanNumber + "?text=" + encoded;
    }
    // Fallback if owner hasn't added number yet
    return "https://wa.me/?text=" + encoded;
  }

  function buildUpiUri(amount, note) {
    var pa = encodeURIComponent(config.upiId || "adcnode@pthdfc");
    var pn = encodeURIComponent(config.upiPayeeName || "ADCnode");
    var tn = encodeURIComponent(note || "ADCnode Project Kit");
    var uri = "upi://pay?pa=" + pa + "&pn=" + pn + "&cu=INR&tn=" + tn;
    if (amount && Number(amount) > 0) {
      uri += "&am=" + Number(amount).toFixed(2);
    }
    return uri;
  }

  function getCategoryLabel(categoryId) {
    for (var i = 0; i < categories.length; i++) {
      if (categories[i].id === categoryId) return categories[i].label;
    }
    return categoryId;
  }

  // Bespoke technical SVG schematic placeholders (zero stock images, zero heavy assets)
  function createPlaceholderSvg(project) {
    var cat = project.category;
    var label = getCategoryLabel(cat);
    var altText = project.name + " kit schematic placeholder";

    var schematic = "";
    if (cat === "iot") {
      schematic =
        '<rect x="64" y="42" width="112" height="66" rx="4" fill="#ffffff" stroke="#0B3B36" stroke-width="1.8"/>' +
        '<text x="120" y="72" text-anchor="middle" font-size="11" font-weight="700" fill="#0B3B36" font-family="sans-serif">MCU + Wi-Fi</text>' +
        '<text x="120" y="88" text-anchor="middle" font-size="9" fill="#5F7874" font-family="monospace">ADC -&gt; NODE</text>' +
        '<circle cx="42" cy="75" r="10" fill="#ffffff" stroke="#12B886" stroke-width="1.8"/>' +
        '<line x1="52" y1="75" x2="64" y2="75" stroke="#0B3B36" stroke-width="1.8"/>' +
        '<path d="M188 64a16 16 0 0 1 0 22M196 56a26 26 0 0 1 0 38" fill="none" stroke="#12B886" stroke-width="1.8" stroke-linecap="round"/>' +
        '<line x1="176" y1="75" x2="184" y2="75" stroke="#0B3B36" stroke-width="1.8"/>';
    } else if (cat === "arduino") {
      schematic =
        '<rect x="68" y="40" width="104" height="70" rx="4" fill="#ffffff" stroke="#0B3B36" stroke-width="1.8"/>' +
        '<text x="120" y="72" text-anchor="middle" font-size="11" font-weight="700" fill="#0B3B36" font-family="sans-serif">ARDUINO</text>' +
        '<text x="120" y="88" text-anchor="middle" font-size="9" fill="#5F7874" font-family="monospace">D0-D13 / A0-A5</text>' +
        '<path d="M52 55h16M52 75h16M52 95h16M172 55h16M172 75h16M172 95h16" stroke="#12B886" stroke-width="2" stroke-linecap="round"/>';
    } else if (cat === "rpi") {
      schematic =
        '<rect x="64" y="38" width="112" height="74" rx="5" fill="#ffffff" stroke="#0B3B36" stroke-width="1.8"/>' +
        '<rect x="76" y="48" width="24" height="10" rx="2" fill="#12B886"/>' +
        '<rect x="106" y="48" width="58" height="8" rx="1" fill="#D7EAE4" stroke="#0B3B36" stroke-width="1"/>' +
        '<text x="120" y="80" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0B3B36" font-family="sans-serif">PI / PICO</text>' +
        '<text x="120" y="96" text-anchor="middle" font-size="9" fill="#5F7874" font-family="monospace">PYTHON / GPIO</text>';
    } else if (cat === "embedded") {
      schematic =
        '<rect x="76" y="40" width="88" height="70" rx="4" fill="#ffffff" stroke="#0B3B36" stroke-width="1.8"/>' +
        '<text x="120" y="72" text-anchor="middle" font-size="11" font-weight="700" fill="#0B3B36" font-family="sans-serif">CONTROLLER</text>' +
        '<text x="120" y="88" text-anchor="middle" font-size="9" fill="#5F7874" font-family="monospace">GPIO / PWM</text>' +
        '<path d="M58 55h18M58 75h18M58 95h18M164 55h18M164 75h18M164 95h18" stroke="#12B886" stroke-width="2" stroke-linecap="round"/>';
    } else if (cat === "electrical") {
      schematic =
        '<rect x="74" y="42" width="92" height="66" rx="4" fill="#ffffff" stroke="#0B3B36" stroke-width="1.8"/>' +
        '<path d="M44 75 Q52 55 60 75 T74 75" fill="none" stroke="#12B886" stroke-width="2"/>' +
        '<text x="120" y="72" text-anchor="middle" font-size="11" font-weight="700" fill="#0B3B36" font-family="sans-serif">POWER / RELAY</text>' +
        '<text x="120" y="88" text-anchor="middle" font-size="9" fill="#5F7874" font-family="monospace">230V AC / DC</text>' +
        '<line x1="166" y1="75" x2="196" y2="75" stroke="#0B3B36" stroke-width="1.8"/>' +
        '<circle cx="198" cy="75" r="4" fill="#12B886"/>';
    } else {
      schematic =
        '<rect x="76" y="44" width="88" height="62" rx="4" fill="#ffffff" stroke="#0B3B36" stroke-width="1.8"/>' +
        '<circle cx="98" cy="75" r="9" fill="none" stroke="#12B886" stroke-width="1.8"/>' +
        '<line x1="115" y1="75" x2="148" y2="75" stroke="#0B3B36" stroke-width="1.8"/>' +
        '<circle cx="148" cy="75" r="4" fill="#0B3B36"/>' +
        '<text x="120" y="96" text-anchor="middle" font-size="9" fill="#5F7874" font-family="monospace">STARTER KIT</text>';
    }

    return (
      '<svg viewBox="0 0 240 150" width="240" height="150" role="img" aria-label="' +
      escapeHtml(altText) +
      '" style="width:100%;height:100%;">' +
      '<rect width="240" height="150" fill="#F1FAF6"/>' +
      '<path d="M0 30h240M0 60h240M0 90h240M0 120h240M40 0v150M80 0v150M120 0v150M160 0v150M200 0v150" stroke="#D7EAE4" stroke-width="0.7"/>' +
      schematic +
      "</svg>" +
      '<span class="project-placeholder-label">' +
      escapeHtml(label) +
      "</span>"
    );
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderCategoryTabs() {
    var container = document.getElementById("category-tabs");
    if (!container) return;

    var items = [{ id: "all", label: "All Projects" }].concat(categories);
    container.innerHTML = "";

    items.forEach(function (cat, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab-btn";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", activeCategory === cat.id ? "true" : "false");
      btn.setAttribute("tabindex", activeCategory === cat.id ? "0" : "-1");
      btn.dataset.category = cat.id;
      btn.textContent = cat.label;

      btn.addEventListener("click", function () {
        activeCategory = cat.id;
        renderCategoryTabs();
        renderProjects();
      });

      btn.addEventListener("keydown", function (e) {
        var nextIdx = idx;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % items.length;
        else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + items.length) % items.length;
        else return;

        e.preventDefault();
        activeCategory = items[nextIdx].id;
        renderCategoryTabs();
        renderProjects();
        var nextBtn = container.querySelector('[data-category="' + activeCategory + '"]');
        if (nextBtn) nextBtn.focus();
      });

      container.appendChild(btn);
    });
  }

  function createProjectCard(project) {
    var card = document.createElement("article");
    card.className = "project-card";

    var mediaHtml = "";
    if (project.image) {
      mediaHtml =
        '<img src="' +
        escapeHtml(project.image) +
        '" alt="' +
        escapeHtml(project.name + " project kit") +
        '" width="480" height="300" loading="lazy">';
    } else {
      mediaHtml = createPlaceholderSvg(project);
    }

    card.innerHTML =
      '<div class="project-media">' +
      mediaHtml +
      "</div>" +
      '<div class="project-body">' +
      '<div class="project-meta-row">' +
      '<span class="project-category-tag">' +
      escapeHtml(getCategoryLabel(project.category)) +
      "</span>" +
      (project.board
        ? '<span class="project-board-badge">' + escapeHtml(project.board) + "</span>"
        : "") +
      "</div>" +
      '<h3 class="project-title">' +
      escapeHtml(project.name) +
      "</h3>" +
      '<p class="project-desc">' +
      escapeHtml(project.description) +
      "</p>" +
      '<div class="project-footer">' +
      '<span class="project-price">' +
      escapeHtml(formatINR(project.price)) +
      "</span>" +
      '<div class="project-card-actions">' +
      '<button type="button" class="btn btn-outline btn-sm js-details-btn" aria-label="View details for ' +
      escapeHtml(project.name) +
      '">View Details</button>' +
      '<button type="button" class="btn btn-primary btn-sm js-buy-btn" aria-label="Buy ' +
      escapeHtml(project.name) +
      " for " +
      escapeHtml(formatINR(project.price)) +
      '">Buy Now</button>' +
      "</div>" +
      "</div>" +
      "</div>";

    var detailsBtn = card.querySelector(".js-details-btn");
    detailsBtn.addEventListener("click", function () {
      openDetailModal(project);
    });

    var buyBtn = card.querySelector(".js-buy-btn");
    buyBtn.addEventListener("click", function () {
      openPaymentModal(project);
    });

    return card;
  }

  function renderPopularProjects() {
    var container = document.getElementById("popular-projects-container");
    if (!container) return;
    container.innerHTML = "";

    var popularList = projects.filter(function (p) { return p.popular; }).slice(0, 6);
    if (popularList.length < 6) {
      projects.forEach(function (p) {
        if (popularList.length < 6 && popularList.indexOf(p) === -1) popularList.push(p);
      });
    }

    var grid = document.createElement("div");
    grid.className = "projects-grid projects-grid--popular";
    popularList.forEach(function (proj) {
      grid.appendChild(createProjectCard(proj));
    });
    container.appendChild(grid);
  }

  function renderProjects() {
    var container = document.getElementById("projects-container");
    if (!container) return;
    container.innerHTML = "";

    var visibleCategories = activeCategory === "all"
      ? categories
      : categories.filter(function (c) { return c.id === activeCategory; });

    visibleCategories.forEach(function (cat, idx) {
      var list = projects.filter(function (p) { return p.category === cat.id; });
      if (list.length === 0) return;

      var group = document.createElement("details");
      group.className = "category-group category-accordion";
      // Expand first section in "All" view or the selected single category
      if (activeCategory !== "all" || idx === 0) {
        group.setAttribute("open", "");
      }

      var summary = document.createElement("summary");
      summary.className = "category-heading category-accordion-summary";
      summary.innerHTML =
        '<span class="category-accordion-title">' +
        escapeHtml(cat.label) +
        "</span>" +
        '<span class="category-accordion-meta">' +
        '<span class="category-count">' +
        list.length +
        (list.length === 1 ? " kit" : " kits") +
        "</span>" +
        '<span class="category-accordion-icon" aria-hidden="true"></span>' +
        "</span>";

      var body = document.createElement("div");
      body.className = "category-accordion-body";

      var grid = document.createElement("div");
      grid.className = "projects-grid";
      list.forEach(function (proj) {
        grid.appendChild(createProjectCard(proj));
      });

      body.appendChild(grid);
      group.appendChild(summary);
      group.appendChild(body);
      container.appendChild(group);
    });
  }

  function populateProjectSelect() {
    var select = document.getElementById("contact-project");
    if (!select || select.tagName !== "SELECT") return;

    while (select.options.length > 1) {
      select.remove(1);
    }

    projects.forEach(function (p) {
      var opt = document.createElement("option");
      opt.value = p.name;
      opt.textContent = p.name + " (" + getCategoryLabel(p.category) + ")";
      select.appendChild(opt);
    });

    var customOpt = document.createElement("option");
    customOpt.value = "Custom Project / Not Listed";
    customOpt.textContent = "Custom Project / Not Listed";
    select.appendChild(customOpt);
  }

  function applyConfigDetails() {
    var phoneText = config.phoneDisplay || (config.whatsappNumber ? "+" + config.whatsappNumber : "+91 70105 30507");
    var phoneHref = "tel:+" + String(config.whatsappNumber || "917010530507").replace(/[^\d]/g, "");
    document.querySelectorAll(".js-phone-display").forEach(function (el) {
      el.textContent = phoneText;
      if (el.tagName === "A") {
        el.href = phoneHref;
      }
    });

    document.querySelectorAll(".js-whatsapp-link").forEach(function (el) {
      var msg = el.dataset.message || config.whatsappDefaultMessage;
      el.href = buildWhatsAppUrl(msg);
      el.target = "_blank";
      el.rel = "noopener noreferrer";
    });

    if (config.socialLinks) {
      document.querySelectorAll(".js-social-link").forEach(function (el) {
        var platform = el.dataset.platform;
        if (platform && config.socialLinks[platform]) {
          el.href = config.socialLinks[platform];
          el.target = "_blank";
          el.rel = "noopener noreferrer";
        }
      });
    }

    var upiEl = document.getElementById("display-upi-id");
    if (upiEl) upiEl.textContent = config.upiId || "adcnode@pthdfc";

    var generalQrEl = document.getElementById("general-upi-qr");
    if (generalQrEl && window.AdcnodeQR) {
      var generalUri = buildUpiUri(0, "ADCnode Project Kit");
      generalQrEl.innerHTML = window.AdcnodeQR.renderSVG(generalUri, "General UPI QR code for ADCnode");
    }

    var rzpWrap = document.getElementById("razorpay-general-wrap");
    var rzpLink = document.getElementById("razorpay-general-link");
    if (rzpWrap && rzpLink && config.razorpayPaymentLink) {
      rzpLink.href = config.razorpayPaymentLink;
      rzpWrap.hidden = false;
    }

    if (config.founderPhoto) {
      var photoSlot = document.getElementById("founder-photo-slot");
      if (photoSlot) {
        photoSlot.style.padding = "0";
        photoSlot.innerHTML =
          '<img src="' +
          escapeHtml(config.founderPhoto) +
          '" alt="Samathu Sri Muthazhagan, founder of ADCnode" width="1000" height="1502" style="width:100%;height:100%;object-fit:cover;object-position:center 18%;" loading="lazy">';
      }
    }
  }

  // =========================================================================
  // Project Detail Modal (<dialog>)
  // =========================================================================
  var detailDialog = null;
  var currentDetailProject = null;

  function ensureDetailDialog() {
    if (detailDialog) return detailDialog;
    var existing = document.getElementById("project-detail-dialog");
    if (existing) {
      detailDialog = existing;
      return detailDialog;
    }

    var wrap = document.createElement("div");
    wrap.innerHTML =
      '<dialog id="project-detail-dialog" class="payment-dialog detail-dialog" closedby="any" aria-labelledby="detail-dialog-title">' +
      '  <div class="dialog-header">' +
      '    <h2 id="detail-dialog-title" class="dialog-title">Project Details</h2>' +
      '    <button type="button" class="dialog-close-btn" id="detail-close-btn" aria-label="Close project details">' +
      '      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
      '        <line x1="18" y1="6" x2="6" y2="18"/>' +
      '        <line x1="6" y1="6" x2="18" y2="18"/>' +
      '      </svg>' +
      '    </button>' +
      '  </div>' +
      '  <div class="dialog-body detail-dialog-body">' +
      '    <div class="detail-tags" id="detail-tags"></div>' +
      '    <p class="detail-lead" id="detail-description"></p>' +
      '    <div class="detail-section" id="detail-how-wrap">' +
      '      <h3>How it works</h3>' +
      '      <ol id="detail-how-list"></ol>' +
      '    </div>' +
      '    <div class="detail-grid">' +
      '      <div class="detail-box" id="detail-learn-wrap">' +
      '        <h3>What you will learn</h3>' +
      '        <p id="detail-learn"></p>' +
      '      </div>' +
      '      <div class="detail-box" id="detail-components-wrap">' +
      '        <h3>Components list</h3>' +
      '        <p id="detail-components"></p>' +
      '      </div>' +
      '    </div>' +
      '    <div class="detail-box detail-box--mint">' +
      '      <h3>Included in the kit</h3>' +
      '      <p>Hardware, tested code, wiring diagram, project report, explanation call, and 30 days of online support.</p>' +
      '    </div>' +
      '    <p class="detail-good-for" id="detail-good-for-wrap"><strong>Good for:</strong> <span id="detail-good-for"></span></p>' +
      '    <div class="detail-footer">' +
      '      <div class="detail-price-wrap">' +
      '        <span class="detail-price-label">Kit price</span>' +
      '        <span class="detail-price" id="detail-price">₹0</span>' +
      '      </div>' +
      '      <div class="detail-actions">' +
      '        <a id="detail-whatsapp-btn" href="#" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp">Ask a question on WhatsApp</a>' +
      '        <button type="button" id="detail-buy-btn" class="btn btn-primary">Buy Now</button>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '</dialog>';

    document.body.appendChild(wrap.firstElementChild);
    detailDialog = document.getElementById("project-detail-dialog");

    document.getElementById("detail-close-btn").addEventListener("click", function () {
      detailDialog.close("dismiss");
    });

    document.getElementById("detail-buy-btn").addEventListener("click", function () {
      var proj = currentDetailProject;
      detailDialog.close();
      if (proj) openPaymentModal(proj);
    });

    if (!("closedBy" in HTMLDialogElement.prototype)) {
      var pressedOutside = false;
      var isOutside = function (e) {
        var r = detailDialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      detailDialog.addEventListener("pointerdown", function (e) { pressedOutside = isOutside(e); });
      detailDialog.addEventListener("pointerup", function (e) { if (pressedOutside && isOutside(e)) detailDialog.close(); });
    }

    return detailDialog;
  }

  function openDetailModal(project) {
    var dialog = ensureDetailDialog();
    currentDetailProject = project;

    document.getElementById("detail-dialog-title").textContent = project.name;
    document.getElementById("detail-description").textContent = project.fullDescription || project.description;
    document.getElementById("detail-price").textContent = formatINR(project.price);

    var tagsEl = document.getElementById("detail-tags");
    var tags = Array.isArray(project.tags) && project.tags.length
      ? project.tags
      : [getCategoryLabel(project.category)].concat(project.board ? [project.board] : []);
    tagsEl.innerHTML = tags.map(function (t) {
      return '<span class="detail-tag">' + escapeHtml(t) + "</span>";
    }).join("");

    var howWrap = document.getElementById("detail-how-wrap");
    var howList = document.getElementById("detail-how-list");
    if (Array.isArray(project.howItWorks) && project.howItWorks.length) {
      howList.innerHTML = project.howItWorks.map(function (step) {
        return "<li>" + escapeHtml(step) + "</li>";
      }).join("");
      howWrap.hidden = false;
    } else {
      howWrap.hidden = true;
    }

    var learnWrap = document.getElementById("detail-learn-wrap");
    if (project.whatYouLearn) {
      document.getElementById("detail-learn").textContent = project.whatYouLearn;
      learnWrap.hidden = false;
    } else {
      learnWrap.hidden = true;
    }

    var compWrap = document.getElementById("detail-components-wrap");
    if (project.components) {
      document.getElementById("detail-components").textContent = project.components;
      compWrap.hidden = false;
    } else {
      compWrap.hidden = true;
    }

    var goodWrap = document.getElementById("detail-good-for-wrap");
    if (project.goodFor) {
      document.getElementById("detail-good-for").textContent = project.goodFor;
      goodWrap.hidden = false;
    } else {
      goodWrap.hidden = true;
    }

    var waBtn = document.getElementById("detail-whatsapp-btn");
    waBtn.href = buildWhatsAppUrl("Hi ADCnode, I have a question about the \"" + project.name + "\" kit.");

    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  // =========================================================================
  // Payment Modal (<dialog>)
  // =========================================================================
  var paymentDialog = document.getElementById("payment-dialog");
  var stepPay = document.getElementById("payment-step-pay");
  var stepThanks = document.getElementById("payment-step-thanks");

  function openPaymentModal(project) {
    if (!paymentDialog) return;

    // Require login or sign up before purchasing any kit
    if (window.ADCnodeAuth && !window.ADCnodeAuth.isLoggedIn()) {
      window.ADCnodeAuth.requireAuth({
        message: "Please log in or sign up to buy \"" + project.name + "\".",
        onSuccess: function () {
          openPaymentModal(project);
        }
      });
      return;
    }

    currentModalProject = project;

    document.getElementById("modal-project-category").textContent = getCategoryLabel(project.category);
    document.getElementById("modal-project-name").textContent = project.name;
    document.getElementById("modal-project-price").textContent = formatINR(project.price);
    document.getElementById("modal-upi-id").textContent = config.upiId || "adcnode@pthdfc";
    document.getElementById("modal-upi-note").textContent = project.name;

    var paymentNote = "ADCnode - " + project.name;
    var upiUri = buildUpiUri(project.price, paymentNote);
    var qrWrap = document.getElementById("modal-upi-qr");
    if (qrWrap && window.AdcnodeQR) {
      qrWrap.innerHTML = window.AdcnodeQR.renderSVG(
        upiUri,
        "UPI QR code to pay " + formatINR(project.price) + " for " + project.name
      );
    }

    var intentLink = document.getElementById("modal-upi-intent");
    if (intentLink) intentLink.href = upiUri;

    var rzpBtn = document.getElementById("modal-razorpay-btn");
    if (rzpBtn) {
      if (config.razorpayPaymentLink) {
        rzpBtn.href = config.razorpayPaymentLink;
        rzpBtn.hidden = false;
      } else {
        rzpBtn.hidden = true;
      }
    }

    var user = window.ADCnodeAuth && window.ADCnodeAuth.getUser ? window.ADCnodeAuth.getUser() : null;
    var waMsg =
      "Hi ADCnode, I have paid " +
      formatINR(project.price) +
      " via UPI for the \"" +
      project.name +
      "\" kit. Attached is my payment screenshot.\nName: " +
      (user && user.name ? user.name : "") +
      "\nPhone: " +
      (user && user.phone ? user.phone : "") +
      "\nCollege: " +
      (user && user.college ? user.college : "");
    var waConfirm = document.getElementById("modal-whatsapp-confirm");
    if (waConfirm) {
      waConfirm.href = buildWhatsAppUrl(waMsg);
      waConfirm.target = "_blank";
      waConfirm.rel = "noopener noreferrer";
    }

    stepPay.hidden = false;
    stepThanks.hidden = true;

    if (typeof paymentDialog.showModal === "function") {
      paymentDialog.showModal();
    } else {
      paymentDialog.setAttribute("open", "");
    }
  }

  function setupPaymentModal() {
    if (!paymentDialog) return;

    var closeBtn = document.getElementById("dialog-close-btn");
    var paidBtn = document.getElementById("modal-paid-btn");
    var backBtn = document.getElementById("modal-back-to-qr");

    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        paymentDialog.close("dismiss");
      });
    }

    if (paidBtn) {
      paidBtn.addEventListener("click", function () {
        stepPay.hidden = true;
        stepThanks.hidden = false;
        var waBtn = document.getElementById("modal-whatsapp-confirm");
        if (waBtn) waBtn.focus();
      });
    }

    if (backBtn) {
      backBtn.addEventListener("click", function () {
        stepThanks.hidden = true;
        stepPay.hidden = false;
        paidBtn.focus();
      });
    }

    paymentDialog.addEventListener("close", function () {
      paymentDialog.returnValue = "";
    });

    // Fallback for light-dismiss where <dialog closedby="any"> is unsupported (Safari)
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      var pressedOutside = false;
      var isOutside = function (e) {
        var r = paymentDialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      paymentDialog.addEventListener("pointerdown", function (e) {
        pressedOutside = isOutside(e);
      });
      paymentDialog.addEventListener("pointerup", function (e) {
        if (pressedOutside && isOutside(e)) paymentDialog.close();
      });
    }
  }

  // =========================================================================
  // Copy UPI ID & Mobile Nav
  // =========================================================================
  function setupCopyUpi() {
    var btn = document.getElementById("copy-upi-btn");
    var status = document.getElementById("copy-upi-status");
    if (!btn) return;

    btn.addEventListener("click", function () {
      var upi = config.upiId || "adcnode@pthdfc";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(upi).then(function () {
          btn.textContent = "Copied";
          if (status) status.textContent = "UPI ID copied to clipboard.";
          setTimeout(function () {
            btn.textContent = "Copy UPI ID";
          }, 2000);
        });
      }
    });
  }

  function setupMobileNav() {
    var toggleBtn = document.getElementById("mobile-menu-toggle");
    var panel = document.getElementById("mobile-nav-panel");
    if (!toggleBtn || !panel) return;

    toggleBtn.addEventListener("click", function () {
      var isOpen = toggleBtn.getAttribute("aria-expanded") === "true";
      toggleBtn.setAttribute("aria-expanded", String(!isOpen));
      panel.hidden = isOpen;
    });

    panel.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        toggleBtn.setAttribute("aria-expanded", "false");
        panel.hidden = true;
      });
    });
  }

  // =========================================================================
  // Accessible Form Validation (:user-invalid + ARIA sync + fallback)
  // =========================================================================
  function setupContactForm() {
    var form = document.getElementById("contact-form");
    var statusBox = document.getElementById("contact-form-status");
    if (!form) return;

    var supportsUserInvalid = CSS.supports("selector(:user-invalid)");
    var dirtyState = new WeakMap();
    var flagged = new WeakSet();
    var announced = new WeakSet();
    var announceTimer;

    var announcer = document.createElement("div");
    announcer.setAttribute("aria-live", "polite");
    announcer.className = "visually-hidden";
    document.body.appendChild(announcer);

    function linkError(el, shown) {
      var errorId = el.dataset.error;
      if (!errorId) return;
      var ids = (el.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter(function (id) { return id && id !== errorId; });
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
      else el.removeAttribute("aria-describedby");
    }

    function announceError(el) {
      var err = document.getElementById(el.dataset.error);
      if (!err) return;
      var label = el.labels && el.labels[0] ? el.labels[0].textContent.replace("*", "").trim() + ": " : "";
      clearTimeout(announceTimer);
      announcer.textContent = "";
      announceTimer = setTimeout(function () {
        announcer.textContent = label + err.textContent.trim();
      }, 450);
    }

    function syncField(el, announce) {
      if (!el.matches || !el.matches("input, select, textarea")) return;
      var isInvalid = supportsUserInvalid
        ? el.matches(":user-invalid")
        : !el.validity.valid && (dirtyState.get(el)?.hasBlurred || false);

      if (!supportsUserInvalid && dirtyState.get(el)?.hasBlurred) {
        el.classList.toggle("user-invalid-fallback", !el.validity.valid);
        el.classList.toggle("user-valid-fallback", el.validity.valid);
      }

      if (isInvalid) {
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute("aria-invalid", "true");
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute("aria-invalid") !== "true") {
        el.setAttribute("aria-invalid", "false");
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
      }
    }

    form.querySelectorAll("input, select, textarea").forEach(function (el) {
      el.setAttribute("aria-invalid", "false");
    });

    form.addEventListener("blur", function (e) {
      var state = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false };
      state.hasBlurred = true;
      dirtyState.set(e.target, state);
      syncField(e.target, true);
    }, true);

    form.addEventListener("input", function (e) {
      var state = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      dirtyState.set(e.target, state);
      if (e.target.hasAttribute("aria-invalid")) syncField(e.target, false);
    });

    form.addEventListener("change", function (e) {
      var state = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      state.hasBlurred = true;
      dirtyState.set(e.target, state);
      syncField(e.target, true);
    }, true);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var controls = Array.from(form.querySelectorAll("input, select, textarea"));
      var firstInvalid = null;

      controls.forEach(function (el) {
        dirtyState.set(el, { hasInteracted: true, hasBlurred: true });
        if (!el.validity.valid) {
          if (!firstInvalid) firstInvalid = el;
          if (!supportsUserInvalid) {
            el.classList.add("user-invalid-fallback");
            el.classList.remove("user-valid-fallback");
          }
          el.setAttribute("aria-invalid", "true");
          linkError(el, true);
          flagged.add(el);
        } else {
          syncField(el, false);
        }
      });

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      var data = new FormData(form);
      var name = String(data.get("name") || "").trim();
      var phone = String(data.get("phone") || "").trim();
      var college = String(data.get("college") || "").trim();
      var project = String(data.get("project") || "").trim();
      var message = String(data.get("message") || "").trim();
      var submitter = e.submitter;
      var channel = submitter && submitter.dataset ? submitter.dataset.channel : "whatsapp";

      var formatted =
        "Hi ADCnode,\n" +
        "Name: " + name + "\n" +
        (phone ? "Phone: " + phone + "\n" : "") +
        "College: " + college + "\n" +
        "Project: " + project + "\n" +
        "Message: " + message;

      if (channel === "email") {
        var subject = encodeURIComponent("Project Kit Inquiry: " + project);
        var body = encodeURIComponent(formatted);
        window.location.href = "mailto:" + (config.email || "adcnode@gmail.com") + "?subject=" + subject + "&body=" + body;
        statusBox.textContent = "Opening your email app with your inquiry details.";
      } else {
        window.open(buildWhatsAppUrl(formatted), "_blank", "noopener,noreferrer");
        statusBox.textContent = "Opening WhatsApp with your inquiry details.";
      }
      statusBox.hidden = false;
    });
  }

  function setupLeadForm() {
    var form = document.getElementById("lead-form");
    var statusBox = document.getElementById("lead-form-status");
    if (!form) return;

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      var data = new FormData(form);
      var msg =
        "Hi ADCnode, I would like to request a project kit:\n" +
        "Name: " + String(data.get("name") || "").trim() + "\n" +
        "Phone: " + String(data.get("phone") || "").trim() + "\n" +
        "College: " + String(data.get("college") || "").trim() + "\n" +
        "Year: " + String(data.get("year") || "").trim() + "\n" +
        "Branch: " + String(data.get("branch") || "").trim() + "\n" +
        "Project area: " + String(data.get("project") || "").trim() + "\n" +
        "Message: " + String(data.get("message") || "").trim();
      window.open(buildWhatsAppUrl(msg), "_blank", "noopener,noreferrer");
      if (statusBox) {
        statusBox.textContent = "Opening WhatsApp with your project request.";
        statusBox.hidden = false;
      }
    });
  }

  function checkDeepLinkProject() {
    try {
      var params = new URLSearchParams(window.location.search);
      var pid = params.get("project");
      if (!pid) return;
      if (window.ADCnodeAuth && !window.ADCnodeAuth.isLoggedIn()) return;
      for (var i = 0; i < projects.length; i++) {
        if (projects[i].id === pid) {
          openDetailModal(projects[i]);
          break;
        }
      }
    } catch (e) {
      // Ignore query string errors
    }
  }

  // Initialize
  renderCategoryTabs();
  renderProjects();
  renderPopularProjects();
  populateProjectSelect();
  applyConfigDetails();
  setupPaymentModal();
  setupCopyUpi();
  setupMobileNav();
  setupContactForm();
  setupLeadForm();
  checkDeepLinkProject();
})();
