const glyphs = [".", ":", "+", "*", "x", "o", "s", "O", "%", "#", "@"];
const drifting = ["+", ".", "*", "x", ":"];
const mono = '"Plex Mono", monospace';
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function hash(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function flowerSprite(photo, width, density, dpr) {
  const aspect = photo.naturalHeight / photo.naturalWidth;
  const height = width * aspect;
  const rows = Math.round(density * aspect * 0.62);
  const sample = document.createElement("canvas");
  sample.width = density;
  sample.height = rows;
  const sampler = sample.getContext("2d", { willReadFrequently: true });
  sampler.drawImage(photo, 0, 0, density, rows);
  const pixels = sampler.getImageData(0, 0, density, rows).data;

  const sprite = document.createElement("canvas");
  sprite.width = Math.round(width * dpr);
  sprite.height = Math.round(height * dpr);
  const ctx = sprite.getContext("2d");
  const stepX = width / density;
  const stepY = height / rows;
  ctx.scale(dpr, dpr);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${stepY * 1.01}px ${mono}`;

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < density; x += 1) {
      const offset = (y * density + x) * 4;
      const r = pixels[offset];
      const g = pixels[offset + 1];
      const b = pixels[offset + 2];
      if (r + g + b < 62) continue;

      const light = (r * 0.26 + g * 0.52 + b * 0.22) / 255;
      const noise = hash(x, y);
      const ink = clamp((light - 0.06) * 1.28, 0.05, 1);
      const alpha = clamp(0.34 + light + noise * 0.18, 0.28, 1);
      const gold = g > b * 1.1 && r > b * 1.45;
      const red = Math.round(clamp(136 + ink * 137 + r * 0.14, 0, 255));
      const green = Math.round(clamp((gold ? 85 : 28) + ink * 198 + g * 0.17, 0, 255));
      const blue = Math.round(clamp((gold ? 65 : 102) + ink * 139 + b * 0.11, 0, 255));
      const glyph = glyphs[clamp(Math.floor(ink * 10 + noise * 4 - 1), 0, glyphs.length - 1)];
      ctx.fillStyle = `rgba(${red},${green},${blue},${alpha})`;
      ctx.fillText(glyph, (x + 0.5) * stepX, (y + 0.5) * stepY);
    }
  }
  return { sprite, width, height };
}

function drawPreview(photo, preview) {
  const ctx = preview.getContext("2d");
  const piece = flowerSprite(photo, 302, 66, 1.5);
  ctx.translate(preview.width / 2, preview.height / 2 + 8);
  ctx.rotate(-0.1);
  ctx.drawImage(piece.sprite, -piece.width / 2, -piece.height / 2, piece.width, piece.height);
}

export async function initBloom(onPauseChange) {
  const canvas = document.querySelector("#flower");
  const figure = canvas.closest("figure");
  const motion = figure.querySelector(".motion");
  const hit = figure.querySelector(".flower-hit");
  const hint = figure.querySelector(".sakura-hint");
  const photo = figure.querySelector(".flower-fallback");
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (!ctx) return;

  await Promise.all([photo.decode(), document.fonts.load('12px "Plex Mono"')]);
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
    ctx.rotate(-0.17 + pointer.x * 0.115 + sway * 0.018);
    ctx.transform(1 - Math.abs(pointer.x) * 0.12, pointer.y * 0.035, pointer.x * 0.08, 1, 0, 0);
    ctx.scale(bloomPulse, bloomPulse);
    ctx.drawImage(flower.sprite, -flower.width / 2, -flower.height / 2, flower.width, flower.height);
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
    burstLight *= Math.exp(-dt * 5);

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
    if (paused || event.pointerType === "touch") return;
    const rect = canvas.getBoundingClientRect();
    pointer.targetX = clamp((event.clientX - rect.left) / width * 2 - 1, -1, 1);
    pointer.targetY = clamp((event.clientY - rect.top) / height * 2 - 1, -1, 1);
  });
  figure.addEventListener("pointerleave", () => {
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
