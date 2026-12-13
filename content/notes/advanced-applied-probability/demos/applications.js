// Interactive examples for Applications, chapter 5.
(() => {
  const blue = "var(--studio-accent)";
  const amber = "var(--studio-thm-ink)";
  const ink = "var(--studio-ink)";
  const baseline = 220;

  function plot(id, draw) {
    const root = document.getElementById(id);
    if (!root) return;
    const svg = root.querySelector("svg");
    const slider = root.querySelector("input");
    const output = root.querySelector("output");
    const description = svg.getAttribute("aria-label");
    svg.style.touchAction = "auto";

    function add(tag, attrs) {
      const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
      svg.append(node);
      return node;
    }
    function label(x, y, text, fill = ink) {
      add("text", { x, y, fill, "text-anchor": "middle", "font-size": 17,
        "font-family": "var(--studio-sans)" }).textContent = text;
    }
    function line(x1, y1, x2, y2, dashed = false) {
      add("line", { x1, y1, x2, y2, stroke: ink, opacity: dashed ? 0.45 : 0.25,
        "stroke-dasharray": dashed ? "5 4" : "none" });
    }
    function path(points, color, shade = false) {
      const d = "M" + points.map(([x, y]) => x.toFixed(2) + "," + y.toFixed(2)).join("L");
      if (shade) {
        add("path", { d: d + "V" + baseline + "H" + points[0][0] + "Z",
          fill: color, opacity: 0.35 });
      } else {
        add("path", { d, fill: "none", stroke: color, "stroke-width": 2.5,
          "stroke-linejoin": "round" });
      }
    }
    function update() {
      svg.replaceChildren();
      const value = Number(slider.value);
      const result = draw(value, { label, line, path });
      output.value = result.value;
      svg.setAttribute("aria-label", description + ". " + result.summary);
      slider.setAttribute("aria-valuetext", result.value + ". " + result.summary);
    }
    slider.addEventListener("input", update);
    update();
  }

  // Fix the sample path so moving the slider changes only the step sizes.
  let seed = 42;
  const signs = Array.from({ length: 120 }, () => {
    seed = (16807 * seed) % 2147483647;
    return seed < 1073741824 ? -1 : 1;
  });
  plot("aap-steps", (r, { label, line, path }) => {
    const x = n => 42 + 4.4 * n;
    const y = theta => 175 - 45 * theta;
    for (const tick of [-1, 0, 1, 2, 3]) {
      line(x(0), y(tick), x(120), y(tick), tick === 0);
      label(22, y(tick) + 6, tick);
    }
    for (const n of [0, 30, 60, 90, 120]) label(x(n), 244, n);
    label(22, 23, "θₙ");
    label(590, 244, "n");
    label(140, 25, "Decreasing step", blue);
    label(438, 25, "Constant step 0.2", amber);
    function trajectory(step, color) {
      let theta = 3;
      const points = [[x(0), y(theta)]];
      signs.forEach((sign, n) => {
        theta += step(n) * (sign - theta);
        points.push([x(n + 1), y(theta)]);
      });
      path(points, color);
      return theta.toFixed(3);
    }
    const fixed = trajectory(() => 0.2, amber);
    const decreasing = trajectory(n => (n + 2) ** (-r), blue);
    return { value: r.toFixed(2),
      summary: `After 120 steps, decreasing step: ${decreasing}, constant step: ${fixed}.` };
  });

  plot("aap-power", (n, { label, line, path }) => {
    const z = 1.95996398454;
    const delta = 0.5 * Math.sqrt(n / 2);
    const x = t => 210 + 45 * t;
    const bell = (t, mean) => Math.exp(-0.5 * (t - mean) ** 2);
    function curve(mean, left, right) {
      return Array.from({ length: 241 }, (_, i) => {
        const t = left + (right - left) * i / 240;
        return [x(t), baseline - 160 * bell(t, mean)];
      });
    }
    // Integrate the alternative density between the cutoffs by the midpoint rule.
    const width = 2 * z / 500;
    let beta = 0;
    for (let i = 0; i < 500; i++) beta += bell(-z + (i + 0.5) * width, delta);
    beta *= width / Math.sqrt(2 * Math.PI);
    const percent = p => (100 * p).toFixed(1) + "%";
    label(98, 28, "H₀   α = 5%", blue);
    label(290, 28, "H₁   β = " + percent(beta), amber);
    label(490, 28, "Power = " + percent(1 - beta));
    line(x(-4), baseline, x(8), baseline);
    for (const t of [-z, z]) {
      line(x(t), 44, x(t), baseline, true);
      label(x(t), 244, t.toFixed(2));
    }
    for (const t of [0, 4, 6, 8]) label(x(t), 244, t);
    label(590, 244, "T");
    path(curve(0, -4, -z), blue, true);
    path(curve(0, z, 8), blue, true);
    path(curve(delta, -z, z), amber, true);
    path(curve(0, -4, 8), blue);
    path(curve(delta, -4, 8), amber);
    return { value: String(n),
      summary: `Type I error 5%, Type II error ${percent(beta)}, power ${percent(1 - beta)}.` };
  });
})();
