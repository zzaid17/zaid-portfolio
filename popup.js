// Select all images and modals
const projectImages = document.querySelectorAll('.project-image');
const modals = document.querySelectorAll('.modal');

// Show a modal and stop the page behind it from scrolling
function openModal(modal) {
  modal.style.display = 'flex';
  document.body.classList.add('modal-open');
}

function closeModal(modal) {
  modal.style.display = 'none';
  document.body.classList.remove('modal-open');
}

// Add event listener to each project image
projectImages.forEach((image) => {
  image.addEventListener('click', () => {
    const modalId = image.getAttribute('data-modal');
    const modal = document.getElementById(modalId);
    if (modal) {
      openModal(modal);
    }
  });
});

// Add event listener to close buttons
modals.forEach((modal) => {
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
