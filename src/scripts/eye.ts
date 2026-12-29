// Eye control. The webcam picture is read inside the browser and is never uploaded or saved.
// Same idea as my Python project: one point on the iris moves the pointer, a slow blink clicks.
import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import { pointer } from './xray';

const VERSION = '1.5.0';
const TOOLS = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`;
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

let reader: Promise<FaceLandmarker> | null = null;
export function loadReader() {
  reader ??= (async () => {
    const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
    const files = await FilesetResolver.forVisionTasks(TOOLS);
    const make = (delegate: 'GPU' | 'CPU') => FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true });
    return make('GPU').catch(() => make('CPU'));
  })();
  reader.catch(() => { reader = null; });
  return reader;
}

export function setupEye(ui: { panel: HTMLElement; status: HTMLElement; video: HTMLVideoElement; cursor: HTMLElement; startButtons: HTMLButtonElement[]; stop: HTMLButtonElement; again: HTMLButtonElement }) {
  let stream: MediaStream | null = null, running = false, session = 0;
  let centre: { x: number; y: number } | null = null, samples: { x: number; y: number }[] = [];
  let x = innerWidth / 2, y = innerHeight / 2, shut = 0, clicked = false, lastSeen = 0;
  const say = (s: string) => { if (ui.status.textContent !== s) ui.status.textContent = s; };

  function stop(message = '') {
    running = false; session++;
    stream?.getTracks().forEach((t) => t.stop()); stream = null; ui.video.srcObject = null;
    document.body.classList.remove('eye-on'); aim(null);
    ui.startButtons.forEach((b) => { b.disabled = false; });
    ui.panel.hidden = !message; if (message) say(message);
    ui.video.hidden = ui.again.hidden = !!message; pointer.seen = false;
  }
  let target: HTMLElement | null = null;
  function aim(el: HTMLElement | null) { if (el === target) return; target?.classList.remove('aimed'); target = el; target?.classList.add('aimed'); }
  function calibrate() { centre = null; samples = []; x = innerWidth / 2; y = innerHeight / 2; shut = 0; }

  async function start() {
    const mine = ++session;
    ui.panel.hidden = false; ui.video.hidden = ui.again.hidden = true; ui.startButtons.forEach((b) => { b.disabled = true; });
    if (!navigator.mediaDevices?.getUserMedia) return stop('This browser can\'t open a camera here. Try Chrome or Edge.');
    say('Allow the camera to start. The video stays on this device.');
    let s: MediaStream;
    try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false }); }
    catch (e) { if (mine === session) stop((e as Error).name === 'NotFoundError' ? 'No camera found. Everything still works with your mouse or finger.' : 'The camera is blocked. To try again, allow it from the address bar.'); return; }
    if (mine !== session) { s.getTracks().forEach((t) => t.stop()); return; }
    stream = s; ui.video.srcObject = s; ui.video.hidden = false; await ui.video.play();
    say('Loading the eye tracker. The first time takes a few seconds.');
    let face: FaceLandmarker;
    try { face = await loadReader(); } catch { if (mine === session) stop('The eye tracker didn\'t load. Check your connection and try again.'); return; }
    if (mine !== session) return;
    running = true; calibrate(); ui.again.hidden = false; lastSeen = performance.now(); document.body.classList.add('eye-on');

    let lastFrame = -1, before = performance.now();
    const loop = () => {
      if (!running || mine !== session) return;
      const now = performance.now(), dt = Math.min(0.1, (now - before) / 1000); before = now;
      if (ui.video.currentTime !== lastFrame && ui.video.readyState >= 2) { lastFrame = ui.video.currentTime; read(face, now, dt); }
      requestAnimationFrame(loop);
    };
    loop();
  }

  function read(face: FaceLandmarker, now: number, dt: number) {
    const r = face.detectForVideo(ui.video, now), p = r.faceLandmarks[0];
    if (!p) { shut = 0; if (now - lastSeen > 900) say('I can\'t see your face. Sit facing the camera with light on you.'); return; }
    lastSeen = now;
    const shapes = r.faceBlendshapes[0]?.categories ?? [];
    const score = (n: string) => shapes.find((c) => c.categoryName === n)?.score ?? 0;
    const closed = Math.min(score('eyeBlinkLeft'), score('eyeBlinkRight')) > 0.5;

    // Middle of both irises, measured in face widths so distance from the camera matters less
    const size = Math.hypot(p[454].x - p[234].x, (p[454].y - p[234].y) * 0.75) || 0.2;
    const ix = (p[468].x + p[473].x) / 2 / size, iy = ((p[468].y + p[473].y) / 2) * 0.75 / size;
    // How far the eyes themselves are turned, added on top of the head movement
    const lookX = (score('eyeLookOutLeft') + score('eyeLookInRight') - score('eyeLookInLeft') - score('eyeLookOutRight')) / 2;
    const lookY = (score('eyeLookDownLeft') + score('eyeLookDownRight') - score('eyeLookUpLeft') - score('eyeLookUpRight')) / 2;
    const gx = -ix + lookX * 0.16, gy = iy + lookY * 0.1;

    if (!centre) {
      if (!closed) samples.push({ x: gx, y: gy });
      say('Look at the orange ring and hold still.');
      if (samples.length > 35) { const s = samples.slice(12); centre = { x: s.reduce((a, b) => a + b.x, 0) / s.length, y: s.reduce((a, b) => a + b.y, 0) / s.length }; }
      place(); return;
    }

    if (closed) { // the pointer freezes while your eyes are shut, so a click lands where you were looking
      shut += dt;
      if (shut > 0.28 && !clicked) { clicked = true; press(); }
      return place();
    }
    shut = 0; clicked = false;
    const tx = innerWidth * (0.5 + (gx - centre.x) * 2.3), ty = innerHeight * (0.5 + (gy - centre.y) * 3.4);
    const far = Math.hypot(tx - x, ty - y), k = 1 - Math.exp(-dt * (2.5 + Math.min(10, far / 40))); // steady when still, quick when moving
    x = Math.min(innerWidth - 8, Math.max(8, x + (tx - x) * k)); y = Math.min(innerHeight - 8, Math.max(8, y + (ty - y) * k));
    const edge = innerHeight * 0.13;
    if (y < edge) scrollBy(0, -(1 - y / edge) * 900 * dt); else if (y > innerHeight - edge) scrollBy(0, (1 - (innerHeight - y) / edge) * 900 * dt);
    say('Look up or down to scroll. Close both eyes for a moment to click.');
    find(); place();
  }

  function find() { // the closest button or link within reach gets selected, so aiming is easier
    let best: HTMLElement | null = null, near = 95;
    for (const el of document.querySelectorAll<HTMLElement>('main a, main button, header a, .eye-panel button')) {
      const r = el.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
      if (getComputedStyle(el).visibility === 'hidden') continue;
      const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
      if (d < near) { near = d; best = el; }
    }
    aim(best);
  }
  function place() {
    ui.cursor.style.transform = `translate(${x}px, ${y}px)`; ui.cursor.classList.toggle('shut', shut > 0.05);
    pointer.x = (x / innerWidth) * 2 - 1; pointer.y = 1 - (y / innerHeight) * 2; pointer.seen = true;
  }
  function press() { ui.cursor.classList.add('hit'); setTimeout(() => ui.cursor.classList.remove('hit'), 350); target?.click(); }

  ui.startButtons.forEach((b) => b.addEventListener('click', start));
  ui.stop.addEventListener('click', () => stop()); ui.again.addEventListener('click', calibrate);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ui.panel.hidden) stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && (running || stream)) stop('Eye control stopped because you left the page.'); });
}
