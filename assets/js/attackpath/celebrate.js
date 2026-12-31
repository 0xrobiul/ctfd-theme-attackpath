import { enabled, motion, token } from "./options";

// Solve moment: a colour band sweeps the screen carrying the points, while
// shards are thrown from the middle.
export function celebrate(headline, detail) {
  if (!enabled("celebration") || motion() === "off") return;

  const layer = document.createElement("div");
  layer.className = "celebrate";
  layer.setAttribute("aria-hidden", "true");
  const band = document.createElement("div");
  band.className = "celebrate-band";
  const big = document.createElement("strong");
  big.className = "letters";
  [...headline].forEach((char, i) => {
    const span = document.createElement("span");
    span.textContent = char === " " ? "\u00a0" : char;
    span.style.animationDelay = `${0.2 + i * 0.035}s`;
    big.append(span);
  });
  const small = document.createElement("span");
  small.className = "celebrate-detail";
  small.textContent = detail;
  band.append(big, small);
  layer.append(band);
  document.body.append(layer);
  setTimeout(() => layer.remove(), 2300);

  if (motion() === "full") shards(layer);
}

function shards(layer) {
  const canvas = document.createElement("canvas");
  layer.prepend(canvas);
  const width = (canvas.width = window.innerWidth);
  const height = (canvas.height = window.innerHeight);
  const ctx = canvas.getContext("2d");
  const colors = [token("fill"), token("ink"), token("accent")];
  const pieces = Array.from({ length: 110 }, (_, i) => {
    const angle = Math.random() * 6.28;
    const speed = 5 + Math.random() * 17;
    return {
      x: width / 2,
      y: height / 2,
      vx: Math.cos(angle) * speed * 1.5,
      vy: Math.sin(angle) * speed - 5,
      w: 4 + Math.random() * 20,
      h: 3 + Math.random() * 6,
      spin: (Math.random() - 0.5) * 0.4,
      turn: angle,
      color: colors[i % 3],
    };
  });
  let last = performance.now();
  (function frame(now) {
    if (!layer.isConnected) return;
    const step = Math.min((now - last) / 16.7, 3) || 1;
    last = now;
    ctx.clearRect(0, 0, width, height);
    pieces.forEach(p => {
      p.vy += 0.35 * step;
      p.vx *= 0.985 ** step;
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.turn += p.spin * step;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.turn);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    requestAnimationFrame(frame);
  })(last);
}

export function shake(el) {
  if (!el) return;
  el.classList.remove("shake");
  void el.offsetWidth; // restart the animation
  el.classList.add("shake");
}
