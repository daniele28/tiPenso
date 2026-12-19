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

// Il testo sparisce nella sfumatura in alto molto prima che l'animazione CSS finisca:
// appena l'ultima riga è quasi svanita, parte subito il finale. La soglia (17% dell'altezza)
// è stata misurata a 375x812: lì l'ultima riga è appena percepibile e sparisce del tutto
// durante la dissolvenza di 1,2 s tra le scene (circa 25-26 s dopo l'inizio dello scorrimento).
const crawlScene = $("crawl");
const crawlText = $("crawl-text");
function checkCrawlEnd() {
  if (reducedMotion || !crawlScene.classList.contains("play") || !crawlScene.classList.contains("visible")) return;
  if (crawlText.getBoundingClientRect().bottom < innerHeight * 0.17) finale();
}

function frame(t) {
  drawStars(t);
  drawHearts(t);
  checkCrawlEnd();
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
// Battito del cuore: generato al momento con la Web Audio API (nessun file).
// Ogni battito è un "lub-dub": due colpi bassi con la frequenza che scende.
// Le casse del telefono non riproducono bene i 50-60 Hz, quindi al colpo si
// aggiunge un'armonica più alta e una leggera saturazione: l'orecchio
// "ricostruisce" il basso anche dall'altoparlante piccolo.
// Se la Web Audio API non c'è, tutte queste funzioni non fanno nulla.
// ---------------------------------------------------------------------------

const AC = window.AudioContext || window.webkitAudioContext;
const BEAT = 60 / 70; // secondi per battito, uguale a --beat in style.css
let actx = null;
let bus = null; // ingresso comune di tutti i battiti
let noise = null;
const beatLoops = new Set();

function audioSetup() {
  if (!AC) return false;
  if (actx) return true;
  try {
    // iOS 17+: suona anche con l'interruttore del silenzioso attivo
    if (navigator.audioSession) navigator.audioSession.type = "playback";
  } catch (e) { /* non supportato: pazienza */ }
  try {
    actx = new AC();
  } catch (e) {
    actx = null;
    return false;
  }
  // battiti -> saturazione morbida -> passa-basso -> compressore -> uscita
  bus = actx.createGain();
  bus.gain.value = 0.8; // lub e dub sommati restano dentro la curva di saturazione
  const shaper = actx.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    curve[i] = Math.tanh(2.2 * x) / Math.tanh(2.2);
  }
  shaper.curve = curve;
  const soft = actx.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.value = 900;
  const comp = actx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 4;
  comp.attack.value = 0.003;
  comp.release.value = 0.25;
  const out = actx.createGain();
  out.gain.value = 0.9;
  bus.connect(shaper).connect(soft).connect(comp).connect(out).connect(actx.destination);

  // mezzo secondo di rumore bianco, riusato per il "tonfo" di ogni colpo
  noise = actx.createBuffer(1, Math.round(actx.sampleRate * 0.5), actx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return true;
}

// Da chiamare dentro il gesto (click): crea o riprende l'audio e, per iOS,
// suona subito un buffer silenzioso che "sblocca" l'uscita.
function audioUnlock() {
  if (!audioSetup()) return;
  try {
    const silent = actx.createBufferSource();
    silent.buffer = actx.createBuffer(1, 1, 22050);
    silent.connect(actx.destination);
    silent.start(0);
    if (actx.state !== "running") actx.resume().catch(() => {});
  } catch (e) { /* senza audio il sito va avanti lo stesso */ }
}

// Un singolo colpo: tonfo basso che scende di frequenza, attacco rapido, coda breve.
function thump(dest, t, strength, pitch) {
  const end = t + 0.3;

  const body = actx.createOscillator();
  body.type = "sine";
  body.frequency.setValueAtTime(68 * pitch, t);
  body.frequency.exponentialRampToValueAtTime(42 * pitch, t + 0.14);
  const bodyGain = actx.createGain();
  bodyGain.gain.setValueAtTime(0.0001, t);
  bodyGain.gain.exponentialRampToValueAtTime(strength, t + 0.012);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  body.connect(bodyGain).connect(dest);

  // armonica per le casse piccole
  const over = actx.createOscillator();
  over.type = "sine";
  over.frequency.setValueAtTime(150 * pitch, t);
  over.frequency.exponentialRampToValueAtTime(100 * pitch, t + 0.1);
  const overGain = actx.createGain();
  overGain.gain.setValueAtTime(0.0001, t);
  overGain.gain.exponentialRampToValueAtTime(strength * 0.4, t + 0.008);
  overGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
  over.connect(overGain).connect(dest);

  // tonfo morbido: rumore filtrato molto basso
  const n = actx.createBufferSource();
  n.buffer = noise;
  const lp = actx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 260 * pitch;
  lp.Q.value = 0.8;
  const nGain = actx.createGain();
  nGain.gain.setValueAtTime(0.0001, t);
  nGain.gain.exponentialRampToValueAtTime(strength * 0.5, t + 0.005);
  nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  n.connect(lp).connect(nGain).connect(dest);

  body.start(t);
  over.start(t);
  n.start(t, Math.random() * 0.3);
  body.stop(end);
  over.stop(end);
  n.stop(end);
}

// Avvia un battito continuo. Opzioni: period (s), volume, delay (s), fadeIn (s), phase
// (frazione del periodo a cui cade il primo colpo, per allinearlo all'animazione CSS).
function startBeat({ period = BEAT, volume = 1, delay = 0, fadeIn = 0, phase = 0.1 } = {}) {
  if (!actx || !bus) return null;
  const gain = actx.createGain();
  gain.connect(bus);
  const t0 = actx.currentTime + delay;
  if (fadeIn > 0) {
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + fadeIn);
  } else {
    gain.gain.setValueAtTime(volume, t0);
  }
  const loop = { gain, period, next: t0 + phase * period, timer: 0, kill: 0 };
  // piccolo "programmatore": ogni 50 ms prenota i colpi dei prossimi 250 ms
  const tick = () => {
    const now = actx.currentTime;
    if (loop.next < now) loop.next = now + 0.05; // dopo una pausa (scheda nascosta) non recupera i colpi persi
    while (loop.next < now + 0.25) {
      thump(gain, loop.next, 1, 1); // "lub"
      thump(gain, loop.next + 0.3 * period, 0.68, 1.12); // "dub", più debole e un filo più acuto
      loop.next += period;
    }
  };
  tick();
  loop.timer = setInterval(tick, 50);
  beatLoops.add(loop);
  return loop;
}

// Sfuma un battito e poi lo ferma del tutto.
function fadeBeat(loop, seconds) {
  if (!loop || !beatLoops.has(loop) || loop.kill) return;
  const now = actx.currentTime;
  loop.gain.gain.cancelScheduledValues(now);
  loop.gain.gain.setValueAtTime(Math.max(loop.gain.gain.value, 0.0001), now);
  loop.gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  loop.kill = setTimeout(() => endBeat(loop), seconds * 1000 + 100);
}

function endBeat(loop) {
  clearInterval(loop.timer);
  clearTimeout(loop.kill);
  beatLoops.delete(loop);
  // i colpi già prenotati suonano dentro un guadagno ormai a zero, poi si scollega
  setTimeout(() => loop.gain.disconnect(), 400);
}

// Ferma subito tutti i battiti (con una sfumatura brevissima, senza "clic").
function stopAllBeats(seconds = 0.15) {
  if (!actx) return;
  const now = actx.currentTime;
  for (const loop of [...beatLoops]) {
    clearInterval(loop.timer);
    loop.gain.gain.cancelScheduledValues(now);
    loop.gain.gain.setValueAtTime(Math.max(loop.gain.gain.value, 0.0001), now);
    loop.gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    endBeat(loop);
  }
}

// Scheda nascosta: mette in pausa l'audio; tornando, riprende (se c'è un battito).
document.addEventListener("visibilitychange", () => {
  if (!actx) return;
  if (document.hidden) actx.suspend().catch(() => {});
  else if (beatLoops.size) actx.resume().catch(() => {});
});

let introBeat = null;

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

// Riallinea l'animazione "beat" del cuore del bottone all'istante del clic,
// così il primo colpo del suono cade insieme al primo battito visivo.
function restartButtonBeat() {
  for (const el of [$("go"), document.querySelector(".go-heart")]) {
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
  }
}

function start() {
  audioUnlock(); // deve stare dentro il gesto dell'utente (iOS Safari)
  clearTimers();
  resetPlay();
  stopHearts();
  stopAllBeats();
  restartButtonBeat();
  const me = ++run;

  // battito pieno subito, sotto introduzione e titolo; primo colpo al 12% del
  // periodo, come il picco della keyframe "beat" (15%)
  introBeat = startBeat({ volume: 1, phase: 0.12 });

  if (reducedMotion) {
    show("crawl");
    $("crawl").classList.add("play");
    later(4000, () => fadeBeat(introBeat, 3));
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
    fadeBeat(introBeat, 3.5); // sfuma mentre il testo comincia a scorrere
  });
}

function finale() {
  if ($("finale").classList.contains("visible")) return; // già lì: niente doppioni
  clearTimers();
  run++;
  show("finale");
  $("finale").classList.add("play");
  startHearts();
  // battito più lento e leggero sotto ai cuori, entra piano mentre il cuore si disegna
  stopAllBeats(0.6);
  startBeat({ period: 60 / 56, volume: 0.32, delay: 0.8, fadeIn: 2.5, phase: 0 });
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
