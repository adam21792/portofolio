
(() => {
  const APPS_SCRIPT_URL =
    "https://script.google.com/macros/s/AKfycbwxOlhwtCOadLDX_kOFkk3_WTf7FvJEbxAHoOkEhjFiX3KEau0LZJ6Fjhh-SJqTEMf4qg/exec";

  const root = document.documentElement;
  const themeButton = document.getElementById("theme-toggle");

  function setTheme(theme) {
    root.dataset.theme = theme;

    try {
      localStorage.setItem("ah-theme", theme);
    } catch (_) {}

    if (themeButton) {
      const dark = theme === "dark";
      const icon = themeButton.querySelector(".theme-icon");
      const label = themeButton.querySelector(".theme-label");

      if (icon) icon.textContent = dark ? "☀" : "☾";
      if (label) label.textContent = dark ? "Day mode" : "Night mode";

      themeButton.setAttribute(
        "aria-label",
        dark ? "Switch to day theme" : "Switch to night theme"
      );
    }
  }

  setTheme(root.dataset.theme || "dark");

  themeButton?.addEventListener("click", () => {
    setTheme(root.dataset.theme === "dark" ? "light" : "dark");
  });

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  const form = document.getElementById("enrollment-form");
  const status = document.getElementById("form-status");
  const submitButton = form?.querySelector('button[type="submit"]');

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!form.reportValidity()) return;

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Submitting...";
    }

    if (status) {
      status.textContent = "Sending your inquiry. Please wait...";
    }

    const formData = new FormData(form);
    const payload = new URLSearchParams();

    const fields = [
      "guardianName",
      "guardianEmail",
      "guardianPhone",
      "studentName",
      "studentAge",
      "englishLevel",
      "lessonFormat",
      "schedule",
      "notes"
    ];

    fields.forEach((field) => {
      payload.set(field, String(formData.get(field) || "").trim());
    });

    try {
      await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        body: payload
      });

      if (status) {
        status.textContent =
          "Thank you! Your inquiry has been submitted. " +
          "The academy will contact your parent or guardian soon. " +
          "Please note that submission must still be verified in the academy register.";
      }

      form.reset();

    } catch (error) {
      if (status) {
        status.textContent =
          "We couldn't submit your inquiry. Please check your connection and try again.";
      }

    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Submit enrollment inquiry →";
      }
    }
  });
})();
