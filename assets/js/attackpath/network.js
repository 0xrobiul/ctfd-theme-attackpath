import { animated, enabled, option, token } from "./options";

// The attack path: a drifting node graph on which a random route from the left
// edge to the right edge is compromised hop by hop.
const FRAME = 33;
const HOP = 420;
const HOLD = 2200;
const FADE = 900;
const SPACING = { low: 150, normal: 112, high: 84 };

function buildNodes(width, height) {
  const base = SPACING[option("canvas_density", "normal")] || SPACING.normal;
  const gap = width < 640 ? base * 0.75 : base;
  const nodes = [];
  for (let y = gap / 2; y < height; y += gap) {
    for (let x = gap / 2; x < width; x += gap) {
      nodes.push({
        x: x + (Math.random() - 0.5) * gap * 0.75,
        y: y + (Math.random() - 0.5) * gap * 0.75,
        phase: Math.random() * 6.28,
        links: [],
      });
    }
  }
  nodes.forEach((a, i) => {
    nodes
      .map((b, j) => ({ j, d: Math.hypot(b.x - a.x, b.y - a.y) }))
      .filter(({ j, d }) => j !== i && d < 1.7 * gap)
      .sort((p, q) => p.d - q.d)
      .slice(0, 3)
      .forEach(({ j }) => {
        if (!a.links.includes(j)) a.links.push(j);
        if (!nodes[j].links.includes(i)) nodes[j].links.push(i);
      });
  });
  return nodes;
}

function findPath(nodes, width) {
  const pick = test => {
    const found = nodes.flatMap((n, i) => (test(n) ? [i] : []));
    return found[Math.floor(Math.random() * found.length)];
  };
  const start = pick(n => n.x < 0.12 * width);
  const end = pick(n => n.x > 0.85 * width);
  if (start === undefined || end === undefined) return [];

  const from = new Map([[start, -1]]);
  for (const i of from.keys()) {
    for (const j of nodes[i].links) if (!from.has(j)) from.set(j, i);
  }
  if (!from.has(end)) return [];
  const path = [end];
  while (path[0] !== start) path.unshift(from.get(path[0]));
  return path;
}

function attach(host) {
  const canvas = document.createElement("canvas");
  canvas.className = "network";
  canvas.setAttribute("aria-hidden", "true");
  host.prepend(canvas);

  const ctx = canvas.getContext("2d");
  const pointer = { x: -999, y: -999 };
  let nodes = [];
  let path = [];
  let width = 0;
  let height = 0;
  let clock = 0;
  let pathStart = 0;
  let last = 0;
  let frame = 0;
  let visible = true;
  let colors = {};

  const readColors = () => {
    colors = { line: token("rule"), node: token("rule-strong"), hot: token("fill") };
  };

  function draw() {
    const still = !animated();
    const at = nodes.map(n => ({
      x: n.x + 5 * Math.sin(clock / 1900 + n.phase),
      y: n.y + 5 * Math.cos(clock / 2300 + n.phase),
    }));
    const heat = at.map(p =>
      Math.max(0, 1 - Math.hypot(p.x - pointer.x, p.y - pointer.y) / 190),
    );
    const line = (a, b, t = 1) => {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
      ctx.stroke();
    };
    const dot = (p, r) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, 6.2832);
      ctx.fill();
    };

    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 1;
    const warm = [];
    ctx.strokeStyle = colors.line;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    nodes.forEach((n, i) =>
      n.links.forEach(j => {
        if (j < i) return;
        const h = heat[i] * heat[j];
        if (h > 0.03) {
          warm.push([i, j, h]);
          return;
        }
        ctx.moveTo(at[i].x, at[i].y);
        ctx.lineTo(at[j].x, at[j].y);
      }),
    );
    ctx.stroke();
    ctx.strokeStyle = colors.hot;
    warm.forEach(([i, j, h]) => {
      ctx.globalAlpha = Math.min(1, 0.35 + h);
      line(at[i], at[j]);
    });
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = colors.node;
    at.forEach((p, i) => dot(p, 1.8 + 2.5 * heat[i]));

    const hops = path.length - 1;
    const elapsed = still ? HOP * hops : clock - pathStart;
    const after = elapsed - HOP * hops;
    const alpha = after > HOLD ? Math.max(0, 1 - (after - HOLD) / FADE) : 1;
    ctx.strokeStyle = ctx.fillStyle = colors.hot;
    ctx.lineWidth = 2;
    path.forEach((n, i) => {
      const t = elapsed - HOP * i;
      if (t < 0) return;
      ctx.globalAlpha = alpha;
      dot(at[n], i === hops ? 6 : 4);
      if (i < hops) line(at[n], at[path[i + 1]], Math.min(1, t / HOP));
      const ring = t / 900;
      if (ring < 1 && !still) {
        ctx.globalAlpha = alpha * (1 - ring);
        ctx.beginPath();
        ctx.arc(at[n].x, at[n].y, 4 + ring * (i === hops ? 46 : 22), 0, 6.2832);
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
    if (after > HOLD + FADE) {
      path = findPath(nodes, width);
      pathStart = clock;
    }
  }

  function tick(now) {
    frame = 0;
    if (now - last < FRAME) {
      schedule();
      return;
    }
    clock += Math.min(now - last, 100);
    last = now;
    draw();
    schedule();
  }
  function schedule() {
    if (!frame && visible && animated() && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  }

  new ResizeObserver(() => {
    if (canvas.clientWidth === width && canvas.clientHeight === height) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    nodes = buildNodes(width, height);
    path = findPath(nodes, width);
    pathStart = clock;
    draw();
  }).observe(canvas);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(canvas);

  window.addEventListener(
    "pointermove",
    e => {
      if (e.pointerType !== "mouse" || !visible) return;
      const box = canvas.getBoundingClientRect();
      pointer.x = e.clientX - box.left;
      pointer.y = e.clientY - box.top;
    },
    { passive: true },
  );
  document.addEventListener("visibilitychange", schedule);
  window.addEventListener("attackpath:appearance", () => {
    readColors();
    draw();
    schedule();
  });

  readColors();
  schedule();
}

export default () => {
  if (!enabled("canvas")) return;
  document.querySelectorAll(".jumbotron, [data-network]").forEach(attach);
};
