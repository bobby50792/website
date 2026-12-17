(() => {
  const panel = document.getElementById("transit");
  if (!panel) return;
  const get = selector => panel.querySelector(selector);
  const radius = get("#radius");
  const impact = get("#impact");

  // Star radius = 1. Divide the intersection of two disks by the stellar area.
  function blocked(r, d) {
    if (d >= 1 + r) return 0;
    if (d <= 1 - r) return r * r;
    const x = (d * d + 1 - r * r) / (2 * d);
    const y = (d - x) / r;
    const arc = u => Math.acos(Math.max(-1, Math.min(1, u)));
    return (arc(x) + r * r * arc(y) - d * Math.sqrt(Math.max(0, 1 - x * x))) / Math.PI;
  }

  function update() {
    const r = Number(radius.value) / 100;
    const b = Number(impact.value);
    get("output[for=radius]").value = radius.value + "%";
    get("output[for=impact]").value = b.toFixed(2);
    get("[data-planet]").setAttribute("r", 75 * r);
    get("[data-track]").setAttribute("transform", "translate(0 " + (-75 * b) + ")");
    // Horizontal motion covers three stellar radii. A 1% dip spans 52 SVG units.
    const points = [];
    for (let i = 0; i <= 480; i++) {
      const t = i / 480;
      const loss = blocked(r, Math.hypot(3 * (t - 0.5), b));
      points.push((50 + 283 * t).toFixed(2) + " " + (32 + 5200 * loss).toFixed(3));
    }
    get("[data-curve]").setAttribute("d", "M" + points.join("L"));
    const depth = blocked(r, b);
    get("[data-closest]").setAttribute("cy", 32 + 5200 * depth);
    const mode = b >= 1 + r ? "轨迹从星盘外经过，没有凌星" :
      b > 1 - r ? "行星只遮到恒星边缘，直接套用面积比会低估行星半径" :
      "行星整个圆面都能进入星盘，最深处的降幅等于半径比的平方";
    const percent = Number((depth * 100).toFixed(4));
    get("[data-result]").textContent = "最大降幅 " + percent + "%。" + mode + "。";
  }

  panel.addEventListener("input", update);
  get("[data-reset]").addEventListener("click", () => {
    radius.value = radius.defaultValue;
    impact.value = impact.defaultValue;
    update();
  });
  update();
  panel.hidden = false;
})();

// Keep the full lecture list within reach when Quarto hides the margin TOC.
(() => {
  const nav = document.querySelector(".astro-jump");
  if (!nav) return;
  const list = document.createElement("select");
  list.className = "astro-pick";
  list.setAttribute("aria-label", "选择讲次");
  list.add(new Option("选择讲次", ""));
  for (const section of document.querySelectorAll("main > section[id^=l]")) {
    const title = section.querySelector("h2");
    if (title) list.add(new Option(title.textContent.trim(), section.id));
  }
  list.addEventListener("change", () => {
    if (!list.value) return;
    location.hash = list.value;
    list.selectedIndex = 0;
  });
  nav.prepend(list);
  function reveal() {
    const item = document.getElementById(location.hash.slice(1));
    if (item && item.matches(".astro-reference details")) item.open = true;
  }
  window.addEventListener("hashchange", reveal);
  reveal();
})();
