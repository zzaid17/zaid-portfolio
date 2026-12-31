// Desktop page layout: shows one page at a time in the panel beside the sidebar.
// Pages change from the sidebar, the "Next" button at the bottom of each page, or by scrolling
// past the end (or start) of a page (with the wheel, a swipe, the keyboard or middle-click scrolling). Phones and tablets keep the normal scrolling page.

const desktop = window.matchMedia('(min-width: 900px)');
const pages = [...document.querySelectorAll('.page')];
const ids = pages.map((p) => p.id);
const sidebarLinks = [...document.querySelectorAll('.sb-nav a')];

const PUSH_NEEDED = 400; // Pixels of scrolling past the edge of a page before it changes
const PUSH_RESET_MS = 500; // A pause this long cancels a half-finished push
const ARRIVE_IGNORE_MS = 300; // Ignore leftover trackpad momentum right after reaching an edge
const LOCK_MS = 900; // No new page change while a slide is still running
const TOUCH_NEEDED = 120; // Finger travel past the edge, for touch screens in desktop layout

let enabled = false;
let current = 0;
let lockedUntil = 0;
let push = 0;
let pushTimer = null;
let edgeSince = 0;

const label = (page) => sidebarLinks.find((a) => a.getAttribute('href') === '#' + page.id)?.textContent ?? page.id;

// "Next: ..." button at the bottom of every page but the last
pages.slice(0, -1).forEach((page, i) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'next-page';
  btn.innerHTML =
    `<span>Next: ${label(pages[i + 1])}</span>` +
    '<i class="fa-solid fa-chevron-down" aria-hidden="true"></i>' +
    '<span class="np-bar"><span></span></span>';
  btn.addEventListener('click', () => show(i + 1, { history: 'push' }));
  page.appendChild(btn);
});

// The same shortcut in the top left of the panel, for long pages (like Experience) where the
// button above is a long scroll away. It shows while the page's own Next button is out of view.
const skip = document.createElement('button');
skip.type = 'button';
skip.className = 'skip-next';
skip.innerHTML = '<span></span><i class="fa-solid fa-chevron-down" aria-hidden="true"></i>';
skip.addEventListener('click', () => show(current + 1, { history: 'push' }));
// Placed before the pages, so the last page stays :last-child (style.css centres it with that)
document.getElementById('pages').prepend(skip);

function updateSkip() {
  const page = pages[current];
  const bottomBtn = page?.querySelector('.next-page');
  // Visible once the bottom button's top edge is inside the panel
  const bottomInView = bottomBtn && bottomBtn.getBoundingClientRect().top < page.getBoundingClientRect().bottom;
  const visible = enabled && bottomBtn && !bottomInView;
  skip.classList.toggle('visible', Boolean(visible));
  skip.tabIndex = visible ? 0 : -1;
  if (visible) skip.querySelector('span').textContent = `Next: ${label(pages[current + 1])}`;
}

pages.forEach((p) => p.addEventListener('scroll', () => p === pages[current] && updateSkip(), { passive: true }));
window.addEventListener('resize', updateSkip);
window.addEventListener('load', updateSkip); // Images change page heights once they arrive

pages.forEach((p) => p.setAttribute('tabindex', '-1'));

const indexFromHash = () => Math.max(0, ids.indexOf(location.hash.slice(1)));

function atBottom(p) {
  return p.scrollTop + p.clientHeight >= p.scrollHeight - 2;
}

function atTop(p) {
  return p.scrollTop <= 1;
}

function setBar(value) {
  const bar = pages[current]?.querySelector('.next-page');
  if (bar) bar.style.setProperty('--p', Math.min(1, Math.max(0, value)));
}

function resetPush() {
  push = 0;
  clearTimeout(pushTimer);
  setBar(0);
}

function show(i, { history: mode = null, landAtBottom = false } = {}) {
  if (i < 0 || i >= pages.length) return;
  const changed = i !== current;

  pages.forEach((p, j) => {
    p.classList.toggle('active', j === i);
    p.classList.toggle('before', j < i);
  });

  const page = pages[i];
  page.scrollTop = landAtBottom ? page.scrollHeight : 0;
  page.focus({ preventScroll: true }); // So the arrow keys and Page Down scroll this page

  resetPush();
  current = i;
  if (changed) lockedUntil = performance.now() + LOCK_MS;
  edgeSince = 0;

  sidebarLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + ids[i]));
  updateSkip();

  const url = '#' + ids[i];
  if (mode === 'push' && location.hash !== url) history.pushState(null, '', url);
  if (mode === 'replace') history.replaceState(null, '', url);
}

function advance(direction) {
  if (direction > 0) show(current + 1, { history: 'replace' });
  else show(current - 1, { history: 'replace', landAtBottom: true });
}

// Scrolling past the end of a page fills the bar under "Next", then moves on
function onWheel(e) {
  if (!enabled || e.ctrlKey || document.body.classList.contains('modal-open')) return;

  const now = performance.now();
  if (now < lockedUntil) {
    e.preventDefault(); // Swallow momentum from the scroll that changed the page
    return;
  }

  const page = pages[current];
  const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
  const pushingDown = dy > 0 && atBottom(page) && current < pages.length - 1;
  const pushingUp = dy < 0 && atTop(page) && current > 0;

  if (!pushingDown && !pushingUp) {
    edgeSince = 0;
    resetPush();
    return;
  }

  if (!edgeSince) edgeSince = now;
  if (now - edgeSince < ARRIVE_IGNORE_MS) return;
  if (Math.sign(dy) !== Math.sign(push)) push = 0;

  push += dy;
  if (pushingDown) setBar(push / PUSH_NEEDED);
  clearTimeout(pushTimer);
  pushTimer = setTimeout(resetPush, PUSH_RESET_MS);

  if (Math.abs(push) >= PUSH_NEEDED) advance(Math.sign(push));
}

// Same idea for touch screens wide enough to get the desktop layout
let touchY = null;
let touchFromBottom = false;
let touchFromTop = false;

function onTouchStart(e) {
  touchY = null;
  if (!enabled || document.body.classList.contains('modal-open')) return;
  if (e.target.closest('[data-own-input]')) return; // Dragging the multimeter isn't a page swipe
  const page = pages[current];
  touchY = e.touches[0].clientY;
  touchFromBottom = atBottom(page);
  touchFromTop = atTop(page);
}

function onTouchEnd(e) {
  if (!enabled || touchY === null || performance.now() < lockedUntil) return;
  const travel = touchY - e.changedTouches[0].clientY; // Positive when the finger moved up
  touchY = null;
  if (travel > TOUCH_NEEDED && touchFromBottom && current < pages.length - 1) advance(1);
  else if (travel < -TOUCH_NEEDED && touchFromTop && current > 0) advance(-1);
}

// Page Down / Space / arrows at the end of a page move to the next one
function onKey(e) {
  if (!enabled || document.body.classList.contains('modal-open')) return;
  // Elements marked data-own-input (the multimeter) use these keys themselves
  if (e.target.closest('input, textarea, select, button, [contenteditable], [data-own-input]')) return;
  const page = pages[current];
  if (['PageDown', 'ArrowDown', ' '].includes(e.key) && atBottom(page) && current < pages.length - 1) {
    e.preventDefault();
    advance(1);
  } else if (['PageUp', 'ArrowUp'].includes(e.key) && atTop(page) && current > 0) {
    e.preventDefault();
    advance(-1);
  }
}

// Links to a page (sidebar, anywhere in the text) switch pages instead of jumping down the document
function onClick(e) {
  if (!enabled) return;
  const link = e.target.closest('a[href^="#"]');
  if (!link) return;
  const i = ids.indexOf(link.getAttribute('href').slice(1));
  if (i === -1) return;
  e.preventDefault();
  show(i, { history: 'push' });
}

// Middle-click scrolling: press the middle button and move the mouse up or down to scroll, faster the
// further it goes from where it started. Like the browser's own version, a quick click keeps it on until
// the next click, while holding the button scrolls until it's released. Unlike the browser's version,
// it moves on to the next (or previous) page at the end of one, and it also works on Macs.
const AUTO_DEAD_ZONE = 12; // Pixels around the starting point where nothing scrolls
const AUTO_CLICK_MS = 300; // A press shorter than this (without moving) turns on click-to-stop mode

const marker = document.createElement('div');
marker.className = 'autoscroll-marker';
marker.setAttribute('aria-hidden', 'true');
marker.innerHTML =
  '<svg viewBox="0 0 24 24"><path d="M12 3l5 6H7zM12 21l-5-6h10z"/><circle cx="12" cy="12" r="1.8"/></svg>';
document.body.append(marker);

let auto = null; // While scrolling: { x, y, mouseY, since, sticky, last, raf }
let swallowClick = false;

function startAuto(e) {
  auto = { x: e.clientX, y: e.clientY, mouseY: e.clientY, since: performance.now(), sticky: false, last: 0 };
  marker.style.left = e.clientX + 'px';
  marker.style.top = e.clientY + 'px';
  document.body.classList.add('autoscrolling');
  resetPush();
  auto.raf = requestAnimationFrame(stepAuto);
}

function stopAuto() {
  if (!auto) return;
  cancelAnimationFrame(auto.raf);
  auto = null;
  document.body.classList.remove('autoscrolling', 'autoscroll-up', 'autoscroll-down');
  resetPush();
}

function stepAuto(now) {
  if (!auto) return;
  const dt = auto.last ? Math.min(0.05, (now - auto.last) / 1000) : 0;
  auto.last = now;
  auto.raf = requestAnimationFrame(stepAuto);

  const d = auto.mouseY - auto.y;
  const dist = Math.max(0, Math.abs(d) - AUTO_DEAD_ZONE);
  const speed = Math.sign(d) * Math.min(5000, Math.pow(dist, 1.4) * 1.5); // Pixels per second
  document.body.classList.toggle('autoscroll-down', speed > 0);
  document.body.classList.toggle('autoscroll-up', speed < 0);
  if (!speed || !dt || now < lockedUntil) return;

  const page = pages[current];
  const move = speed * dt;
  const pushingDown = move > 0 && atBottom(page) && current < pages.length - 1;
  const pushingUp = move < 0 && atTop(page) && current > 0;
  if (!pushingDown && !pushingUp) {
    if (push) resetPush();
    page.scrollTop += move;
    return;
  }
  // At the end of a page, keep going and the bar under "Next" fills, then the page changes
  push += move;
  if (pushingDown) setBar(push / PUSH_NEEDED);
  if (Math.abs(push) >= PUSH_NEEDED) advance(Math.sign(push));
}

function onMouseDown(e) {
  if (auto) {
    // Any click ends click-to-stop mode, and doesn't also press whatever is under the mouse
    e.preventDefault();
    stopAuto();
    swallowClick = e.button === 0;
    return;
  }
  if (!enabled || e.button !== 1 || document.body.classList.contains('modal-open')) return;
  // Middle-clicking a link still opens it in a new tab; the multimeter and form fields are left alone
  if (e.target.closest('a[href], input, textarea, select, [contenteditable], [data-own-input]')) return;
  e.preventDefault(); // Instead of the browser's own middle-click scrolling
  startAuto(e);
}

function onMouseUp(e) {
  if (!auto || e.button !== 1 || auto.sticky) return;
  const quick = performance.now() - auto.since < AUTO_CLICK_MS;
  const still = Math.abs(auto.mouseY - auto.y) <= AUTO_DEAD_ZONE;
  if (quick && still) auto.sticky = true; // A click: keep scrolling until the next click
  else stopAuto(); // Held down: stop on release
}

document.addEventListener('mousedown', onMouseDown);
document.addEventListener('mouseup', onMouseUp);
document.addEventListener('mousemove', (e) => auto && (auto.mouseY = e.clientY), { passive: true });
document.addEventListener(
  'click',
  (e) => {
    if (!swallowClick) return;
    swallowClick = false;
    e.preventDefault();
    e.stopPropagation();
  },
  true,
);
document.addEventListener('keydown', (e) => auto && e.key === 'Escape' && stopAuto());
document.addEventListener('wheel', () => auto && stopAuto(), { passive: true });
window.addEventListener('blur', stopAuto);

function enable() {
  enabled = true;
  document.body.classList.add('paged', 'no-anim');
  window.scrollTo(0, 0);
  current = -1;
  show(indexFromHash());
  lockedUntil = 0;
  // Let the first page appear without sliding in, then turn the animation on
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('no-anim')));
}

function disable() {
  const page = pages[current];
  stopAuto();
  enabled = false;
  updateSkip();
  resetPush();
  document.body.classList.remove('paged');
  pages.forEach((p) => p.classList.remove('active', 'before'));
  if (page && page.id !== 'home') page.scrollIntoView();
}

history.scrollRestoration = 'manual';
document.addEventListener('wheel', onWheel, { passive: false });
document.addEventListener('touchstart', onTouchStart, { passive: true });
document.addEventListener('touchend', onTouchEnd, { passive: true });
document.addEventListener('keydown', onKey);
document.addEventListener('click', onClick);
window.addEventListener('popstate', () => enabled && show(indexFromHash()));
desktop.addEventListener('change', (e) => (e.matches ? enable() : disable()));

if (desktop.matches) enable();
