// Project drawers: each card opens its project in a drawer that slides in from the right.
// Close with the X, Escape, or a click on the dimmed page; Previous / Next (or the left and
// right arrow keys) move between projects without closing.

const cards = [...document.querySelectorAll('.project-card')];
const modals = cards.map((card) => document.getElementById(card.dataset.modal));
const behind = document.querySelectorAll('#pages, #sidebar'); // Made inert while a drawer is open

let current = null; // Index of the open drawer
let opener = null; // The card that opened it, so focus can go back there on close

const titleOf = (i) => cards[i].querySelector('.pc-title').textContent;

function setInert(on) {
  behind.forEach((el) => (on ? el.setAttribute('inert', '') : el.removeAttribute('inert')));
}

function open(i, from) {
  opener = from;
  current = i;
  const modal = modals[i];
  modal.querySelector('.modal-content').scrollTop = 0;
  modal.classList.add('open');
  document.body.classList.add('modal-open');
  setInert(true);
  modal.querySelector('.close').focus({ preventScroll: true });
}

function close() {
  if (current === null) return;
  modals[current].classList.remove('open');
  document.body.classList.remove('modal-open');
  setInert(false);
  if (opener) opener.focus({ preventScroll: true });
  current = null;
  opener = null;
}

// Swap straight to another project's drawer, without the slide
function go(i) {
  if (current === null || i < 0 || i >= modals.length) return;
  const from = modals[current];
  const to = modals[i];
  from.classList.add('instant');
  to.classList.add('instant');
  from.classList.remove('open');
  to.querySelector('.modal-content').scrollTop = 0;
  to.classList.add('open');
  current = i;
  opener = cards[i];
  to.querySelector('.close').focus({ preventScroll: true });
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      from.classList.remove('instant');
      to.classList.remove('instant');
    }),
  );
}

function navButton(i, direction) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = direction > 0 ? 'mn-next' : 'mn-prev';
  btn.innerHTML = `<span>${direction > 0 ? 'Next' : 'Previous'}</span><strong></strong>`;
  btn.querySelector('strong').textContent = titleOf(i);
  btn.addEventListener('click', () => go(i));
  return btn;
}

cards.forEach((card, i) => {
  const modal = modals[i];
  if (!modal) return;

  card.addEventListener('click', () => open(i, card));

  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', modal.querySelector('h2')?.textContent ?? titleOf(i));

  modal.querySelector('.close').addEventListener('click', close);

  // A click on the dimmed page beside the drawer closes it
  modal.addEventListener('click', (event) => {
    if (event.target === modal) close();
  });

  const nav = document.createElement('nav');
  nav.className = 'modal-nav';
  nav.setAttribute('aria-label', 'Other projects');
  if (i > 0) nav.appendChild(navButton(i - 1, -1));
  if (i < cards.length - 1) nav.appendChild(navButton(i + 1, 1));
  modal.querySelector('.modal-content').appendChild(nav);
});

document.addEventListener('keydown', (event) => {
  if (current === null) return;
  if (event.key === 'Escape') close();
  else if (event.key === 'ArrowRight') go(current + 1);
  else if (event.key === 'ArrowLeft') go(current - 1);
});
