// Scroll to top
const scrollTop = document.querySelector(".scroll-top");

const toggleScrollTop = () => scrollTop.classList.toggle("active", window.scrollY >= 600);
window.addEventListener("scroll", toggleScrollTop, { passive: true });
toggleScrollTop();

scrollTop.addEventListener("click", () => window.scrollTo({ top: 0 }));

// Watch video: the player loads when the dialog opens and is removed when it closes
const dialog = document.getElementById("watchModal");
const player = dialog.querySelector("iframe");

document.querySelector(".show-video").addEventListener("click", () => {
  player.src = player.dataset.src;
  dialog.showModal();
});

dialog.addEventListener("click", (event) => {
  // A click on the dialog element itself is a click on the backdrop
  if (event.target === dialog || event.target.closest(".close")) dialog.close();
});

dialog.addEventListener("close", () => player.removeAttribute("src"));
