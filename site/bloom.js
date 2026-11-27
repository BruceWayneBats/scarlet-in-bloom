
const drifting = ["0", "1"];
const mono = '"Plex Mono", monospace';
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function hash(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function flowerSprite(photo, width, density, dpr) {
  const height = width * 512 / 620;
  const sprite = document.createElement("canvas");
  sprite.width = Math.round(width * dpr);
  sprite.height = Math.round(height * dpr);
  const ctx = sprite.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const size = height / 44;
  ctx.font = `${size}px ${mono}`;
  const points = window.sakuraPoints.map(([x,y,r,g,b,bit]) => ({
    x: (x + .5) * width / 84 - width / 2,
    y: (y + .5) * height / 44 - height / 2,
    color: `rgb(${Math.min(255,r+50)},${Math.min(255,g+25)},${Math.min(255,b+35)})`,
    bit: String(bit)
  }));
  for (const point of points) {
    ctx.fillStyle = point.color;
    ctx.fillText(point.bit, point.x + width / 2, point.y + height / 2);
  }
  return {sprite, width, height, points, size};
}

function drawPreview(photo, preview) {
  const ctx = preview.getContext("2d");
  const piece = flowerSprite(photo, 302, 66, 1.5);
  ctx.translate(preview.width / 2, preview.height / 2 + 8);
  ctx.rotate(-0.1);
  ctx.drawImage(piece.sprite, -piece.width / 2, -piece.height / 2, piece.width, piece.height);
}

async function initBloom(onPauseChange) {
  const canvas = document.querySelector("#flower");
  const figure = canvas.closest("figure");
  const motion = figure.querySelector(".motion");
  const hit = figure.querySelector(".flower-hit");
  const hint = figure.querySelector(".sakura-hint");
  const photo = figure.querySelector(".flower-fallback");
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (!ctx) return;


  drawPreview(photo, document.querySelector("#flower-preview"));

  let paused = reduce.matches;
  let visible = false;
  let frameId = 0;
  let width = 0;
  let height = 0;
  let ratio = 1;
  let flower;
  let previousTime = 0;
  let elapsed = 0;
  let burstLight = 0;
  let petals = [];
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

  function render() {
    if (!flower) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const sway = Math.sin(elapsed * 1.2);
    const centerX = width / 2 + pointer.x * 13;
    const centerY = height / 2 + pointer.y * 9 + sway * 3;
    const bloomPulse = 1 + sway * 0.012 + burstLight * 0.06;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(-0.17 + pointer.x * 0.24 + sway * 0.018);
    ctx.transform(1 - Math.abs(pointer.x) * 0.12, pointer.y * 0.035, pointer.x * 0.08, 1, 0, 0);
    ctx.scale(bloomPulse, bloomPulse);
    ctx.font = `${flower.size}px ${mono}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const point of flower.points) {
      const dx = point.x - pointer.x * width * .5;
      const dy = point.y - pointer.y * height * .5;
      const distance = Math.hypot(dx, dy) || 1;
      const force = pointer.active ? Math.max(0, 1 - distance / 110) * 48 : 0;
      const explosion = burstLight * 180;
      const angle = Math.atan2(point.y, point.x);
      ctx.fillStyle = point.color;
      ctx.fillText(point.bit,
        point.x + dx / distance * force + Math.cos(angle) * explosion,
        point.y + dy / distance * force + Math.sin(angle) * explosion);
    }
    ctx.restore();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `10px ${mono}`;
    for (let i = 0; i < 31; i += 1) {
      const theta = hash(i, 3) * Math.PI * 2 + elapsed * (i % 2 ? 0.047 : -0.041);
      const radius = 0.39 + hash(i, 1) * 0.17;
      const x = width / 2 + Math.cos(theta) * Math.min(width, height * 1.11) * radius;
      const y = height / 2 + Math.sin(theta) * height * radius * 0.82;
      const alpha = 0.23 + (1 + Math.sin(i * 2 + elapsed * 0.9)) * 0.18;
      ctx.fillStyle = `rgba(255,167,214,${alpha})`;
      ctx.fillText(drifting[i % drifting.length], x, y);
    }

    for (const petal of petals) {
      ctx.font = `${petal.size}px ${mono}`;
      ctx.fillStyle = `rgba(255,${petal.green},217,${clamp(petal.life * 1.5, 0, 1)})`;
      ctx.fillText(petal.glyph, petal.x, petal.y);
    }
  }

  function tick(now) {
    frameId = 0;
    const dt = previousTime ? Math.min((now - previousTime) / 1000, 0.05) : 0;
    previousTime = now;
    elapsed += dt;
    const easing = 1 - Math.exp(-dt * 6);
    pointer.x += (pointer.targetX - pointer.x) * easing;
    pointer.y += (pointer.targetY - pointer.y) * easing;
    burstLight *= Math.exp(-dt * 2);

    for (const petal of petals) {
      petal.x += petal.vx * dt;
      petal.y += petal.vy * dt;
      petal.vx *= Math.exp(-dt * 1.3);
      petal.vy += dt * 38;
      petal.life -= dt;
    }
    petals = petals.filter((petal) => petal.life > 0);
    render();
    sync();
  }

  function sync() {
    if (!paused && visible && !document.hidden) {
      if (!frameId) frameId = requestAnimationFrame(tick);
      return;
    }
    cancelAnimationFrame(frameId);
    frameId = 0;
    previousTime = 0;
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    width = box.width;
    height = box.height;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const bloomWidth = Math.min(width * 0.83, height * 0.98, 645);
    flower = flowerSprite(photo, bloomWidth, clamp(Math.round(bloomWidth / 5.45), 52, 115), ratio);
    render();
  }

  function setPaused(value) {
    paused = value;
    hit.disabled = paused;
    if (paused) {
      petals = [];
      burstLight = 0;
      Object.assign(pointer, { x: 0, y: 0, targetX: 0, targetY: 0 });
      render();
    }
    onPauseChange(paused);
    sync();
  }

  function scatter(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.detail ? event.clientX - rect.left : width / 2;
    const y = event.detail ? event.clientY - rect.top : height / 2;
    burstLight = 1;
    petals = petals.slice(-72);
    for (let i = 0; i < 64; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 25 + Math.random() * 200;
      petals.push({
        x: x + Math.cos(angle) * 12,
        y: y + Math.sin(angle) * 12,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 12,
        size: 9 + Math.random() * 10,
        green: 126 + Math.round(Math.random() * 85),
        life: 0.5 + Math.random() * 1.35,
        glyph: drifting[i % drifting.length],
      });
    }
  }

  figure.addEventListener("pointermove", (event) => {
    if (paused) return;
    pointer.active = true;
    const rect = canvas.getBoundingClientRect();
    pointer.targetX = clamp((event.clientX - rect.left) / width * 2 - 1, -1, 1);
    pointer.targetY = clamp((event.clientY - rect.top) / height * 2 - 1, -1, 1);
  });
  figure.addEventListener("pointerleave", () => {
    pointer.active = false;
    pointer.targetX = 0;
    pointer.targetY = 0;
  });
  hit.addEventListener("click", scatter);
  motion.addEventListener("click", () => setPaused(!paused));
  reduce.addEventListener("change", (event) => setPaused(event.matches));
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(figure);
  new ResizeObserver(resize).observe(figure);

  resize();
  setPaused(paused);
  figure.classList.add("flower-ready");
  motion.hidden = false;
  hit.hidden = false;
  hint.hidden = false;
}
