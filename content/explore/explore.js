(() => {
  const back = document.querySelector(".explore-back");
  if (back) {
    const url = back.querySelector("a").href;
    for (const link of document.querySelectorAll("#quarto-header .nav-link")) {
      if (link.href === url) {
        link.classList.add("active");
        link.setAttribute("aria-current", "page");
      }
    }
    const time = back.querySelector("time");
    if (time) {
      time.textContent = new Intl.DateTimeFormat("en-US", {
        month: "short", day: "2-digit", year: "numeric", timeZone: "UTC"
      }).format(new Date(time.dateTime));
    }
  }

  const carousel = document.querySelector(".explore-carousel");
  if (!carousel) return;
  const slides = carousel.querySelectorAll(".explore-slides a");
  if (slides.length < 2) return;
  const dots = carousel.querySelectorAll(".explore-dots button");
  const previous = carousel.querySelector(".explore-previous");
  const next = carousel.querySelector(".explore-next");
  let active = 0;

  function show(index) {
    const focused = document.activeElement === slides[active];
    active = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.hidden = i !== active;
      dots[i].setAttribute("aria-pressed", i === active);
    });
    if (focused) slides[active].focus({ preventScroll: true });
  }

  previous.addEventListener("click", () => show(active - 1));
  next.addEventListener("click", () => show(active + 1));
  dots.forEach((dot, i) => dot.addEventListener("click", () => show(i)));
  carousel.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    show(active + (event.key === "ArrowLeft" ? -1 : 1));
    if (event.target.closest(".explore-dots")) dots[active].focus();
  });
  previous.hidden = next.hidden = carousel.querySelector(".explore-dots").hidden = false;
})();
