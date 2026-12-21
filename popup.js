// Select all images and modals
const projectImages = document.querySelectorAll('.project-image');
const modals = document.querySelectorAll('.modal');

// The card that opened the current modal, so focus can go back to it on close
let opener = null;

// Show a modal and stop the page behind it from scrolling
function openModal(modal, from) {
  opener = from;
  modal.style.display = 'flex';
  document.body.classList.add('modal-open');
  modal.querySelector('.close').focus();
}

function closeModal(modal) {
  modal.style.display = 'none';
  document.body.classList.remove('modal-open');
  if (opener) opener.focus({ preventScroll: true });
  opener = null;
}

// Each project image opens its modal on click, or with Enter / Space from the keyboard
projectImages.forEach((image) => {
  const modal = document.getElementById(image.getAttribute('data-modal'));
  if (!modal) return;

  const title = image.closest('.project-item')?.querySelector('h2')?.textContent;
  image.setAttribute('tabindex', '0');
  image.setAttribute('role', 'button');
  if (title) image.setAttribute('aria-label', title);

  image.addEventListener('click', () => openModal(modal, image));
  image.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openModal(modal, image);
    }
  });
});

// Add event listener to close buttons
modals.forEach((modal) => {
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  const heading = modal.querySelector('h2');
  if (heading) modal.setAttribute('aria-label', heading.textContent);

  const closeBtn = modal.querySelector('.close');
  closeBtn.addEventListener('click', () => {
    closeModal(modal);
  });

  // Close modal when clicking outside of content
  modal.addEventListener('click', (event) => {
    if (event.target === modal) {
      closeModal(modal);
    }
  });
});

// Close the open modal with the Escape key
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  modals.forEach((modal) => {
    if (modal.style.display === 'flex') closeModal(modal);
  });
});
