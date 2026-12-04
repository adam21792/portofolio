(() => {
  const root = document.documentElement;
  const themeButton = document.getElementById('theme-toggle');
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.getElementById('primary-nav');
  const toast = document.getElementById('toast');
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
  setTheme(root.dataset.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
  themeButton?.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

  const closeMenu = () => {
    nav?.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
    menuButton?.setAttribute('aria-label', 'Open navigation');
  };
  menuButton?.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });
  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });

  const filters = [...document.querySelectorAll('[data-class-filter]')];
  const cards = [...document.querySelectorAll('[data-class-category]')];
  filters.forEach(button => button.addEventListener('click', () => {
    const category = button.dataset.classFilter;
    filters.forEach(item => {
      const active = item === button;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    cards.forEach(card => { card.hidden = category !== 'all' && card.dataset.classCategory !== category; });
  }));

  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), { threshold: .12 });
    revealItems.forEach(item => observer.observe(item));
  } else revealItems.forEach(item => item.classList.add('is-visible'));

  const backTop = document.getElementById('back-to-top');
  const sections = [...document.querySelectorAll('main section[id]')];
  const links = [...document.querySelectorAll('.nav-links a')];
  const updateScroll = () => {
    backTop?.classList.toggle('visible', window.scrollY > 500);
    let current = 'home';
    sections.forEach(section => { if (window.scrollY >= section.offsetTop - 150) current = section.id; });
    links.forEach(link => {
      const active = link.getAttribute('href') === `#${current}`;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
    });
  };
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();
  backTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  const showToast = message => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove('show'), 2400);
  };
  document.getElementById('copy-email')?.addEventListener('click', async () => {
    const email = 'adamharoon799@gmail.com';
    try { await navigator.clipboard.writeText(email); showToast('Email address copied'); }
    catch (_) {
      const field = document.createElement('textarea');
      field.value = email; field.style.position = 'fixed'; field.style.opacity = '0';
      document.body.appendChild(field); field.select();
      const copied = document.execCommand('copy'); field.remove();
      showToast(copied ? 'Email address copied' : email);
    }
  });
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
  document.querySelectorAll('a[target="_blank"]').forEach(link => link.setAttribute('rel', 'noopener noreferrer'));
})();
