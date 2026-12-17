(() => {
  // This is the currently selected deployment URL. Update the Apps Script project
  // and deploy its new version to this same deployment before publishing the form.
  const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwdz4dKw-_7oVb_hOcNiGMAB_-or2RQTwdk-yETojN6273v2g5-M6_VeAGuP0XWHyxonA/exec";
  const CHANNEL = "AHE_ADMISSIONS_V2";
  const root = document.documentElement;
  const themeButton = document.getElementById("theme-toggle");
  const form = document.getElementById("enrollment-form");
  const status = document.getElementById("form-status");
  const submitButton = document.getElementById("submit-application");
  const responseFrame = document.getElementById("ahe-response-frame");
  const ageInput = document.getElementById("learner-age");
  const guardianFields = document.getElementById("guardian-fields");
  const adultFields = document.getElementById("adult-contact-fields");
  const guardianInputs = [
    document.getElementById("guardian-name"),
    document.getElementById("guardian-email"),
    document.getElementById("guardian-phone"),
    document.getElementById("guardian-relationship"),
    document.getElementById("guardian-consent")
  ];
  const adultInputs = [
    document.getElementById("learner-email")
  ];
  let activeRequestId = null;
  let retryRequestId = null;
  let timeoutHandle = null;

  function isArabic() { return root.dataset.language === "ar"; }
  function text(en, ar) { return isArabic() ? ar : en; }

  function setTheme(theme) {
    root.dataset.theme = theme;
    try { localStorage.setItem("ah-theme", theme); } catch (_) {}
    if (themeButton) {
      const dark = theme === "dark";
      const icon = themeButton.querySelector(".theme-icon");
      const label = themeButton.querySelector(".theme-label");
      if (icon) icon.textContent = dark ? "☀" : "☾";
      if (label) label.textContent = isArabic() ? (dark ? "الوضع النهاري" : "الوضع الليلي") : (dark ? "Day mode" : "Night mode");
      themeButton.setAttribute("aria-label", isArabic() ? (dark ? "التبديل إلى الوضع النهاري" : "التبديل إلى الوضع الليلي") : (dark ? "Switch to day theme" : "Switch to night theme"));
    }
  }
  window.refreshThemeLabels = () => setTheme(root.dataset.theme || "dark");
  setTheme(root.dataset.theme || "dark");
  themeButton?.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  function updateApplicantFields() {
    const age = Number(ageInput?.value);
    const validAge = Number.isInteger(age) && age >= 1 && age <= 120;
    const isMinor = validAge && age < 18;
    const isAdult = validAge && age >= 18;

    if (guardianFields) guardianFields.hidden = !isMinor;
    if (adultFields) adultFields.hidden = !isAdult;
    guardianInputs.forEach((input) => {
      if (!input) return;
      input.required = isMinor;
      input.disabled = !isMinor;
    });
    adultInputs.forEach((input) => {
      if (!input) return;
      input.required = isAdult;
      input.disabled = !isAdult;
    });
  }
  ageInput?.addEventListener("input", () => { updateApplicantFields(); if (!activeRequestId) retryRequestId = null; });
  ageInput?.addEventListener("change", () => { updateApplicantFields(); if (!activeRequestId) retryRequestId = null; });
  form?.addEventListener("input", () => { if (!activeRequestId) retryRequestId = null; });
  updateApplicantFields();

  function newRequestId() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    return "ahe-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  }

  function setStatus(message, kind) {
    if (!status) return;
    status.textContent = message;
    status.dataset.state = kind || "info";
  }

  function localizeServerError(message) {
    if (!isArabic()) return message;
    const translations = {
      "Enter a valid age in whole years.": "يرجى إدخال العمر كعدد صحيح من السنوات.",
      "Please select a valid English program.": "يرجى اختيار برنامج إنجليزي صحيح.",
      "Current English level is required.": "يرجى تحديد مستوى اللغة الإنجليزية الحالي.",
      "Please select a valid English level.": "يرجى اختيار مستوى إنجليزي صحيح.",
      "Please acknowledge the Privacy Notice before submitting.": "يرجى تأكيد الاطلاع على إشعار الخصوصية قبل الإرسال.",
      "Enter a valid parent or legal guardian email address.": "يرجى إدخال بريد إلكتروني صحيح لولي الأمر أو الوصي القانوني.",
      "Select Parent or Legal guardian.": "يرجى اختيار أحد الوالدين أو وصي قانوني.",
      "A parent or legal guardian must provide consent for every applicant under 18.": "يجب على ولي الأمر أو الوصي القانوني تقديم الموافقة لكل متقدم دون 18 عاماً.",
      "Enter a valid email address.": "يرجى إدخال بريد إلكتروني صحيح.",
      "This program is not currently accepting applications.": "هذا البرنامج لا يستقبل طلبات حالياً."
    };
    return translations[message] || message;
  }

  function setBusy(busy) {
    if (submitButton) {
      submitButton.disabled = busy;
      submitButton.textContent = busy
        ? text("Submitting application…", "جارٍ إرسال الطلب…")
        : text("Submit application →", "إرسال الطلب ←");
    }
  }

  function isTrustedAppsScriptOrigin(origin) {
    try {
      const host = new URL(origin).hostname;
      return host === "script.google.com" || host.endsWith(".googleusercontent.com");
    } catch (_) { return false; }
  }

  window.addEventListener("message", (event) => {
    const data = event.data;
    if (!activeRequestId || !data || data.channel !== CHANNEL) return;
    if (!isTrustedAppsScriptOrigin(event.origin)) return;
    if (data.requestId !== activeRequestId) return;

    if (timeoutHandle) window.clearTimeout(timeoutHandle);
    timeoutHandle = null;
    activeRequestId = null;
    retryRequestId = null;
    setBusy(false);

    if (data.ok) {
      const ref = data.applicationId || "";
      setStatus(
        text("Application received. Reference: ", "تم استلام الطلب. الرقم المرجعي: ") + ref +
        text(". Admission is not confirmed; our team will contact you after review.", ". لم يتم تأكيد القبول بعد؛ سيتواصل معك فريقنا بعد مراجعة الطلب."),
        "success"
      );
      form.reset();
      updateApplicantFields();
    } else {
      setStatus(localizeServerError(data.message || text("We could not process this application. Please review the form and try again.", "تعذر معالجة الطلب. يرجى مراجعة البيانات والمحاولة مرة أخرى.")), "error");
    }
  });

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    updateApplicantFields();
    if (!form.reportValidity()) return;
    if (activeRequestId) return;

    const age = Number(ageInput.value);
    const isMinor = Number.isInteger(age) && age < 18;
    const privacy = document.getElementById("privacy-acknowledged");
    const guardianConsent = document.getElementById("guardian-consent");

    if (isMinor && !guardianConsent?.checked) {
      setStatus(text("A parent or legal guardian must provide consent for applicants under 18.", "يجب على ولي الأمر أو الوصي القانوني تقديم الموافقة للمتقدمين دون 18 عاماً."), "error");
      guardianConsent?.focus();
      return;
    }
    if (!privacy?.checked) {
      setStatus(text("Please acknowledge the Privacy Notice before submitting.", "يرجى تأكيد الاطلاع على إشعار الخصوصية قبل الإرسال."), "error");
      privacy?.focus();
      return;
    }

    activeRequestId = retryRequestId || newRequestId();
    retryRequestId = activeRequestId;
    const requestIdField = document.getElementById("client-request-id");
    if (requestIdField) requestIdField.value = activeRequestId;
    form.action = APPS_SCRIPT_URL;
    form.target = "ahe-response-frame";
    setBusy(true);
    setStatus(text("Sending your application securely. Please wait…", "جارٍ إرسال طلبك بشكل آمن. يرجى الانتظار…"), "info");

    timeoutHandle = window.setTimeout(() => {
      if (!activeRequestId) return;
      activeRequestId = null;
      timeoutHandle = null;
      setBusy(false);
      setStatus(text("We could not verify the response. Your application may have been received. Please contact the academy before submitting again to avoid a duplicate.", "تعذر التحقق من نتيجة الإرسال. ربما وصل طلبك بالفعل. يرجى التواصل مع الأكاديمية قبل إعادة الإرسال لتجنب تكرار الطلب."), "warning");
    }, 30000);

    // A normal form POST into a hidden iframe avoids exposing Google credentials
    // and does not rely on an unreadable no-cors fetch response.
    HTMLFormElement.prototype.submit.call(form);
  });
})();
