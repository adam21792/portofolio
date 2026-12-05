(() => {
  const root = document.documentElement;
  const themeButton = document.getElementById('theme-toggle');
  const setTheme = theme => {
    root.dataset.theme = theme;
    try { localStorage.setItem('ah-theme', theme); } catch (_) {}
    if (themeButton) {
      const dark = theme === 'dark';
      themeButton.querySelector('.theme-icon').textContent = dark ? '☀' : '☾';
      themeButton.querySelector('.theme-label').textContent = dark ? 'Day mode' : 'Night mode';
      themeButton.setAttribute('aria-label', dark ? 'Switch to day theme' : 'Switch to night theme');
    }
  };
  setTheme(root.dataset.theme || 'dark');
  themeButton?.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const form = document.getElementById('enrollment-form');
  const status = document.getElementById('form-status');
  form?.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const fields = [
      ['Parent / guardian', data.get('guardianName')],
      ['Email', data.get('guardianEmail')],
      ['Phone / WhatsApp', data.get('guardianPhone')],
      ['Child first name', data.get('studentName')],
      ['Age', data.get('studentAge')],
      ['English level', data.get('englishLevel')],
      ['Preferred format', data.get('lessonFormat')],
      ['Preferred schedule', data.get('schedule') || 'Not specified'],
      ['Additional notes', data.get('notes') || 'None']
    ];
    const body = fields.map(([label, value]) => `${label}: ${value}`).join('\n');
    const subject = `Children's English enrollment inquiry — ${data.get('studentName')}`;
    const mailto = `mailto:adamharoon799@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = 'Your email app should open with the inquiry prepared. Please review it and press Send to contact Adam. This form has not stored your information.';
    window.location.href = mailto;
  });
})();
