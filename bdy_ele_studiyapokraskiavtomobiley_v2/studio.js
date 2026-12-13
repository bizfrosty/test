(() => {
  const menu = document.querySelector('.menu');
  const nav = document.querySelector('#navigation');
  function toggleMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? 'Закрыть' : 'Меню';
  }
  menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (nav.classList.contains('open') && !menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });

  const tabs = document.querySelectorAll('.models button');
  function selectCase(selected) {
    for (const tab of tabs) {
      const panel = document.getElementById(tab.getAttribute('aria-controls'));
      tab.setAttribute('aria-pressed', String(tab === selected));
      panel.hidden = tab !== selected;
    }
  }
  tabs.forEach(tab => tab.addEventListener('click', () => selectCase(tab)));
  selectCase(tabs[0]);

  const track = document.querySelector('.track');
  const [back, next] = document.querySelectorAll('.browse button');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function updateArrows() {
    back.disabled = track.scrollLeft < 2;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
  }
  function scrollGallery(direction) {
    const distance = track.children[1].offsetLeft - track.children[0].offsetLeft;
    track.scrollBy({left: distance * direction, behavior: motion.matches ? 'instant' : 'smooth'});
  }
  back.addEventListener('click', () => scrollGallery(-1));
  next.addEventListener('click', () => scrollGallery(1));
  // Keep the wheel and touch gestures native. Capture a mouse drag only
  // after movement so an ordinary click still opens the selected photo.
  let drag = null;
  track.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button === 0) {
      drag = { start: event.clientX, left: track.scrollLeft };
    }
  });
  track.addEventListener('pointermove', event => {
    if (!drag || event.pointerType !== 'mouse') return;
    if (!(event.buttons & 1)) {
      drag = null;
      return;
    }
    const distance = event.clientX - drag.start;
    if (!track.hasPointerCapture(event.pointerId)) {
      if (Math.abs(distance) < 6) return;
      track.setPointerCapture(event.pointerId);
      track.classList.add('dragging');
    }
    track.scrollLeft = drag.left - distance;
  });
  function finishDrag() {
    drag = null;
    track.classList.remove('dragging');
  }
  track.addEventListener('pointerup', finishDrag);
  track.addEventListener('lostpointercapture', finishDrag);
  track.addEventListener('scroll', updateArrows, {passive: true});
  window.addEventListener('resize', updateArrows);
  updateArrows();

  const viewer = document.querySelector('#viewer');
  const screen = viewer.querySelector('.screen');
  const title = viewer.querySelector('#viewer-title');
  const count = viewer.querySelector('.viewer-nav span');
  const [previous, following] = viewer.querySelectorAll('.viewer-nav button');
  let group = [];
  let current = 0;

  // Release the decoder and outstanding range requests on exit or slide change.
  function clearScreen() {
    const video = screen.querySelector('video');
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    screen.replaceChildren();
  }

  function show(index) {
    clearScreen();
    current = (index + group.length) % group.length;
    const button = group[current];
    const poster = button.querySelector('img');
    count.textContent = (current + 1) + ' / ' + group.length;
    title.textContent = button.getAttribute('aria-label').split(' — ')[1];
    if (button.dataset.film) {
      const video = document.createElement('video');
      video.controls = true;
      video.muted = true;
      video.playsInline = true;
      video.poster = poster.src;
      video.src = button.dataset.film;
      video.setAttribute('aria-label', title.textContent);
      screen.append(video);
      video.play().catch(() => {
        if (video.isConnected && video.error) title.textContent = 'Не удалось загрузить видео';
      });
    } else {
      const image = new Image();
      image.alt = poster.alt;
      image.src = poster.dataset.full || poster.src;
      screen.append(image);
    }
  }

  for (const button of document.querySelectorAll('.photo, .film')) {
    button.addEventListener('click', () => {
      const container = button.closest('.case, .track, .layers, .films');
      group = Array.from(container.querySelectorAll('.photo, .film'));
      viewer.showModal();
      show(group.indexOf(button));
    });
  }
  previous.addEventListener('click', () => show(current - 1));
  following.addEventListener('click', () => show(current + 1));
  viewer.querySelector('.close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', clearScreen);
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const bounds = viewer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
  });
  viewer.addEventListener('keydown', event => {
    if (event.target.tagName === 'VIDEO') return;
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) screen.querySelector('video')?.pause();
  });
})();
