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
  let width = 0;
  let height = 0;
  let dpr = 1;
  let sprite;
  let size = 0;
  let x = 0, y = 0, targetX = 0, targetY = 0;

  function draw() {
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    ctx.translate(width/2 + x*5,height/2 - 10 + y*4);
    ctx.rotate(x*.025);
    ctx.transform(1-Math.abs(x)*.025,y*.008,x*.018,1,0,0);
    ctx.drawImage(sprite,-size/2,-size*.9/2,size,size*.9);
  }
  function tick(now) {
    frame = 0;
    const dt = previous ? Math.min((now-previous)/1000,.05) : .016;
    previous = now;
    const ease = 1-Math.exp(-dt*5);
    x += (targetX-x)*ease;
    y += (targetY-y)*ease;
    draw();
    if (Math.abs(x-targetX)+Math.abs(y-targetY)>.001) schedule();
    else previous=0;
  }
  function schedule() {
    if (!paused && visible && !document.hidden && !frame) frame=requestAnimationFrame(tick);
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width=rect.width; height=rect.height; dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
    size=Math.min(width*.96,(height-35)/.9);
    sprite=document.createElement("canvas");
    sprite.width=Math.round(size*dpr); sprite.height=Math.round(size*.9*dpr);
    const ink=sprite.getContext("2d");
    ink.scale(dpr,dpr);
    ink.font=`bold ${size/112*1.55}px monospace`;
    ink.textAlign="center"; ink.textBaseline="middle";
    for(const [col,row,r,g,b,bit] of window.sakuraPoints){
      ink.fillStyle=`rgb(${Math.min(255,r*2.6)},${Math.min(255,g*2.3)},${Math.min(255,b*2.5)})`;
      ink.fillText(String(bit),(col+.5)*size/112,(row+.5)*size*.9/61);
    }
    draw();
  }
  figure.addEventListener("pointermove",event=>{
    if(paused)return;
    const rect=figure.getBoundingClientRect();
    targetX=Math.max(-1,Math.min(1,(event.clientX-rect.left)/width*2-1));
    targetY=Math.max(-1,Math.min(1,(event.clientY-rect.top)/height*2-1));
    schedule();
  });
  figure.addEventListener("pointerleave",()=>{targetX=0;targetY=0;schedule()});
  function setPaused(value){
    paused=value;
    toggle.dataset.paused=String(paused);
    window.updateMotionLabel?.();
    cancelAnimationFrame(frame);frame=0;previous=0;
    if(paused){x=y=targetX=targetY=0;draw()}else schedule();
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
