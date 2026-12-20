/**
 * ADCnode Authentication Module (Supabase)
 *
 * - Sign Up: Normal account creation form (Name, Email, optional Phone,
 *   optional College, Password) -> Email OTP verification -> "Account Verified"
 *   popup -> redirects cleanly to the Login tab.
 * - Login: Passwordless 6-digit OTP via EITHER Email OR Phone (+91).
 *
 * Supabase Dashboard setup notes:
 * - Email Templates -> Confirm signup: include {{ .Token }} so users receive
 *   a 6-digit OTP to verify right after creating an account.
 * - Email Templates -> Magic Link: include {{ .Token }} so Login sends a
 *   6-digit OTP code.
 * - Providers -> Phone: enable + add SMS provider for Phone OTP login.
 */
(function () {
  "use strict";

  var SESSION_KEY = "adcnode_session_v1";
  var pendingCallback = null;
  var activeTab = "login";       // "login" | "signup"
  var activeChannel = "email";   // "email" | "phone" (used in Login)
  var modalView = "login-input"; // "login-input" | "signup-input" | "verify-otp" | "verified-success"
  var otpPurpose = "login";      // "login" | "signup"
  var otpTarget = "";            // email or E.164 phone
  var otpMeta = {};              // { name, phone, college }
  var resendTimerId = null;
  var resendSeconds = 0;
  var authDialog = null;

  var cfg = window.ADCNODE_CONFIG || {};
  var sbCfg = cfg.supabase || {};
  var hasSupabaseConfig =
    Boolean(sbCfg.url && sbCfg.anonKey) &&
    String(sbCfg.url).indexOf("https://") === 0 &&
    Boolean(window.supabase && typeof window.supabase.createClient === "function");

  var sbClient = hasSupabaseConfig
    ? window.supabase.createClient(sbCfg.url, sbCfg.anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      })
    : null;

  var currentUserCache = null;

  // =========================================================================
  // Helpers
  // =========================================================================
  function readCachedSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function writeCachedSession(user) {
    try {
      if (user) {
        localStorage.setItem(SESSION_KEY, JSON.stringify({
          id: user.id || "",
          name: user.name || "",
          email: user.email || "",
          phone: user.phone || "",
          college: user.college || ""
        }));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch (e) {}
  }

  function normalizeSupabaseUser(sbUser) {
    if (!sbUser) return null;
    var meta = sbUser.user_metadata || {};
    var fallbackName = sbUser.email
      ? sbUser.email.split("@")[0]
      : (sbUser.phone ? "Member" : "Account");
    return {
      id: sbUser.id,
      email: sbUser.email || meta.email || "",
      name: meta.name || meta.full_name || fallbackName,
      phone: sbUser.phone || meta.phone || "",
      college: meta.college || ""
    };
  }

  function formatPhoneE164(raw) {
    var digits = String(raw || "").replace(/[^\d]/g, "");
    if (!digits) return "";
    if (String(raw).trim().indexOf("+") === 0 && digits.length >= 10) return "+" + digits;
    if (digits.length === 10) return "+91" + digits;
    if (digits.length === 12 && digits.indexOf("91") === 0) return "+" + digits;
    if (digits.length > 10) return "+" + digits;
    return "";
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
  }

  function getSession() {
    return currentUserCache || readCachedSession();
  }

  function setSession(user) {
    currentUserCache = user ? {
      id: user.id || "",
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      college: user.college || ""
    } : null;
    writeCachedSession(currentUserCache);
    syncUI();
    document.dispatchEvent(new CustomEvent("adcnode:authchange", { detail: { user: currentUserCache } }));
  }

  function isLoggedIn() {
    return Boolean(getSession());
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function upsertSupabaseProfile(user, isLogin) {
    if (!sbClient || !user || !user.id) return Promise.resolve();
    try {
      return sbClient
        .from("profiles")
        .select("login_count")
        .eq("id", user.id)
        .maybeSingle()
        .then(function (res) {
          var prevCount = (res && res.data && res.data.login_count) ? Number(res.data.login_count) : 0;
          return sbClient.from("profiles").upsert({
            id: user.id,
            email: user.email || user.phone || "",
            full_name: user.name || "",
            phone: user.phone || "",
            college: user.college || "",
            last_login_at: new Date().toISOString(),
            login_count: isLogin ? prevCount + 1 : Math.max(prevCount, 1)
          }, { onConflict: "id" });
        })
        .catch(function () {});
    } catch (e) {
      return Promise.resolve();
    }
  }

  function sendAuthNotification(eventType, user, method) {
    var endpoint = cfg.notifyEndpoint || "https://formsubmit.co/ajax/adcnode@gmail.com";
    if (!endpoint || typeof window.fetch !== "function") return;
    try {
      fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          _subject: "ADCnode Alert: " + eventType + " (" + (user.name || user.email || user.phone) + ")",
          _template: "table",
          _captcha: "false",
          Event: eventType,
          Method: method || "-",
          Name: user.name || "-",
          Email: user.email || "-",
          Phone: user.phone || "-",
          College: user.college || "-",
          Page: window.location.pathname || "/",
          Time: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST"
        })
      }).catch(function () {});
    } catch (e) {}
  }

  // =========================================================================
  // Modal HTML & Events
  // =========================================================================
  function injectDialog() {
    if (document.getElementById("auth-dialog")) {
      authDialog = document.getElementById("auth-dialog");
      return;
    }

    var wrap = document.createElement("div");
    wrap.innerHTML =
      '<dialog id="auth-dialog" class="payment-dialog auth-dialog" closedby="any" aria-labelledby="auth-dialog-title">' +
      '  <div class="dialog-header">' +
      '    <h2 id="auth-dialog-title" class="dialog-title">Login to ADCnode</h2>' +
      '    <button type="button" class="dialog-close-btn" id="auth-close-btn" aria-label="Close login dialog">' +
      '      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
      '        <line x1="18" y1="6" x2="6" y2="18"/>' +
      '        <line x1="6" y1="6" x2="18" y2="18"/>' +
      '      </svg>' +
      '    </button>' +
      '  </div>' +
      '  <div class="dialog-body">' +
      '    <img src="assets/logo.png" alt="ADCnode" class="auth-dialog-logo" width="800" height="168">' +
      '    <div id="auth-gate-notice" class="auth-notice" hidden></div>' +

      '    <div class="auth-tabs" id="auth-tabs-bar" role="tablist" aria-label="Account options">' +
      '      <button type="button" class="auth-tab" role="tab" id="auth-tab-login" aria-selected="true">Login</button>' +
      '      <button type="button" class="auth-tab" role="tab" id="auth-tab-signup" aria-selected="false">Sign Up</button>' +
      '    </div>' +

      '    <div id="auth-alert" class="form-status form-status--error" role="alert" hidden></div>' +

      // View 1: Login via Email OTP or Phone OTP
      '    <form id="auth-view-login" class="auth-form" novalidate>' +
      '      <div class="otp-channel-toggle" role="group" aria-label="Choose OTP delivery method">' +
      '        <button type="button" class="otp-channel-btn is-active" id="otp-ch-email" aria-pressed="true">' +
      '          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>' +
      '          <span>Email OTP</span>' +
      '        </button>' +
      '        <button type="button" class="otp-channel-btn" id="otp-ch-phone" aria-pressed="false">' +
      '          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>' +
      '          <span>Phone OTP</span>' +
      '        </button>' +
      '      </div>' +
      '      <div class="form-field" id="login-email-field">' +
      '        <label for="login-email">Email address <span aria-hidden="true">*</span></label>' +
      '        <input type="email" id="login-email" name="email" autocomplete="email" placeholder="you@example.com">' +
      '      </div>' +
      '      <div class="form-field" id="login-phone-field" hidden>' +
      '        <label for="login-phone">Mobile number <span aria-hidden="true">*</span></label>' +
      '        <div class="otp-phone-wrap">' +
      '          <span class="otp-country-code" aria-hidden="true">+91</span>' +
      '          <input type="tel" id="login-phone" name="phone" autocomplete="tel-national" inputmode="numeric" maxlength="14" placeholder="10-digit mobile number">' +
      '        </div>' +
      '      </div>' +
      '      <button type="submit" class="btn btn-primary auth-submit-btn" id="login-send-otp-btn">Send OTP</button>' +
      '      <p class="auth-switch-text">New to ADCnode? <button type="button" class="auth-link-btn" data-switch="signup">Create an account</button></p>' +
      '    </form>' +

      // View 2: Normal Sign Up (Name, Email, optional Phone, optional College, Password)
      '    <form id="auth-view-signup" class="auth-form" novalidate hidden>' +
      '      <div class="form-field">' +
      '        <label for="signup-name">Full name <span aria-hidden="true">*</span></label>' +
      '        <input type="text" id="signup-name" name="name" autocomplete="name" required placeholder="Enter your full name">' +
      '      </div>' +
      '      <div class="form-field">' +
      '        <label for="signup-email">Email address <span aria-hidden="true">*</span></label>' +
      '        <input type="email" id="signup-email" name="email" autocomplete="email" required placeholder="you@example.com">' +
      '      </div>' +
      '      <div class="form-field">' +
      '        <label for="signup-phone">Mobile number</label>' +
      '        <input type="tel" id="signup-phone" name="phone" autocomplete="tel" inputmode="numeric" placeholder="Optional (10-digit mobile number)">' +
      '      </div>' +
      '      <div class="form-field">' +
      '        <label for="signup-college">College or school</label>' +
      '        <input type="text" id="signup-college" name="college" autocomplete="organization" placeholder="Optional">' +
      '      </div>' +
      '      <div class="form-field">' +
      '        <label for="signup-password">Password <span aria-hidden="true">*</span></label>' +
      '        <span class="form-hint">Minimum 6 characters</span>' +
      '        <input type="password" id="signup-password" name="password" autocomplete="new-password" minlength="6" required placeholder="Create a password">' +
      '      </div>' +
      '      <button type="submit" class="btn btn-primary auth-submit-btn" id="signup-submit-btn">Create Account</button>' +
      '      <p class="auth-switch-text">Already have an account? <button type="button" class="auth-link-btn" data-switch="login">Login here</button></p>' +
      '    </form>' +

      // View 3: Verify 6-digit OTP (shared by Login & post-Signup verification)
      '    <form id="auth-view-verify" class="auth-form" novalidate hidden>' +
      '      <p class="otp-sent-desc" id="otp-sent-desc">Enter the 6-digit OTP code.</p>' +
      '      <div class="form-field">' +
      '        <label for="otp-code">6-digit OTP code <span aria-hidden="true">*</span></label>' +
      '        <input type="text" id="otp-code" name="token" class="otp-code-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000">' +
      '      </div>' +
      '      <button type="submit" class="btn btn-primary auth-submit-btn" id="otp-verify-btn">Verify OTP</button>' +
      '      <div class="otp-verify-footer">' +
      '        <button type="button" class="auth-link-btn" id="otp-back-btn">Go back</button>' +
      '        <button type="button" class="auth-link-btn" id="otp-resend-btn" disabled>Resend OTP (60s)</button>' +
      '      </div>' +
      '    </form>' +

      // View 4: Account Verified popup -> Go to Login
      '    <div id="auth-view-verified" class="auth-verified-box" hidden>' +
      '      <div class="auth-verified-icon" aria-hidden="true">' +
      '        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
      '          <polyline points="20 6 9 17 4 12"/>' +
      '        </svg>' +
      '      </div>' +
      '      <h3>Account Verified!</h3>' +
      '      <p>Your account has been verified successfully. Please log in with OTP to continue.</p>' +
      '      <button type="button" class="btn btn-primary auth-submit-btn" id="verified-go-login-btn">Go to Login</button>' +
      '    </div>' +
      '  </div>' +
      '</dialog>';

    document.body.appendChild(wrap.firstElementChild);
    authDialog = document.getElementById("auth-dialog");

    document.getElementById("auth-close-btn").addEventListener("click", closeDialog);
    document.getElementById("auth-tab-login").addEventListener("click", function () { openTab("login"); });
    document.getElementById("auth-tab-signup").addEventListener("click", function () { openTab("signup"); });

    document.getElementById("otp-ch-email").addEventListener("click", function () {
      activeChannel = "email";
      showAlert("");
      renderView();
    });
    document.getElementById("otp-ch-phone").addEventListener("click", function () {
      activeChannel = "phone";
      showAlert("");
      renderView();
    });

    authDialog.querySelectorAll("[data-switch]").forEach(function (btn) {
      btn.addEventListener("click", function () { openTab(btn.dataset.switch); });
    });

    document.getElementById("auth-view-login").addEventListener("submit", handleLoginSendOtp);
    document.getElementById("auth-view-signup").addEventListener("submit", handleSignup);
    document.getElementById("auth-view-verify").addEventListener("submit", handleVerifyOtp);
    document.getElementById("otp-resend-btn").addEventListener("click", handleResendOtp);
    document.getElementById("otp-back-btn").addEventListener("click", function () {
      stopResendTimer();
      showAlert("");
      openTab(otpPurpose === "signup" ? "signup" : "login");
    });
    document.getElementById("verified-go-login-btn").addEventListener("click", function () {
      var savedEmail = otpTarget && isValidEmail(otpTarget) ? otpTarget : "";
      openTab("login");
      if (savedEmail) {
        activeChannel = "email";
        renderView();
        var emailInput = document.getElementById("login-email");
        if (emailInput) emailInput.value = savedEmail;
      }
    });

    document.getElementById("otp-code").addEventListener("input", function (e) {
      e.target.value = String(e.target.value || "").replace(/[^\d]/g, "").slice(0, 6);
    });

    authDialog.addEventListener("close", function () {
      stopResendTimer();
      authDialog.returnValue = "";
    });

    if (!("closedBy" in HTMLDialogElement.prototype)) {
      var pressedOutside = false;
      var isOutside = function (e) {
        var r = authDialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      authDialog.addEventListener("pointerdown", function (e) { pressedOutside = isOutside(e); });
      authDialog.addEventListener("pointerup", function (e) { if (pressedOutside && isOutside(e)) closeDialog(); });
    }
  }

  function showAlert(msg, isSuccess) {
    var el = document.getElementById("auth-alert");
    if (!el) return;
    if (msg) {
      el.className = "form-status " + (isSuccess ? "form-status--success" : "form-status--error");
      el.textContent = msg;
      el.hidden = false;
    } else {
      el.textContent = "";
      el.hidden = true;
    }
  }

  function setBusy(btnId, busy, busyLabel, idleLabel) {
    var btn = document.getElementById(btnId);
    if (!btn) return;
    btn.disabled = busy;
    btn.textContent = busy ? busyLabel : idleLabel;
  }

  function startResendTimer(seconds) {
    stopResendTimer();
    resendSeconds = seconds || 60;
    var btn = document.getElementById("otp-resend-btn");
    if (!btn) return;
    btn.disabled = true;
    btn.textContent = "Resend OTP (" + resendSeconds + "s)";
    resendTimerId = window.setInterval(function () {
      resendSeconds -= 1;
      if (resendSeconds <= 0) {
        stopResendTimer();
        btn.disabled = false;
        btn.textContent = "Resend OTP";
      } else {
        btn.textContent = "Resend OTP (" + resendSeconds + "s)";
      }
    }, 1000);
  }

  function stopResendTimer() {
    if (resendTimerId) {
      window.clearInterval(resendTimerId);
      resendTimerId = null;
    }
  }

  function openTab(tab) {
    activeTab = tab === "signup" ? "signup" : "login";
    modalView = activeTab === "signup" ? "signup-input" : "login-input";
    stopResendTimer();
    showAlert("");
    renderView();
  }

  function renderView() {
    var tabsBar = document.getElementById("auth-tabs-bar");
    var loginView = document.getElementById("auth-view-login");
    var signupView = document.getElementById("auth-view-signup");
    var verifyView = document.getElementById("auth-view-verify");
    var verifiedView = document.getElementById("auth-view-verified");
    var title = document.getElementById("auth-dialog-title");

    tabsBar.hidden = (modalView === "verified-success");
    loginView.hidden = (modalView !== "login-input");
    signupView.hidden = (modalView !== "signup-input");
    verifyView.hidden = (modalView !== "verify-otp");
    verifiedView.hidden = (modalView !== "verified-success");

    document.getElementById("auth-tab-login").setAttribute("aria-selected", String(activeTab === "login"));
    document.getElementById("auth-tab-signup").setAttribute("aria-selected", String(activeTab === "signup"));

    if (modalView === "login-input") {
      title.textContent = "Login with OTP";
      var isPhone = activeChannel === "phone";
      document.getElementById("otp-ch-email").classList.toggle("is-active", !isPhone);
      document.getElementById("otp-ch-email").setAttribute("aria-pressed", String(!isPhone));
      document.getElementById("otp-ch-phone").classList.toggle("is-active", isPhone);
      document.getElementById("otp-ch-phone").setAttribute("aria-pressed", String(isPhone));
      document.getElementById("login-email-field").hidden = isPhone;
      document.getElementById("login-phone-field").hidden = !isPhone;
    } else if (modalView === "signup-input") {
      title.textContent = "Create your ADCnode account";
    } else if (modalView === "verify-otp") {
      title.textContent = otpPurpose === "signup" ? "Verify your email" : "Enter Login OTP";
      document.getElementById("otp-sent-desc").innerHTML =
        "Enter the 6-digit OTP sent to <strong>" + escapeHtml(otpTarget) + "</strong>.";
      document.getElementById("otp-verify-btn").textContent =
        otpPurpose === "signup" ? "Verify Account" : "Verify OTP & Login";
      document.getElementById("otp-back-btn").textContent =
        otpPurpose === "signup" ? "Back to Sign Up" : "Change email / phone";
      document.getElementById("otp-code").value = "";
      document.getElementById("otp-code").focus();
    } else if (modalView === "verified-success") {
      title.textContent = "Account Verified";
      showAlert("");
    }
  }

  function openDialog(tab, options) {
    injectDialog();
    options = options || {};
    pendingCallback = typeof options.onSuccess === "function" ? options.onSuccess : null;

    var notice = document.getElementById("auth-gate-notice");
    if (options.message) {
      notice.textContent = options.message;
      notice.hidden = false;
    } else {
      notice.textContent = "";
      notice.hidden = true;
    }

    openTab(tab || "login");

    if (typeof authDialog.showModal === "function") authDialog.showModal();
    else authDialog.setAttribute("open", "");

    var focusEl = activeTab === "signup"
      ? document.getElementById("signup-name")
      : (activeChannel === "phone"
          ? document.getElementById("login-phone")
          : document.getElementById("login-email"));
    if (focusEl) focusEl.focus();
  }

  function closeDialog() {
    stopResendTimer();
    if (!authDialog) return;
    if (typeof authDialog.close === "function") authDialog.close();
    else authDialog.removeAttribute("open");
  }

  function finishLogin() {
    var cb = pendingCallback;
    pendingCallback = null;
    closeDialog();
    if (cb) cb(getSession());
  }

  // =========================================================================
  // 1. Normal Sign Up -> Verify Email OTP -> Account Verified -> Login
  // =========================================================================
  function handleSignup(e) {
    e.preventDefault();
    showAlert("");

    var name = String(document.getElementById("signup-name").value || "").trim();
    var email = String(document.getElementById("signup-email").value || "").trim().toLowerCase();
    var phoneRaw = String(document.getElementById("signup-phone").value || "").trim();
    var phoneE164 = phoneRaw ? formatPhoneE164(phoneRaw) : "";
    var college = String(document.getElementById("signup-college").value || "").trim();
    var password = String(document.getElementById("signup-password").value || "");

    if (!name) {
      showAlert("Please enter your full name.");
      return;
    }
    if (!email || !isValidEmail(email)) {
      showAlert("Please enter a valid email address.");
      return;
    }
    if (phoneRaw && !phoneE164) {
      showAlert("Please enter a valid 10-digit mobile number, or leave it blank.");
      return;
    }
    if (password.length < 6) {
      showAlert("Password must be at least 6 characters long.");
      return;
    }

    if (!sbClient) {
      showAlert("Supabase is not configured. Please check data/config.js.");
      return;
    }

    setBusy("signup-submit-btn", true, "Creating account...", "Create Account");
    sbClient.auth
      .signUp({
        email: email,
        password: password,
        options: {
          data: {
            name: name,
            phone: phoneE164,
            college: college
          }
        }
      })
      .then(function (result) {
        setBusy("signup-submit-btn", false, "Creating account...", "Create Account");
        if (result.error) {
          showAlert(result.error.message || "Could not create account. Please try again.");
          return;
        }

        otpPurpose = "signup";
        otpTarget = email;
        otpMeta = { name: name, email: email, phone: phoneE164, college: college };
        document.getElementById("auth-view-signup").reset();

        var sessionReturned = result.data && result.data.session;
        if (sessionReturned) {
          // Email confirm is OFF in Supabase -> sign out and send Email OTP? No, show Verified popup cleanly -> Login!
          sbClient.auth.signOut().catch(function () {});
          setSession(null);
          sendAuthNotification("New User Sign Up", otpMeta, "Password Sign Up");
          modalView = "verified-success";
          renderView();
          return;
        }

        // Email confirm is ON -> ask for 6-digit signup OTP code
        modalView = "verify-otp";
        renderView();
        startResendTimer(60);
        showAlert("Account created! We sent a 6-digit OTP to " + email + " to verify your account.", true);
      })
      .catch(function () {
        setBusy("signup-submit-btn", false, "Creating account...", "Create Account");
        showAlert("Unable to reach authentication server. Please try again.");
      });
  }

  // =========================================================================
  // 2. Login via Email OTP OR Phone OTP
  // =========================================================================
  function handleLoginSendOtp(e) {
    e.preventDefault();
    showAlert("");

    var isPhone = activeChannel === "phone";
    if (isPhone) {
      var phoneE164 = formatPhoneE164(document.getElementById("login-phone").value);
      if (!phoneE164 || phoneE164.length < 12) {
        showAlert("Please enter a valid 10-digit mobile number.");
        return;
      }
      otpTarget = phoneE164;
    } else {
      var email = String(document.getElementById("login-email").value || "").trim().toLowerCase();
      if (!email || !isValidEmail(email)) {
        showAlert("Please enter a valid email address.");
        return;
      }
      otpTarget = email;
    }

    otpPurpose = "login";
    otpMeta = {};
    sendOtpRequest("login-send-otp-btn", "Send OTP");
  }

  function sendOtpRequest(btnId, idleLabel) {
    if (!sbClient) {
      showAlert("Supabase is not configured. Please check data/config.js.");
      return;
    }

    var isPhone = otpPurpose === "login" && activeChannel === "phone";
    setBusy(btnId, true, "Sending OTP...", idleLabel);

    var promise;
    if (otpPurpose === "signup") {
      promise = sbClient.auth.resend({
        type: "signup",
        email: otpTarget
      });
    } else if (isPhone) {
      promise = sbClient.auth.signInWithOtp({
        phone: otpTarget,
        options: { shouldCreateUser: false }
      });
    } else {
      promise = sbClient.auth.signInWithOtp({
        email: otpTarget,
        options: { shouldCreateUser: false }
      });
    }

    promise
      .then(function (result) {
        setBusy(btnId, false, "Sending OTP...", idleLabel);
        if (result.error) {
          var rawMsg = String(result.error.message || "");
          if (isPhone && /provider|sms|disabled|unsupported/i.test(rawMsg)) {
            showAlert("Phone SMS OTP is not enabled in Supabase yet. Please switch to Email OTP, or enable an SMS provider in Supabase Dashboard -> Auth -> Providers -> Phone.");
          } else if (otpPurpose === "login" && /signups not allowed|user not found|create user/i.test(rawMsg)) {
            showAlert("No account found for this " + (isPhone ? "phone number" : "email") + ". Please create an account first.");
          } else {
            showAlert(rawMsg || "Could not send OTP. Please try again.");
          }
          return;
        }

        modalView = "verify-otp";
        renderView();
        startResendTimer(60);
        showAlert(
          isPhone
            ? "OTP sent by SMS to " + otpTarget + "."
            : "OTP sent to " + otpTarget + ". Check your inbox (and spam folder).",
          true
        );
      })
      .catch(function () {
        setBusy(btnId, false, "Sending OTP...", idleLabel);
        showAlert("Unable to reach authentication server. Please try again.");
      });
  }

  function handleResendOtp() {
    if (!otpTarget || resendSeconds > 0) return;
    showAlert("");
    sendOtpRequest("otp-resend-btn", "Resend OTP");
  }

  // =========================================================================
  // 3. Verify 6-digit OTP (Signup -> Verified Popup -> Login | Login -> Done)
  // =========================================================================
  function handleVerifyOtp(e) {
    e.preventDefault();
    showAlert("");

    var token = String(document.getElementById("otp-code").value || "").replace(/[^\d]/g, "");
    if (token.length !== 6) {
      showAlert("Please enter the 6-digit OTP code.");
      return;
    }

    if (!sbClient) {
      showAlert("Supabase is not configured. Please check data/config.js.");
      return;
    }

    var isSignup = otpPurpose === "signup";
    var isPhone = !isSignup && activeChannel === "phone";
    var verifyPayload = isSignup
      ? { email: otpTarget, token: token, type: "signup" }
      : (isPhone
          ? { phone: otpTarget, token: token, type: "sms" }
          : { email: otpTarget, token: token, type: "email" });

    var btnIdle = isSignup ? "Verify Account" : "Verify OTP & Login";
    setBusy("otp-verify-btn", true, "Verifying...", btnIdle);

    sbClient.auth
      .verifyOtp(verifyPayload)
      .then(function (result) {
        setBusy("otp-verify-btn", false, "Verifying...", btnIdle);
        if (result.error) {
          showAlert(result.error.message || "Invalid or expired OTP. Please try again.");
          return;
        }

        stopResendTimer();
        var user = normalizeSupabaseUser(result.data && result.data.user);
        if (user && isSignup) {
          if (!user.name && otpMeta.name) user.name = otpMeta.name;
          if (!user.phone && otpMeta.phone) user.phone = otpMeta.phone;
          if (!user.college && otpMeta.college) user.college = otpMeta.college;
        }

        document.getElementById("auth-view-verify").reset();

        if (isSignup) {
          // Save profile row while session is active, then sign out -> show Account Verified popup -> Login
          sendAuthNotification("New User Verified", user || otpMeta, "Signup Email OTP");
          setSession(null);
          modalView = "verified-success";
          renderView();
          var profilePromise = user ? upsertSupabaseProfile(user, false) : Promise.resolve();
          profilePromise.then(function () {
            sbClient.auth.signOut().catch(function () {});
          });
          return;
        }

        // Login OTP verified -> log in immediately
        document.getElementById("auth-view-login").reset();
        setSession(user);
        upsertSupabaseProfile(user, true);
        sendAuthNotification("User Login (OTP)", user, isPhone ? "Phone OTP" : "Email OTP");
        finishLogin();
      })
      .catch(function () {
        setBusy("otp-verify-btn", false, "Verifying...", btnIdle);
        showAlert("Unable to verify OTP right now. Please try again.");
      });
  }

  function handleLogout() {
    if (sbClient) {
      sbClient.auth.signOut().catch(function () {});
    }
    setSession(null);
  }

  function getFirstName(name) {
    var parts = String(name || "Account").trim().split(/\s+/);
    return parts[0] || "Account";
  }

  function syncUI() {
    var user = getSession();

    document.querySelectorAll(".js-auth-logged-out").forEach(function (el) {
      el.hidden = Boolean(user);
    });
    document.querySelectorAll(".js-auth-logged-in").forEach(function (el) {
      el.hidden = !user;
    });
    document.querySelectorAll(".js-auth-username").forEach(function (el) {
      el.textContent = user ? getFirstName(user.name) : "";
      if (user) el.setAttribute("title", user.name + " (" + (user.email || user.phone) + ")");
    });
    document.querySelectorAll(".js-auth-avatar").forEach(function (el) {
      el.textContent = user ? escapeHtml(user.name.trim().charAt(0).toUpperCase()) : "";
    });

    var gate = document.getElementById("payment-auth-gate");
    var payBox = document.getElementById("payment-box-content");
    if (gate && payBox) {
      gate.hidden = Boolean(user);
      payBox.hidden = !user;
    }

    var projectsGate = document.getElementById("projects-auth-gate");
    var projectsContent = document.getElementById("projects-catalog-content");
    if (projectsGate && projectsContent) {
      projectsGate.hidden = Boolean(user);
      projectsContent.hidden = !user;
    }
  }

  function closeMobileMenu() {
    var toggleBtn = document.getElementById("mobile-menu-toggle");
    var panel = document.getElementById("mobile-nav-panel");
    if (toggleBtn && panel) {
      toggleBtn.setAttribute("aria-expanded", "false");
      panel.hidden = true;
    }
  }

  function isProjectsPageUrl(href) {
    if (!href) return null;
    try {
      var resolved = new URL(href, window.location.href);
      if (resolved.origin !== window.location.origin) return null;
      if (/(?:^|\/)projects\.html$/i.test(resolved.pathname)) {
        return resolved;
      }
    } catch (e) {}
    return null;
  }

  function bindTriggers() {
    document.addEventListener("click", function (e) {
      if (e.target.closest(".js-open-login")) {
        e.preventDefault();
        closeMobileMenu();
        openDialog("login");
        return;
      }
      if (e.target.closest(".js-open-signup")) {
        e.preventDefault();
        closeMobileMenu();
        openDialog("signup");
        return;
      }
      if (e.target.closest(".js-logout-btn")) {
        e.preventDefault();
        closeMobileMenu();
        handleLogout();
        return;
      }

      var link = e.target.closest("a[href]");
      if (
        link &&
        !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0 &&
        (!link.target || link.target === "_self")
      ) {
        var targetUrl = isProjectsPageUrl(link.getAttribute("href"));
        if (targetUrl && !isLoggedIn()) {
          e.preventDefault();
          closeMobileMenu();
          openDialog("login", {
            message: "Please log in or sign up to view the Projects page.",
            onSuccess: function () {
              if (
                targetUrl.pathname === window.location.pathname &&
                targetUrl.search === window.location.search
              ) {
                if (targetUrl.hash) window.location.hash = targetUrl.hash;
                syncUI();
              } else {
                window.location.href = targetUrl.href;
              }
            }
          });
          return;
        }
      }
    });
  }

  function maybeAutoPromptProjectsPage() {
    if (!document.getElementById("projects-auth-gate")) return;
    if (isLoggedIn()) return;
    openDialog("login", {
      message: "Please log in or sign up to view the Projects page."
    });
  }

  function initSupabaseSession() {
    if (!sbClient) {
      maybeAutoPromptProjectsPage();
      return;
    }
    sbClient.auth
      .getSession()
      .then(function (res) {
        var session = res && res.data && res.data.session;
        if (session && session.user) {
          setSession(normalizeSupabaseUser(session.user));
        } else {
          setSession(null);
          maybeAutoPromptProjectsPage();
        }
      })
      .catch(function () {
        maybeAutoPromptProjectsPage();
      });

    sbClient.auth.onAuthStateChange(function (_event, session) {
      // Do not interrupt the "Account Verified" popup transition
      if (modalView === "verified-success") return;
      if (session && session.user) {
        setSession(normalizeSupabaseUser(session.user));
      } else {
        setSession(null);
      }
    });
  }

  window.ADCnodeAuth = {
    isSupabaseEnabled: hasSupabaseConfig,
    getClient: function () { return sbClient; },
    isLoggedIn: isLoggedIn,
    getUser: getSession,
    openLogin: function (options) { openDialog("login", options); },
    openSignup: function (options) { openDialog("signup", options); },
    requireAuth: function (options) {
      if (isLoggedIn()) {
        if (options && typeof options.onSuccess === "function") options.onSuccess(getSession());
        return true;
      }
      openDialog("login", options);
      return false;
    },
    logout: handleLogout
  };

  currentUserCache = readCachedSession();
  bindTriggers();
  syncUI();
  initSupabaseSession();
})();
