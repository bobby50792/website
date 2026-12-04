// Interactive de Casteljau construction for a cubic Bézier curve (Geometry, ch. 1).
// Drag the control points (or focus one and use the arrow keys) and move t.
(() => {
  const root = document.getElementById("casteljau-demo");
  if (!root) return;

  const NS = "http://www.w3.org/2000/svg";
  const W = 600, H = 300, PAD = 14;
  const svg = root.querySelector("svg");
  const slider = root.querySelector('input[type="range"]');
  const readout = root.querySelector("output");
  const play = root.querySelector(".demo-play");
  const full = svg.querySelector(".demo-curve");
  const trace = svg.querySelector(".demo-trace");
  const layer = svg.querySelector(".demo-levels");
  const points = [[70, 250], [150, 40], [440, 40], [530, 240]];

  const make = (tag, attrs, parent) => {
    const node = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (parent) parent.append(node);
    return node;
  };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // Every level of the de Casteljau triangle at parameter t; the last holds the curve point.
  const levels = (t) => {
    const out = [points];
    while (out.at(-1).length > 1) {
      const prev = out.at(-1);
      out.push(prev.slice(1).map((q, i) => [
        prev[i][0] + t * (q[0] - prev[i][0]),
        prev[i][1] + t * (q[1] - prev[i][1]),
      ]));
    }
    return out;
  };

  // The curve from parameter 0 to `end`, as an SVG path.
  const curveTo = (end) => {
    const steps = Math.max(1, Math.round(120 * end));
    let d = "";
    for (let k = 0; k <= steps; k++) {
      const [x, y] = levels((end * k) / steps).at(-1)[0];
      d += `${k ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  };

  const handles = points.map((_, i) => {
    const g = make("g", {
      class: "demo-handle",
      tabindex: 0,
      role: "button",
      "aria-label": `Control point b${i}: drag, or use the arrow keys`,
    }, svg);
    make("circle", { r: 10 }, g);
    const label = make("text", { x: 13, y: -13 }, g);
    label.textContent = "b";
    make("tspan", { "baseline-shift": "sub", "font-size": 11 }, label).textContent = i;
    return g;
  });

  const draw = () => {
    const t = Number(slider.value);
    readout.value = t.toFixed(2);
    full.setAttribute("d", curveTo(1));
    trace.setAttribute("d", curveTo(t));
    layer.replaceChildren();
    const all = levels(t);
    all.forEach((level, r) => {
      if (level.length > 1) {
        make("polyline", {
          class: `demo-level demo-level-${r}`,
          points: level.map((p) => p.join(",")).join(" "),
        }, layer);
      }
      if (r === 0) return;
      const last = r === all.length - 1;
      level.forEach(([x, y]) => make("circle", {
        class: last ? "demo-point" : `demo-dot demo-level-${r}`,
        cx: x, cy: y, r: last ? 7 : 4.5,
      }, layer));
    });
    handles.forEach((g, i) => g.setAttribute("transform", `translate(${points[i][0]} ${points[i][1]})`));
  };

  const toSvg = (event) => {
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return [clamp(p.x, PAD, W - PAD), clamp(p.y, PAD, H - PAD)];
  };

  handles.forEach((g, i) => {
    g.addEventListener("pointerdown", (event) => {
      g.setPointerCapture(event.pointerId);
      g.classList.add("is-dragging");
      event.preventDefault();
    });
    g.addEventListener("pointermove", (event) => {
      if (!g.hasPointerCapture(event.pointerId)) return;
      points[i] = toSvg(event);
      draw();
    });
    const release = () => g.classList.remove("is-dragging");
    g.addEventListener("pointerup", release);
    g.addEventListener("pointercancel", release);
    g.addEventListener("keydown", (event) => {
      const step = event.shiftKey ? 20 : 5;
      const move = {
        ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
      }[event.key];
      if (!move) return;
      event.preventDefault();
      points[i] = [clamp(points[i][0] + move[0], PAD, W - PAD), clamp(points[i][1] + move[1], PAD, H - PAD)];
      draw();
    });
  });

  // Play sweeps t from 0 to 1 in three seconds, then starts over.
  let frame = null;
  let last = 0;
  const tick = (now) => {
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    const t = Number(slider.value) + dt / 3;
    slider.value = t > 1 ? 0 : t;
    draw();
    frame = requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = null;
    last = 0;
    play.textContent = "Play";
    play.setAttribute("aria-pressed", "false");
  };
  play.addEventListener("click", () => {
    if (frame) return stop();
    play.textContent = "Pause";
    play.setAttribute("aria-pressed", "true");
    if (Number(slider.value) >= 1) slider.value = 0;
    frame = requestAnimationFrame(tick);
  });
  slider.addEventListener("input", () => {
    stop();
    draw();
  });

  draw();
})();
