const header = document.querySelector(".site-header");

const syncHeaderShadow = () => {
  header.toggleAttribute("data-scrolled", window.scrollY > 12);
};

syncHeaderShadow();
window.addEventListener("scroll", syncHeaderShadow, { passive: true });
