function initBloom() {
  const canvas = document.querySelector("#flower");
  const figure = canvas.closest("figure");
  const ctx = canvas.getContext("2d");
  const toggle = figure.querySelector(".motion");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const fallback = figure.querySelector(".binary-fallback");
  const rows = Array.from({length:61}, () => Array(112).fill(" "));
  for (const [x,y,r,g,b,bit] of window.sakuraPoints) rows[y][x] = String(bit);
  fallback.textContent = rows.map(row => row.join("")).join("\n");
  if (!ctx) return;
  let paused = reduce.matches;
  let visible = true;
  let frame = 0;
  let previous = 0;
  let elapsed = 0;
  let response = 0;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let atlas;
  let tile;
  let hovering = false;
  const channel = value => Math.min(255, Math.round(value / 16) * 16);
  const glyphs = window.sakuraPoints.map(([col, row, r, g, b, bit]) => ({
    col, row, bit,
    color: `rgb(${channel(r*2.6)},${channel(g*2.3)},${channel(b*2.5)})`,
    phase: col * .16 + row * .24,
    radius: Math.hypot(col - 56, (row - 33) * 1.7)
  }));
  const colors = [...new Set(glyphs.map(glyph => glyph.color))];
  const palette = new Map(colors.map((color, index) => [color, index]));
  for (const glyph of glyphs) glyph.index = palette.get(glyph.color);
  let size = 0;
  let x = 0, y = 0, targetX = 0, targetY = 0;

  function draw() {
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    const sway = paused ? 0 : Math.sin(elapsed * 1.3);
    const lift = paused ? 0 : Math.sin(elapsed * 1.7);
    const scale = 1 + lift * .012 + response * .045;
    ctx.translate(width / 2 + x * 12, height / 2 - 10 + y * 8 + lift * 3);
    ctx.rotate(x * .075 + sway * .022);
    ctx.transform(1 - Math.abs(x) * .045, y * .022, x * .04, 1, 0, 0);
    ctx.scale(scale, scale);
    const cell = size / 112;
    const amplitude = paused ? 0 : cell * (.85 + response * .65);
    for (const glyph of glyphs) {
      const localX = (glyph.col + .5) * cell - size / 2;
      const localY = (glyph.row + .5) * size * .9 / 61 - size * .45;
      const proximity = hovering ? Math.max(0, 1 - Math.hypot(localX - x * width / 2, localY - y * height / 2) / (size * .25)) : 0;
      const wave = Math.sin(glyph.phase - elapsed * 2.8);
      const ripple = Math.cos(glyph.radius * .23 - elapsed * 3.2);
      const dx = amplitude * wave * (1 + proximity);
      const dy = amplitude * ripple * (.7 + proximity);
      const bit = !paused && wave > .65 ? 1 - glyph.bit : glyph.bit;
      const slot = glyph.index * 2 + bit;
      const extent = tile / dpr;
      ctx.drawImage(atlas, (slot % 128) * tile, Math.floor(slot / 128) * tile, tile, tile,
        localX + dx - extent / 2, localY + dy - extent / 2, extent, extent);
    }
  }
  function tick(now) {
    frame = 0;
    if (paused || !visible || document.hidden) { previous = 0; return; }
    const dt = previous ? Math.min((now-previous)/1000,.05) : .016;
    previous = now;
    elapsed += dt;
    response *= Math.exp(-dt * 3);
    const ease = 1-Math.exp(-dt*5);
    x += (targetX-x)*ease;
    y += (targetY-y)*ease;
    draw();
    schedule();
  }
  function schedule() {
    if (!paused && visible && !document.hidden && !frame) frame=requestAnimationFrame(tick);
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width=rect.width; height=rect.height; dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
    size=Math.min(width*.96,(height-35)/.9);
    // Cache both digits in every petal colour so animation only moves bitmap glyphs.
    tile = Math.ceil(size / 112 * 2 * dpr) + 2;
    atlas = document.createElement("canvas");
    atlas.width = tile * 128;
    atlas.height = tile * Math.ceil(colors.length * 2 / 128);
    const ink = atlas.getContext("2d");
    ink.font = `bold ${size / 112 * 1.55 * dpr}px monospace`;
    ink.textAlign = "center";
    ink.textBaseline = "middle";
    colors.forEach((color, index) => {
      ink.fillStyle = color;
      for (let bit = 0; bit < 2; bit++) {
        const slot = index * 2 + bit;
        ink.fillText(String(bit), (slot % 128 + .5) * tile, (Math.floor(slot / 128) + .5) * tile);
      }
    });
    draw();
  }
  function followPointer(event) {
    if(paused)return;
    hovering = true;
    const rect=figure.getBoundingClientRect();
    targetX=Math.max(-1,Math.min(1,(event.clientX-rect.left)/width*2-1));
    targetY=Math.max(-1,Math.min(1,(event.clientY-rect.top)/height*2-1));
    schedule();
  }
  figure.addEventListener("pointermove", followPointer);
  canvas.addEventListener("pointerdown", event => {
    if (paused) return;
    followPointer(event);
    response = 1;
  });
  figure.addEventListener("pointerleave",()=>{hovering=false;targetX=0;targetY=0;schedule()});
  function setPaused(value){
    paused=value;
    toggle.dataset.paused=String(paused);
    window.updateMotionLabel?.();
    cancelAnimationFrame(frame);frame=0;previous=0;
    if(paused){response=x=y=targetX=targetY=0;draw()}else schedule();
  }
  toggle.addEventListener("click",()=>setPaused(!paused));
  reduce.addEventListener("change",event=>setPaused(event.matches));
  new ResizeObserver(resize).observe(figure);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(figure);
  document.addEventListener("visibilitychange",schedule);
  resize();
  setPaused(paused);
  figure.classList.add("ready");
}
