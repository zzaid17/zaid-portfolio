// Give the fixed nav a background once the user scrolls away from the top of the page
const nav = document.querySelector('#header nav');

function updateNav() {
  nav.classList.toggle('scrolled', window.scrollY > 10);
}

window.addEventListener('scroll', updateNav, { passive: true });
updateNav();
