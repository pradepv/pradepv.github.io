// The 3D phone. It is drawn twice, once as a photo and once as an X-ray,
// and a small shader decides which one you see at each point of the screen.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { W, H, FLOW, storeScreen, designPlate, liquidPlate, scriptPlate, delugePlate, boardPlate } from './plates';

export const pointer = { x: 0, y: 0, seen: false }; // -1 to 1. Eye control also writes here.

export function startXray(canvas: HTMLCanvasElement, sections: HTMLElement[]) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  // Quality steps, best first: how sharp to draw the phone, and how smooth its edges are.
  // The page moves up and down this list by itself, depending on how fast the computer is.
  const QUALITY = [[1.5, 4], [1.25, 4], [1.25, 2], [1, 2], [1.1, 0], [0.75, 0]];
  let level = 3, tooHigh = -1;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  const photo = new THREE.Scene(), film = new THREE.Scene();
  photo.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;

  const PW = 2.3, PH = (PW * H) / W, R = 0.33;
  const rounded = (w: number, h: number, r: number) => {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
    s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  };
  const plate = (() => {
    const g = new THREE.ShapeGeometry(rounded(PW, PH, R), 24), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / PW + 0.5, p.getY(i) / PH + 0.5);
    return g;
  })();
  const shell = new THREE.ExtrudeGeometry(rounded(PW + 0.1, PH + 0.1, R + 0.05), { depth: 0.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5, curveSegments: 24 });
  shell.translate(0, 0, -0.27);

  // ---------- the photo phone ----------
  const pRoot = new THREE.Group(); photo.add(pRoot);
  pRoot.add(new THREE.Mesh(shell, new THREE.MeshStandardMaterial({ color: '#2a323c', metalness: 0.9, roughness: 0.28 })));
  const screen = new THREE.Mesh(plate, new THREE.MeshBasicMaterial({ map: storeScreen(), toneMapped: false })); screen.position.z = 0.006; pRoot.add(screen);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.055, 32), new THREE.MeshBasicMaterial({ color: '#0a0d12' })); hole.position.set(0, PH / 2 - 0.18, 0.01); pRoot.add(hole);
  for (const [y, h] of [[0.9, 0.5], [0.2, 0.75]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.09), new THREE.MeshStandardMaterial({ color: '#3a444f', metalness: 0.9, roughness: 0.3 })); b.position.set(PW / 2 + 0.11, y, -0.15); pRoot.add(b); }

  // ---------- the X-ray phone ----------
  const fRoot = new THREE.Group(); film.add(fRoot);
  const add = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false } as const;
  // Bright at the edges and clear in the middle, the way a real X-ray looks.
  const rim = (colour: string, power: number, base: number) => new THREE.ShaderMaterial({
    ...add, uniforms: { c: { value: new THREE.Color(colour) }, o: { value: 1 }, p: { value: power }, b: { value: base } },
    vertexShader: 'varying vec3 n,v; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform vec3 c; uniform float o,p,b; varying vec3 n,v; void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(v))),p); gl_FragColor=vec4(c,(f*.75+b)*o); }',
  });
  const shellMat = rim('#8fd4ff', 1.6, 0.035);
  const back = new THREE.Mesh(shell, shellMat); fRoot.add(back);

  const names = ['design', 'liquid', 'script', 'deluge', 'board'] as const;
  const edgePts = rounded(PW, PH, R).getPoints(20).map((p) => new THREE.Vector3(p.x, p.y, 0));
  const layers = [designPlate, liquidPlate, scriptPlate, delugePlate, boardPlate].map((make, i) => {
    const g = new THREE.Group(); fRoot.add(g);
    const print = new THREE.MeshBasicMaterial({ ...add, map: make() });
    const glass = new THREE.MeshBasicMaterial({ ...add, color: '#2f86c4', opacity: 0.1 });
    const edge = new THREE.LineBasicMaterial({ ...add, color: '#9adcff' });
    g.add(new THREE.Mesh(plate, glass), new THREE.Mesh(plate, print), new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(edgePts), edge));
    return { g, print, glass, edge, name: names[i], light: 0.5 };
  });

  // Light pulses that run through the Deluge flow
  const toPlate = ([x, y]: [number, number]) => new THREE.Vector3((x / W - 0.5) * PW, (0.5 - y / H) * PH, 0.02);
  const dot = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d')!; const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.3, 'rgba(255,190,165,.9)'); g.addColorStop(1, 'rgba(255,120,80,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
  const pulseMat = new THREE.SpriteMaterial({ map: dot, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true });
  const pulses = FLOW.map((pts, i) => {
    const path = new THREE.CurvePath<THREE.Vector3>(); for (let k = 1; k < pts.length; k++) path.add(new THREE.LineCurve3(toPlate(pts[k - 1]), toPlate(pts[k])));
    const s = new THREE.Sprite(pulseMat); s.scale.setScalar(0.26); layers[3].g.add(s); return { s, path, from: [0, 0.22, 0.44, 0.44, 0.44][i], len: i < 2 ? 0.2 : 0.42 };
  });

  // The camera part. It lifts out of the phone and becomes an eye that watches the pointer.
  const eye = new THREE.Group(); fRoot.add(eye);
  const ringMats: THREE.ShaderMaterial[] = [];
  const part = (geo: THREE.BufferGeometry, colour: string, z: number, base = 0.12) => { const m = rim(colour, 1.2, base); ringMats.push(m); const o = new THREE.Mesh(geo, m); o.position.z = z; eye.add(o); return o; };
  const tube = (r: number, h: number) => new THREE.CylinderGeometry(r, r, h, 64, 1, true).rotateX(Math.PI / 2);
  part(tube(1, 0.5), '#8fd4ff', -0.1); part(tube(0.86, 0.75), '#bfe8ff', 0); part(new THREE.TorusGeometry(1, 0.045, 12, 80), '#d8f1ff', 0.15, 0.5); part(new THREE.TorusGeometry(0.86, 0.03, 12, 80), '#8fd4ff', 0.38, 0.5);
  part(new THREE.SphereGeometry(0.8, 48, 32), '#6fd0ff', -0.1, 0.02);
  const iris = new THREE.Group(); eye.add(iris);
  const flat = (geo: THREE.BufferGeometry, colour: string, o: number, z = 0) => { const m = new THREE.MeshBasicMaterial({ ...add, blending: THREE.NormalBlending, color: colour, opacity: o }); m.userData.o = o; const q = new THREE.Mesh(geo, m); q.position.z = 0.72 + z; q.renderOrder = 5 + z * 100; iris.add(q); return m; };
  const irisMats = [flat(new THREE.CircleGeometry(0.52, 64), '#7d2410', 1), flat(new THREE.CircleGeometry(0.2, 48), '#020810', 1, 0.03), flat(new THREE.RingGeometry(0.49, 0.525, 64), '#ffd3c4', 1, 0.02)];
  for (let i = 0; i < 48; i++) { // the fine lines of an iris
    const len = 0.2 + 0.09 * Math.abs(Math.sin(i * 2.4)), q = new THREE.PlaneGeometry(0.017, len); q.translate(0, 0.2 + len / 2, 0); q.rotateZ((i / 48) * Math.PI * 2);
    irisMats.push(flat(q, i % 3 ? '#ff7a56' : '#ffb199', 0.95, 0.01));
  }
  const glint = flat(new THREE.CircleGeometry(0.075, 24), '#ffffff', 0.95, 0.04); irisMats.push(glint);
  const glintMesh = iris.children[iris.children.length - 1];

  // ---------- mixing the two pictures ----------
  const target = () => new THREE.WebGLRenderTarget(4, 4, { samples: QUALITY[level][1], type: THREE.HalfFloatType });
  const rtPhoto = target(), rtFilm = target();
  const u = { a: { value: rtPhoto.texture }, b: { value: rtFilm.texture }, res: { value: new THREE.Vector2() }, top: { value: 1e4 }, bottom: { value: 1e5 }, lens: { value: new THREE.Vector3() }, bg: { value: new THREE.Color() }, soft: { value: 0 }, texel: { value: new THREE.Vector2() }, focus: { value: new THREE.Vector2(0.7, 0.5) } };
  const mixScene = new THREE.Scene(), mixCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  mixScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 q; void main(){ q=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform sampler2D a,b; uniform vec2 res,focus; uniform vec3 lens,bg; uniform vec2 texel; uniform float top,bottom,soft; varying vec2 q;
      float lum(vec4 c){ return dot(c.rgb,vec3(.3,.6,.1))+c.a; }
      vec4 pick(sampler2D m){                            // softens jagged edges on slower computers
        vec4 c=texture2D(m,q); if(soft<.5) return c;
        vec4 n=texture2D(m,q+vec2(0.,texel.y)), s=texture2D(m,q-vec2(0.,texel.y)), e=texture2D(m,q+vec2(texel.x,0.)), w=texture2D(m,q-vec2(texel.x,0.));
        float hi=max(max(lum(n),lum(s)),max(lum(e),lum(w))), lo=min(min(lum(n),lum(s)),min(lum(e),lum(w)));
        return mix(c,(c+n+s+e+w)*.2,smoothstep(.12,.6,hi-lo)*.75);
      }
      float rnd(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec2 s=vec2(q.x,1.-q.y)*res;                    // position on the page, in pixels
        float d=distance(s,lens.xy), inLens=1.-smoothstep(lens.z-1.5,lens.z,d);
        float inFilm=max(step(top,s.y)*step(s.y,bottom),inLens);
        vec4 A=top>0.||bottom<res.y?pick(a):vec4(0.), B=pick(b);
        vec3 real=mix(bg,A.rgb,A.a);
        vec2 e=(q-focus)*vec2(res.x/res.y,1.);
        vec3 dark=mix(vec3(.011,.052,.105),vec3(.0025,.009,.021),smoothstep(0.,.95,length(e)))+(rnd(floor(s*.75))-.5)*.0035;
        vec3 col=mix(real,dark+B.rgb,inFilm);
        float edge=min(abs(s.y-top),abs(s.y-bottom));   // the bright scan line where photo turns into film
        col+=vec3(.55,.85,1.)*(exp(-edge*.45)*.9+exp(-edge*.05)*.12);
        float ring=lens.z>4.?exp(-abs(d-lens.z)*.55):0.;
        col=mix(col,vec3(.62,.86,1.),clamp(ring,0.,1.)*(1.-step(top,s.y)));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  })));

  const words = sections.map((q) => q.querySelector<HTMLElement>('.words')!);
  let vw = 1, vh = 1, wide = true;
  function resize() {
    vw = canvas.clientWidth; vh = canvas.clientHeight; wide = vw > 860;
    renderer.setSize(vw, vh, false); const r = QUALITY[level][0]; u.soft.value = QUALITY[level][1] ? 0 : 1; u.texel.value.set(1 / (vw * r), 1 / (vh * r));
    rtPhoto.setSize(vw * r, vh * r); rtFilm.setSize(vw * r, vh * r);
    camera.aspect = vw / vh; camera.updateProjectionMatrix(); u.res.value.set(vw, vh);
  }
  function setLevel(n: number) {
    if (n < 0 || n >= QUALITY.length || n === level) return;
    level = n;
    for (const t of [rtPhoto, rtFilm]) { t.dispose(); t.samples = QUALITY[level][1]; }
    resize();
  }
  new ResizeObserver(resize).observe(canvas); resize();
  const readBg = () => u.bg.value.set(getComputedStyle(document.documentElement).getPropertyValue('--photo').trim() || '#e4ecf1');
  readBg(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', readBg);

  addEventListener('pointermove', (e) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = 1 - (e.clientY / innerHeight) * 2; pointer.seen = true; }, { passive: true });
  for (const n of ['pointerup', 'pointercancel'] as const) addEventListener(n, (e) => { if (e.pointerType === 'touch') pointer.seen = false; });

  // ---------- every frame ----------
  const ease = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const lerp = THREE.MathUtils.lerp;
  let at = 0, time = 0, last = 0, lensR = 0, lx = 0, ly = 0;
  const v = new THREE.Vector3();
  function step() { // which section is in the middle of the screen, as a smooth number: 0, 1.4, 2 ...
    const mid = vh / 2;
    for (let i = 0; i < sections.length; i++) {
      const r = sections[i].getBoundingClientRect();
      if (r.bottom > mid || i === sections.length - 1) { // hold in the middle of a section, move near its edges
        const f = (mid - r.top) / r.height; return i + THREE.MathUtils.clamp((f - 0.5) * 1.9, -0.5, 0.5);
      }
    }
    return 0;
  }
  let retry = 0, wait = 4000, slow = 0, fast = 0, count = 0, sum = 0, born = 0;
  function tune(took: number, now: number) {
    born ||= now;
    if (now - born < 1800 || took > 300) return; // loading always stutters, so ignore the start
    sum += took;
    if (++count < 30) return;
    const avg = sum / count; count = sum = 0;
    slow = avg > 27 ? slow + 1 : 0; fast = avg < 17.6 ? fast + 1 : 0;
    if (slow >= 2) { slow = 0; tooHigh = level; retry = now + wait; wait *= 2; setLevel(level + 1); }
    if (now > retry) tooHigh = -1; // a slow moment may have passed, so try again later
    if (fast >= 4 && level - 1 > tooHigh) { fast = 0; setLevel(level - 1); }
  }
  function frame(now: number) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    tune(now - last, now);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; time += dt;
    const k = still ? 1 : 1 - Math.exp(-dt * 7);
    at += (step() - at) * k;
    const end = sections.length - 1, eyeAt = end - 1;
    const open = ease((at - 0.35) / 0.65) * (1 - ease((at - eyeAt - 0.25) / 0.65));
    const lift = ease((at - eyeAt + 0.65) / 0.6) * (1 - ease((at - eyeAt - 0.25) / 0.6));
    const cur = Math.min(5, Math.max(1, at)); // active layer, counted from 1

    const mx = still ? 0 : pointer.x, my = still ? 0 : pointer.y;
    const ry = lerp(-0.42, -0.62, open) + mx * 0.12, rx = lerp(0.1, 0.16, open) - my * 0.07;
    for (const r of [pRoot, fRoot]) r.rotation.set(rx, ry, lerp(0.03, 0, open));
    const gap = lerp(0, wide ? 1.35 : 1.05, open);
    const focusZ = (cur - 1) * -gap;
    fRoot.position.set(0, still ? 0 : Math.sin(time * 0.8) * 0.05, 0); pRoot.position.copy(fRoot.position);
    v.set(0, 0, focusZ).applyEuler(fRoot.rotation); // keep the active layer in the middle
    layers.forEach((l, i) => {
      const off = i + 1 - cur, on = Math.max(0, 1 - Math.abs(off) * 1.25);
      l.g.position.z = lerp(-0.035 * i, -gap * i + (off < 0 ? -off * gap * 0.8 : 0), open);
      const dim = off < 0 ? 0.045 * Math.max(0, 1 + Math.min(0, off + 1) * 1.1) : 0.15;
      const goal = lerp(i === 0 ? 0.85 : 0.2, lerp(dim, 1, ease(on)), open) * (1 - lift * 0.93);
      l.g.visible = goal > 0.012; l.light = goal; l.print.opacity = goal; l.edge.opacity = goal * 0.8; l.glass.opacity = (off < -1 ? 0.03 * Math.max(0, 1 + (off + 1) * 1.1) : 0.03) + goal * 0.1 * (1 - lift);
    });
    back.position.z = lerp(0, -gap * 5, open); shellMat.uniforms.o.value = lerp(1, 0.35, open);

    // pulses
    const t = (time * 0.3) % 1.15;
    for (const p of pulses) { const f = (t - p.from) / p.len; p.s.visible = f > 0 && f < 1 && layers[3].light > 0.5 && !still; if (p.s.visible) p.s.position.copy(p.path.getPoint(f)); }

    // eye
    const hx = 0, hy = PH / 2 - 0.42;
    eye.position.set(lerp(hx, 0, lift), lerp(hy, wide ? 0.05 : 0, lift), lerp(back.position.z - 0.05, focusZ + 0.9, lift));
    eye.scale.setScalar(lerp(0.17, wide ? 1.28 : 1.1, lift));
    eye.rotation.set(-rx * lift - my * 0.38 * lift, -ry * lift + mx * 0.5 * lift, 0);
    const eo = lerp(0.5, 1, lift);
    for (const m of ringMats) m.uniforms.o.value = eo; for (const m of irisMats) m.opacity = m.userData.o * lerp(0.25, 1, lift);
    iris.rotation.z = still ? 0 : time * 0.1; glintMesh.position.set(Math.cos(0.9 - iris.rotation.z) * 0.21, Math.sin(0.9 - iris.rotation.z) * 0.21, 0.76);
    const blink = !still && time % 5 < 0.18 ? 0.08 : 1; iris.scale.set(1, lerp(iris.scale.y, blink, 0.5), 1);

    // camera: phone on the right on wide screens, on top on phones
    const dist = wide ? lerp(12.4, 13, open) : 19;
    const sx = wide ? -Math.min(2.25, camera.aspect * 1.2) + open * 0.35 : 0, sy = wide ? 0 : -1.42;
    camera.position.set(v.x + sx, v.y + sy, v.z + dist); camera.lookAt(v.x + sx, v.y + sy, v.z);
    u.focus.value.set(wide ? 0.7 : 0.5, wide ? 0.5 : 0.7);

    // where the photo ends and the film starts: exactly where the sections meet on the page
    u.top.value = sections[1].getBoundingClientRect().top; u.bottom.value = sections[end].getBoundingClientRect().top;
    if (u.top.value < -80 && u.bottom.value > vh + 80) { u.top.value = -1e3; u.bottom.value = 1e5; }

    // text fades as it leaves, so it never sits on top of the phone
    for (const w of words) { const t = w.getBoundingClientRect().top; w.style.opacity = String(THREE.MathUtils.clamp(1 + t / (vh * 0.22), 0, 1)); w.style.visibility = t < -vh * 0.22 ? 'hidden' : ''; }

    // the round X-ray lens follows the pointer while it is near the phone
    v.set(0, 0, 0).project(camera); const cx = (v.x * 0.5 + 0.5) * vw, cy = (0.5 - v.y * 0.5) * vh;
    const size = vh / (2 * Math.tan((camera.fov * Math.PI) / 360) * dist); // pixels per unit
    let gx = (pointer.x * 0.5 + 0.5) * vw, gy = (0.5 - pointer.y * 0.5) * vh;
    const near = pointer.seen && Math.abs(gx - cx) < PW * size * 0.95 && Math.abs(gy - cy) < PH * size * 0.62;
    if (!near) { gx = cx + (still ? 0 : Math.sin(time * 0.7) * PW * size * 0.22); gy = cy + (still ? 0 : Math.sin(time * 0.45) * PH * size * 0.27); }
    const show = at < 0.5 || at > end - 0.5;
    lx += (gx - lx) * (still ? 1 : 1 - Math.exp(-dt * 10)); ly += (gy - ly) * (still ? 1 : 1 - Math.exp(-dt * 10));
    lensR += ((show ? size * (near ? 0.92 : 0.8) : 0) - lensR) * (still ? 1 : 1 - Math.exp(-dt * 6));
    u.lens.value.set(lx, ly, lensR);

    const seePhoto = u.top.value > 0 || u.bottom.value < vh;
    renderer.setClearColor('#000', 0);
    if (seePhoto) { renderer.setRenderTarget(rtPhoto); renderer.render(photo, camera); }
    // only draw the part of the X-ray that is showing: inside the lens, or below the scan line
    const ratio = QUALITY[level][0], inLens = u.top.value > vh || u.bottom.value < 0;
    rtFilm.scissorTest = inLens;
    if (inLens) rtFilm.scissor.set(Math.max(0, lx - lensR) * ratio, Math.max(0, vh - ly - lensR) * ratio, lensR * 2 * ratio, lensR * 2 * ratio);
    renderer.setRenderTarget(rtFilm); renderer.render(film, camera);
    renderer.setRenderTarget(null); renderer.render(mixScene, mixCam);
  }
  requestAnimationFrame(frame);
  return { quality: () => QUALITY[level].join('x') };
}
