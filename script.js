(() => {
  const FRAME_COUNT = 92;
  const FRAME_PATH = (index) => `frames/frame_${String(index).padStart(4, '0')}.jpg`;

  const canvas = document.getElementById('scroll-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const loader = document.getElementById('loader');
  const loaderText = document.getElementById('loader-text');
  const loaderBar = document.getElementById('loader-bar');

  const images = [];
  let loadedCount = 0;
  let targetFraction = 0;
  let currentFraction = 0;
  let lastDrawnIndex = -1;
  let hasDrawnFirstFrame = false;
  let isReady = false;

  // LERP factor: 0.08 offers silky, high-end momentum damping
  const LERP_FACTOR = 0.08;

  // Adjust canvas size for sharp rendering on Retina/HiDPI screens
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    // Redraw current frame immediately after resize
    const targetIdx = lastDrawnIndex >= 0 ? lastDrawnIndex : 0;
    drawFrame(targetIdx);
  }

  // Draw image to fill canvas (cover mode) while preserving aspect ratio
  function drawCoverImage(img) {
    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;

    if (!iw || !ih || cw === 0 || ch === 0) return;

    const canvasAspect = cw / ch;
    const imgAspect = iw / ih;

    let sx, sy, sWidth, sHeight;

    if (canvasAspect > imgAspect) {
      sWidth = iw;
      sHeight = iw / canvasAspect;
      sx = 0;
      sy = (ih - sHeight) / 2;
    } else {
      sHeight = ih;
      sWidth = ih * canvasAspect;
      sx = (iw - sWidth) / 2;
      sy = 0;
    }

    ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, cw, ch);
  }

  // Find nearest loaded frame if target frame is still buffering
  function getNearestLoadedFrame(targetIdx) {
    if (images[targetIdx] && images[targetIdx].complete && images[targetIdx].naturalWidth > 0) {
      return images[targetIdx];
    }
    // Search outwards
    for (let offset = 1; offset < FRAME_COUNT; offset++) {
      const prev = targetIdx - offset;
      if (prev >= 0 && images[prev]?.complete && images[prev].naturalWidth > 0) {
        return images[prev];
      }
      const next = targetIdx + offset;
      if (next < FRAME_COUNT && images[next]?.complete && images[next].naturalWidth > 0) {
        return images[next];
      }
    }
    return null;
  }

  function drawFrame(frameIndex) {
    const img = getNearestLoadedFrame(frameIndex);
    if (!img) return false;
    drawCoverImage(img);
    return true;
  }

  // Update target fraction from scroll position
  function updateScroll() {
    const scrollTop = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const scrollHeight = Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight,
      document.body.offsetHeight,
      document.documentElement.offsetHeight,
      document.body.clientHeight,
      document.documentElement.clientHeight
    );
    const maxScroll = scrollHeight - window.innerHeight;
    if (maxScroll <= 0) {
      targetFraction = 0;
    } else {
      targetFraction = Math.max(0, Math.min(1, scrollTop / maxScroll));
    }
  }

  // Hero cutout element for layering over typography
  const heroCutout = document.getElementById('hero-cutout-layer');

  // Main animation render loop with smooth interpolation
  function loop() {
    // Interpolate towards target scroll position
    const diff = targetFraction - currentFraction;
    if (Math.abs(diff) < 0.0001) {
      currentFraction = targetFraction;
    } else {
      currentFraction += diff * LERP_FACTOR;
    }

    // Smoothly dissolve hero cutout as video scrubbing begins (over first 3% of scroll)
    if (heroCutout) {
      const cutoutOpacity = Math.max(0, Math.min(1, 1 - (currentFraction * 30)));
      heroCutout.style.opacity = cutoutOpacity.toFixed(3);
      heroCutout.style.visibility = cutoutOpacity <= 0.001 ? 'hidden' : 'visible';
    }

    // Map 0.0 - 1.0 to frame index (0 to FRAME_COUNT - 1)
    const frameIndex = Math.min(
      FRAME_COUNT - 1,
      Math.max(0, Math.round(currentFraction * (FRAME_COUNT - 1)))
    );

    if (frameIndex !== lastDrawnIndex || !hasDrawnFirstFrame) {
      if (drawFrame(frameIndex)) {
        lastDrawnIndex = frameIndex;
        hasDrawnFirstFrame = true;
      }
    }

    requestAnimationFrame(loop);
  }

  // Preload all frames
  function preloadImages() {
    for (let i = 1; i <= FRAME_COUNT; i++) {
      const img = new Image();
      const index = i - 1;

      img.onload = () => {
        loadedCount++;
        const percent = Math.round((loadedCount / FRAME_COUNT) * 100);
        if (loaderText) loaderText.textContent = `Loading portfolio ${percent}%`;
        if (loaderBar) loaderBar.style.width = `${percent}%`;

        // Render first available frame immediately so screen never stays blank
        if (!hasDrawnFirstFrame) {
          if (drawFrame(0)) {
            lastDrawnIndex = 0;
            hasDrawnFirstFrame = true;
          }
        }

        // When all frames are ready, fade out loader
        if (loadedCount >= FRAME_COUNT && !isReady) {
          isReady = true;
          setTimeout(() => {
            if (loader) loader.classList.add('loaded');
          }, 200);
        }
      };

      img.onerror = () => {
        console.warn(`Failed to load frame ${i}`);
        loadedCount++;
      };

      img.src = FRAME_PATH(i);
      images.push(img);
    }
  }

  // Active navigation pill tracking on scroll & header blur
  function setupNavObserver() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-pill');
    const navWrapper = document.querySelector('.navbar-wrapper');

    window.addEventListener('scroll', () => {
      // Header backdrop transition
      if (navWrapper) {
        if (window.scrollY > 40) {
          navWrapper.classList.add('scrolled');
        } else {
          navWrapper.classList.remove('scrolled');
        }
      }

      let currentSection = '';
      const scrollPos = window.scrollY + 250;

      sections.forEach(section => {
        const top = section.offsetTop;
        const height = section.offsetHeight;
        if (scrollPos >= top && scrollPos < top + height) {
          currentSection = section.getAttribute('id');
        }
      });

      navLinks.forEach(link => {
        link.classList.remove('active');
        if (currentSection && link.getAttribute('href') === `#${currentSection}`) {
          link.classList.add('active');
        }
      });
    }, { passive: true });
  }

  // Mobile drawer interaction logic
  function setupMobileNav() {
    const menuBtn = document.getElementById('mobile-menu-btn');
    const drawer = document.getElementById('mobile-nav-drawer');
    const overlay = document.getElementById('mobile-nav-overlay');
    const links = document.querySelectorAll('.mobile-nav-link, .mobile-cta-btn');

    if (!menuBtn || !drawer) return;

    function toggleMenu(open) {
      const isOpen = typeof open === 'boolean' ? open : !drawer.classList.contains('open');
      menuBtn.classList.toggle('open', isOpen);
      drawer.classList.toggle('open', isOpen);
      menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      drawer.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
      document.body.style.overflow = isOpen ? 'hidden' : '';
    }

    menuBtn.addEventListener('click', () => toggleMenu());
    if (overlay) overlay.addEventListener('click', () => toggleMenu(false));

    links.forEach(link => {
      link.addEventListener('click', () => toggleMenu(false));
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) {
        toggleMenu(false);
      }
    });
  }

  // Event Listeners
  window.addEventListener('scroll', updateScroll, { passive: true });
  document.addEventListener('scroll', updateScroll, { passive: true });
  
  let lastWidth = window.innerWidth;
  let lastHeight = window.innerHeight;

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // On mobile, ignore minor height fluctuations caused by URL bar collapsing
    if (w !== lastWidth || Math.abs(h - lastHeight) > 80) {
      lastWidth = w;
      lastHeight = h;
      resizeCanvas();
    }
    updateScroll();
  }, { passive: true });

  // Keyboard navigation support for accessibility (Arrow Up/Down, Page Up/Down)
  window.addEventListener('keydown', (e) => {
    const scrollAmount = window.innerHeight * 0.45;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      window.scrollBy({ top: scrollAmount, behavior: 'smooth' });
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      window.scrollBy({ top: -scrollAmount, behavior: 'smooth' });
    } else if (e.key === 'Home') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (e.key === 'End') {
      e.preventDefault();
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    }
  });

  // Initialization
  resizeCanvas();
  updateScroll();
  preloadImages();
  setupNavObserver();
  setupMobileNav();
  requestAnimationFrame(loop);
})();
