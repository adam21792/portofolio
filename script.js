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
      const arabic = root.dataset.language === 'ar';
      themeButton.querySelector('.theme-label').textContent = arabic ? (dark ? 'الوضع النهاري' : 'الوضع الليلي') : (dark ? 'Day mode' : 'Night mode');
      themeButton.setAttribute('aria-label', arabic ? (dark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي') : (dark ? 'Switch to day theme' : 'Switch to night theme'));
    }
  };
  window.refreshThemeLabels = () => setTheme(root.dataset.theme || 'dark');
  setTheme(root.dataset.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
  themeButton?.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

  const closeMenu = () => {
    nav?.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
    menuButton?.setAttribute('aria-label', root.dataset.language === 'ar' ? 'فتح القائمة' : 'Open navigation');
  };
  menuButton?.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', root.dataset.language === 'ar' ? (open ? 'إغلاق القائمة' : 'فتح القائمة') : (open ? 'Close navigation' : 'Open navigation'));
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
    try { await navigator.clipboard.writeText(email); showToast(root.dataset.language === 'ar' ? 'تم نسخ البريد الإلكتروني' : 'Email address copied'); }
    catch (_) {
      const field = document.createElement('textarea');
      field.value = email; field.style.position = 'fixed'; field.style.opacity = '0';
      document.body.appendChild(field); field.select();
      const copied = document.execCommand('copy'); field.remove();
      showToast(copied ? (root.dataset.language === 'ar' ? 'تم نسخ البريد الإلكتروني' : 'Email address copied') : email);
    }
  });
  // Hero portrait carousel: auto-rotates and also supports manual controls.
  const portraitImage = document.getElementById('hero-portrait-image');
  const portraitFrame = document.getElementById('hero-portrait-carousel');
  if (portraitImage && portraitFrame) {
    const portraitSlides = [
      { src: 'https://i.postimg.cc/5y7t3Csb/CEO.jpg', alt: 'Adam Haroon portrait', fit: 'cover' },
      { src: 'https://i.postimg.cc/SxDh3M8M/qualb.png', alt: 'Adam Haroon qualification image', fit: 'cover' },
      { src: 'https://i.postimg.cc/V6hNKmV4/favicon.png', alt: 'Adam Haroon logo', fit: 'contain' }
    ];
    const dots = [...portraitFrame.querySelectorAll('[data-portrait-slide]')];
    const fallback = document.getElementById('portrait-fallback');
    let portraitIndex = 0;
    let portraitTimer;
    const showPortrait = index => {
      portraitIndex = (index + portraitSlides.length) % portraitSlides.length;
      const slide = portraitSlides[portraitIndex];
      portraitImage.classList.add('is-changing');
      const preload = new Image();
      preload.onload = () => {
        portraitImage.src = slide.src;
        portraitImage.alt = slide.alt;
        portraitImage.dataset.slideIndex = String(portraitIndex);
        portraitImage.classList.remove('is-changing');
        portraitImage.hidden = false;
        if (fallback) fallback.hidden = true;
      };
      preload.onerror = () => {
        portraitImage.classList.remove('is-changing');
        if (portraitIndex === 0) { portraitImage.hidden = true; if (fallback) fallback.hidden = false; }
        // Keep the current valid photo visible if a later remote image is unavailable.
      };
      preload.src = slide.src;
      dots.forEach((dot, dotIndex) => {
        const active = dotIndex === portraitIndex;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-pressed', String(active));
      });
    };
    const restartPortraitTimer = () => {
      window.clearInterval(portraitTimer);
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        portraitTimer = window.setInterval(() => showPortrait(portraitIndex + 1), 5000);
      }
    };
    portraitFrame.querySelector('.portrait-prev')?.addEventListener('click', () => { showPortrait(portraitIndex - 1); restartPortraitTimer(); });
    portraitFrame.querySelector('.portrait-next')?.addEventListener('click', () => { showPortrait(portraitIndex + 1); restartPortraitTimer(); });
    dots.forEach(dot => dot.addEventListener('click', () => { showPortrait(Number(dot.dataset.portraitSlide)); restartPortraitTimer(); }));
    portraitFrame.addEventListener('mouseenter', () => window.clearInterval(portraitTimer));
    portraitFrame.addEventListener('mouseleave', restartPortraitTimer);
    portraitFrame.addEventListener('focusin', () => window.clearInterval(portraitTimer));
    portraitFrame.addEventListener('focusout', event => { if (!portraitFrame.contains(event.relatedTarget)) restartPortraitTimer(); });
    showPortrait(0);
    restartPortraitTimer();
  }

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
  document.querySelectorAll('a[target="_blank"]').forEach(link => link.setAttribute('rel', 'noopener noreferrer'));
})();
