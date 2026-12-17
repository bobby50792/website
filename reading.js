(() => {
  const main = document.getElementById("quarto-document-content");
  if (!main || !document.body.matches(".notes-studio, .explore-article")) return;

  const clamp = value => Math.min(1, Math.max(0, value));

  // The article can change height after typesetting, filtering and expanding examples.
  const bar = document.createElement("div");
  bar.className = "reading-progress";
  bar.setAttribute("role", "progressbar");
  bar.setAttribute("aria-label", document.documentElement.lang.startsWith("zh") ? "阅读进度" : "Reading progress");
  document.body.append(bar);
  const range = () => Math.max(0, main.getBoundingClientRect().bottom + scrollY - innerHeight);
  let frame;
  const refresh = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      const length = range();
      const progress = length ? clamp(scrollY / length) : 0;
      bar.hidden = !length;
      bar.style.transform = `scaleX(${progress})`;
      bar.setAttribute("aria-valuenow", Math.round(progress * 100));
    });
  };
  new ResizeObserver(refresh).observe(main);
  window.addEventListener("scroll", refresh, { passive: true });
  window.addEventListener("resize", refresh);
  window.addEventListener("pageshow", refresh);
  refresh();
})();
