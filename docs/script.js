"use strict";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------------------
// Sfondo: stelle che brillano piano
// ---------------------------------------------------------------------------

const starsCanvas = $("stars");
const sctx = starsCanvas.getContext("2d");
let stars = [];

function sizeCanvas(canvas, ctx) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function makeStars() {
  const count = Math.round((innerWidth * innerHeight) / 2600);
  stars = Array.from({ length: count }, () => ({
    x: Math.random() * innerWidth,
    y: Math.random() * innerHeight,
    r: Math.random() * 1.2 + 0.2,
    phase: Math.random() * Math.PI * 2,
    speed: 0.6 + Math.random() * 1.6,
  }));
}

function drawStars(t) {
  sctx.clearRect(0, 0, innerWidth, innerHeight);
  for (const s of stars) {
    const a = reducedMotion ? 0.7 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase + (t / 1000) * s.speed));
    sctx.globalAlpha = a;
    sctx.fillStyle = "#fff";
    sctx.beginPath();
    sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    sctx.fill();
  }
  sctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// Finale: cuori al neon che salgono, brillano e ogni tanto tremolano
// ---------------------------------------------------------------------------

const heartsCanvas = $("hearts");
const hctx = heartsCanvas.getContext("2d");
const NEON = ["#ff2d95", "#ff4fd8", "#c04bff", "#ff3b5c", "#ff7ac8", "#8f5bff"];
let hearts = [];
let heartsOn = false;

// Cuore centrato in (0,0), largo circa 2 unità: si scala con ctx.scale.
function heartPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(0, 0.95);
  ctx.bezierCurveTo(-0.6, 0.5, -1, 0.15, -1, -0.3);
  ctx.bezierCurveTo(-1, -0.75, -0.55, -1, -0.27, -1);
  ctx.bezierCurveTo(-0.1, -1, 0, -0.85, 0, -0.68);
  ctx.bezierCurveTo(0, -0.85, 0.1, -1, 0.27, -1);
  ctx.bezierCurveTo(0.55, -1, 1, -0.75, 1, -0.3);
  ctx.bezierCurveTo(1, 0.15, 0.6, 0.5, 0, 0.95);
  ctx.closePath();
}

function newHeart(startAnywhere) {
  const depth = Math.random(); // 0 = lontano (piccolo, tenue), 1 = vicino
  const size = 8 + depth * depth * 34;
  return {
    x: Math.random() * innerWidth,
    y: startAnywhere ? Math.random() * innerHeight : innerHeight + size * 2,
    size,
    depth,
    color: NEON[Math.floor(Math.random() * NEON.length)],
    vy: 12 + depth * 38, // pixel al secondo
    sway: 10 + Math.random() * 30,
    swaySpeed: 0.4 + Math.random() * 0.8,
    phase: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.6,
    flickerUntil: 0,
    fill: Math.random() < 0.25, // alcuni pieni, la maggior parte solo contorno
  };
}

function startHearts() {
  if (heartsOn) return;
  heartsOn = true;
  const count = Math.round(Math.min(70, (innerWidth * innerHeight) / 14000));
  hearts = Array.from({ length: count }, () => newHeart(true));
  heartsCanvas.classList.add("on");
}

function stopHearts() {
  heartsOn = false;
  heartsCanvas.classList.remove("on");
}

let lastT = 0;
function drawHearts(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0);
  hctx.clearRect(0, 0, innerWidth, innerHeight);
  if (!heartsOn) return;
  hctx.globalCompositeOperation = "lighter"; // i bagliori si sommano come luce vera

  for (let i = 0; i < hearts.length; i++) {
    const h = hearts[i];
    if (!reducedMotion) {
      h.y -= h.vy * dt;
      h.phase += h.swaySpeed * dt;
    }
    if (h.y < -h.size * 2) hearts[i] = newHeart(false);

    // tremolio da insegna: ogni tanto un cuore si spegne per un attimo
    if (!reducedMotion && h.flickerUntil < t && Math.random() < 0.0015) h.flickerUntil = t + 80 + Math.random() * 220;
    const flicker = h.flickerUntil > t ? (Math.random() < 0.5 ? 0.15 : 0.6) : 1;
    const pulse = 0.85 + 0.15 * Math.sin(t / 400 + h.phase * 3);
    const alpha = (0.35 + h.depth * 0.65) * flicker * pulse;

    const x = h.x + Math.sin(h.phase) * h.sway;
    hctx.save();
    hctx.translate(x, h.y);
    hctx.rotate(Math.sin(h.phase) * h.spin);
    hctx.scale(h.size, h.size);
    heartPath(hctx);
    hctx.restore();

    hctx.globalAlpha = alpha;
    hctx.shadowColor = h.color;
    hctx.lineJoin = "round";
    // due passate: alone largo e colorato, poi il "tubo" chiaro al centro
    hctx.shadowBlur = 10 + h.depth * 26;
    hctx.strokeStyle = h.color;
    hctx.lineWidth = 2 + h.depth * 3;
    hctx.stroke();
    if (h.fill) {
      hctx.fillStyle = h.color + "55";
      hctx.fill();
    }
    hctx.shadowBlur = 4;
    hctx.strokeStyle = "#ffe3f3";
    hctx.lineWidth = 0.8 + h.depth * 1.2;
    hctx.stroke();
  }
  hctx.globalAlpha = 1;
  hctx.shadowBlur = 0;
  hctx.globalCompositeOperation = "source-over";
}

function frame(t) {
  drawStars(t);
  drawHearts(t);
  lastT = t;
  requestAnimationFrame(frame);
}

function resize() {
  sizeCanvas(starsCanvas, sctx);
  sizeCanvas(heartsCanvas, hctx);
  makeStars();
}
addEventListener("resize", resize);
resize();
requestAnimationFrame(frame);

// Lunghezza del contorno del cuore SVG, per l'effetto "si disegna da solo".
const heartSvgPath = $("heart-path");
heartSvgPath.style.setProperty("--len", Math.ceil(heartSvgPath.getTotalLength()));

// ---------------------------------------------------------------------------
// Sequenza: bottone -> introduzione -> titolo -> testo -> finale
// ---------------------------------------------------------------------------

const scenes = ["start", "intro", "title", "crawl", "finale"].map($);
let timers = [];
let run = 0; // per ignorare eventi di una sequenza già interrotta

function show(id) {
  for (const s of scenes) {
    const on = s.id === id;
    s.classList.toggle("visible", on);
    s.setAttribute("aria-hidden", String(!on));
  }
}

function later(ms, fn) {
  timers.push(setTimeout(fn, ms));
}

function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
}

function resetPlay() {
  for (const s of scenes) s.classList.remove("play");
  // forza il riavvio delle animazioni CSS
  void document.body.offsetWidth;
}

function start() {
  clearTimers();
  resetPlay();
  stopHearts();
  const me = ++run;

  if (reducedMotion) {
    show("crawl");
    $("crawl").classList.add("play");
    later(12000, () => me === run && finale());
    return;
  }

  show("intro");
  later(5200, () => {
    show("title");
    $("title").classList.add("play");
  });
  later(10500, () => {
    show("crawl");
    $("crawl").classList.add("play");
  });
}

function finale() {
  clearTimers();
  run++;
  show("finale");
  $("finale").classList.add("play");
  startHearts();
}

$("crawl-text").addEventListener("animationend", (e) => {
  if (e.animationName === "crawl") finale();
});

$("go").addEventListener("click", start);
$("skip").addEventListener("click", finale);
$("again").addEventListener("click", start);

// Barra spaziatrice / Invio sul computer
addEventListener("keydown", (e) => {
  if ((e.key === " " || e.key === "Enter") && $("start").classList.contains("visible")) {
    e.preventDefault();
    start();
  }
});
