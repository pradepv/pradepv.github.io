// The 3D street on the homepage.
// Read it top to bottom: colours, helpers, the shops, the auto, then the loop that runs every frame.
import * as THREE from 'three';

type Stop = { id: string; x: number };

export function startStreet(canvas: HTMLCanvasElement, onStop: (id: string) => void) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);

  // ---------- colours ----------
  const C = {
    pink: '#e5326e', marigold: '#ffb516', teal: '#0f9f98', blue: '#2b50d8', leaf: '#2f9e57',
    white: '#fff8ec', ink: '#1a2145', wood: '#9a5b34', road: '#6d7488', path: '#e8b98a', glass: '#27345f',
  };

  // ---------- helpers ----------
  const lit: { mat: THREE.MeshLambertMaterial; night: number }[] = []; // things that glow at night
  const mat = (color: string) => new THREE.MeshLambertMaterial({ color });
  function add(geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, parent: THREE.Object3D = scene) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  const cyl = (r1: number, r2: number, h: number, n = 20) => new THREE.CylinderGeometry(r1, r2, h, n);

  function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    draw(cv.getContext('2d')!);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
  function glow(map: THREE.Texture, night: number) {
    const m = new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0 });
    lit.push({ mat: m, night });
    return m;
  }
  // A painted signboard, like the hand-lettered ones on a real street.
  function sign(text: string, small: string, bg: string, fg: string, w: number, h: number) {
    const W = 1024, H = Math.round((1024 * h) / w);
    return glow(paint(W, H, (c) => {
      c.fillStyle = bg; c.fillRect(0, 0, W, H);
      c.strokeStyle = fg; c.lineWidth = 10; c.strokeRect(20, 20, W - 40, H - 40);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      let size = H * 0.56;
      do { c.font = `800 ${size}px "Baloo Thambi 2 Variable", sans-serif`; size -= 4; } while (c.measureText(text).width > W * 0.86);
      const y = small ? H * 0.45 : H * 0.54;
      c.fillStyle = 'rgba(0,0,0,.28)'; c.fillText(text, W / 2 + 7, y + 7);
      c.fillStyle = fg; c.fillText(text, W / 2, y);
      if (small) { c.font = `600 ${H * 0.17}px "Anek Tamil Variable", sans-serif`; c.fillText(small, W / 2, H * 0.8); }
    }), 0.75);
  }
  const stripes = (a: string, b: string, n: number) => paint(512, 32, (c) => {
    for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? a : b; c.fillRect((i * 512) / n, 0, 512 / n + 1, 32); }
  });
  const shutterTex = paint(16, 256, (c) => {
    for (let y = 0; y < 256; y += 16) { c.fillStyle = '#c3cad8'; c.fillRect(0, y, 16, 16); c.fillStyle = '#929cb2'; c.fillRect(0, y + 12, 16, 4); }
  });

  // ---------- light ----------
  const sky = new THREE.HemisphereLight('#ffffff', '#e8b98a', 1.9);
  const sun = new THREE.DirectionalLight('#fff0d0', 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 16, bottom: -10, near: 1, far: 60 });
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.09;
  scene.add(sky, sun, sun.target);

  // ---------- ground ----------
  add(box(140, 0.2, 6), mat(C.path), 15, -0.1, 0.2);
  add(box(140, 0.2, 60), mat('#8fcf8b'), 15, -0.13, -32);
  add(box(140, 0.2, 6), mat(C.road), 15, -0.16, 6.2);
  add(box(140, 0.2, 20), mat(C.path), 15, -0.12, 19);
  for (let x = -40; x < 70; x += 3) add(box(1.3, 0.02, 0.13), mat(C.white), x, -0.045, 6.2);

  // The hill behind Tiruvannamalai. It moves slowly with the camera, so it feels far away.
  const hills = new THREE.Group();
  function hill(x: number, z: number, r: number, h: number, color: string) {
    const g = new THREE.ConeGeometry(r, h, 48, 14);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / h + 0.5, a = Math.atan2(p.getZ(i), p.getX(i));
      const bulge = 1 + 0.5 * Math.sin(Math.PI * y) + (0.13 * Math.sin(a * 5 + y * 6) + 0.07 * Math.sin(a * 11)) * (1 - y);
      p.setX(i, p.getX(i) * bulge); p.setZ(i, p.getZ(i) * bulge);
    }
    g.computeVertexNormals();
    const m = add(g, mat(color), x, h / 2 - 1, z, hills);
    m.castShadow = false;
  }
  hill(7, -58, 19, 19, '#6fa08c');
  hill(-17, -64, 17, 10, '#8bb7a4');
  hill(33, -66, 20, 9, '#8bb7a4');
  scene.add(hills);

  // ---------- shops ----------
  const clickable: THREE.Object3D[] = [];
  const shutters: { mesh: THREE.Mesh; id: string; open: number; h: number }[] = [];

  function shop(o: { id: string; x: number; w: number; h: number; wall: string; trim: string; sign: string; small: string; signBg: string; signFg: string; awn: [string, string] }) {
    const g = new THREE.Group();
    g.position.x = o.x; g.userData.id = o.id;
    scene.add(g); clickable.push(g);
    const d = 3.2, front = d / 2, openW = o.w - 1.1, openH = 2.15;
    // four wall pieces around a real opening, so you can see inside when the shutter rolls up
    const wall = mat(o.wall);
    add(box(o.w, o.h, 0.2), wall, 0, o.h / 2, -front, g);
    for (const s of [-1, 1]) add(box(0.55, o.h, d), wall, s * (o.w / 2 - 0.275), o.h / 2, 0, g);
    add(box(o.w, o.h - openH - 0.3, d), wall, 0, (o.h + openH + 0.3) / 2, 0, g);
    add(box(o.w, 0.3, d + 0.7), mat(C.white), 0, 0.15, 0.35, g);
    add(box(o.w + 0.35, 0.3, d + 0.35), mat(o.trim), 0, o.h + 0.1, 0, g);
    const inside = new THREE.MeshLambertMaterial({ color: '#ffe2a8', emissive: '#ffb54a', emissiveIntensity: 0.12 });
    lit.push({ mat: inside, night: 0.8 });
    add(box(openW, openH, 0.05), inside, 0, 0.3 + openH / 2, -front + 0.2, g);
    add(box(openW, 0.75, 0.5), mat(o.trim), 0, 0.67, front - 0.55, g);
    const cols = [C.pink, C.marigold, C.teal, C.blue, C.leaf];
    for (const row of [1.35, 1.95]) {
      add(box(openW, 0.07, 0.5), mat(C.wood), 0, row - 0.17, -front + 0.55, g);
      for (let i = 0, n = Math.floor(openW / 0.42); i < n; i++)
        add(box(0.26, 0.3, 0.26), mat(cols[(i * 2 + Math.round(row)) % 5]), -openW / 2 + 0.3 + i * 0.42, row + 0.02, -front + 0.55, g);
    }
    // shutter: its top edge stays put, so shrinking it looks like rolling up
    const sg = box(openW, openH, 0.06); sg.translate(0, -openH / 2, 0);
    const sm = add(sg, new THREE.MeshLambertMaterial({ map: shutterTex }), 0, 0.3 + openH, front - 0.12, g);
    shutters.push({ mesh: sm, id: o.id, open: 0, h: openH });
    // awning and signboard
    const aw = add(box(o.w + 0.1, 0.08, 1.25), new THREE.MeshLambertMaterial({ map: stripes(o.awn[0], o.awn[1], Math.round(o.w * 2.6)) }), 0, openH + 0.52, front + 0.52, g);
    aw.rotation.x = 0.34;
    const sh = o.h - openH - 1.05;
    add(box(o.w - 0.35, sh, 0.16), [0, 1, 2, 3].map(() => mat(o.trim) as THREE.Material).concat(sign(o.sign, o.small, o.signBg, o.signFg, o.w - 0.35, sh), mat(o.trim)), 0, o.h - sh / 2 - 0.12, front + 0.1, g);
    return g;
  }

  const main = shop({ id: 'sync', x: 0, w: 6.4, h: 5, wall: '#ff8fae', trim: C.pink, sign: 'MAIN STORE', small: 'One catalogue, many shops', signBg: C.blue, signFg: '#fff3c9', awn: [C.pink, C.white] });
  const optic = shop({ id: 'eye', x: 16.4, w: 4.8, h: 4.6, wall: '#5fd0c8', trim: C.teal, sign: 'OPTICALS', small: 'Eye-controlled mouse', signBg: '#fff3c9', signFg: C.pink, awn: [C.teal, C.white] });
  const tea = shop({ id: 'notes', x: 23, w: 4.4, h: 4.3, wall: '#ffd15c', trim: '#e88a00', sign: 'TEA STALL', small: 'What I learned', signBg: C.leaf, signFg: '#fff8ec', awn: [C.marigold, C.pink] });
  const photo = shop({ id: 'about', x: 29.6, w: 4.8, h: 4.8, wall: '#8fa6ff', trim: C.blue, sign: 'PHOTO STUDIO', small: 'About Pradeep', signBg: C.pink, signFg: '#fff8ec', awn: [C.blue, C.white] });
  const xerox = shop({ id: 'resume', x: 36.2, w: 4.6, h: 4.4, wall: '#ffb38a', trim: '#d8512a', sign: 'XEROX', small: 'Resume and contact', signBg: C.marigold, signFg: C.ink, awn: [C.leaf, C.white] });

  // What sits on each roof
  for (const [x, y, c] of [[-2.2, 0, C.wood], [-1.35, 0, C.marigold], [-1.8, 0.8, C.teal]] as const) add(box(0.78, 0.78, 0.78), mat(c), x, 5.64 + y, 0.4, main);

  const eye = new THREE.Group(); eye.position.set(0, 6, 0.4); optic.add(eye);
  add(new THREE.SphereGeometry(1.05, 36, 24), mat('#ffffff'), 0, 0, 0, eye);
  const iris = new THREE.Group(); eye.add(iris);
  const disc = (r: number, z: number, c: string) => { const m = add(new THREE.CircleGeometry(r, 36), new THREE.MeshBasicMaterial({ color: c }), 0, 0, z, iris); m.castShadow = false; };
  disc(0.52, 1.0, C.teal); disc(0.28, 1.025, C.ink);
  const shine = add(new THREE.CircleGeometry(0.1, 20), new THREE.MeshBasicMaterial({ color: '#fff' }), 0.14, 0.16, 1.04, iris); shine.castShadow = false;
  const lid = add(new THREE.SphereGeometry(1.1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.pink), 0, 0, 0, eye);
  lid.rotation.x = -0.7;

  const glassMat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 });
  add(cyl(0.62, 0.45, 1.35, 28), mat('#b9692c'), 0, 5.2, 0.4, tea);
  add(cyl(0.61, 0.6, 0.16, 28), mat('#f3d3a2'), 0, 5.93, 0.4, tea);
  add(cyl(0.72, 0.5, 1.7, 28), glassMat, 0, 5.4, 0.4, tea).castShadow = false;
  const steam = [0, 1, 2, 3].map((i) => {
    const m = add(new THREE.SphereGeometry(0.2, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true }), 0, 6, 0.4, tea);
    m.castShadow = false; m.userData.p = i / 4; return m;
  });

  add(box(2.2, 1.35, 0.95), mat(C.ink), 0, 5.75, 0.3, photo);
  add(box(0.7, 0.32, 0.6), mat(C.ink), 0, 6.55, 0.3, photo);
  add(box(0.4, 0.2, 0.3), mat(C.pink), -0.75, 6.5, 0.3, photo);
  const lens = add(cyl(0.52, 0.56, 0.6, 30), mat('#cfd6e6'), 0, 5.75, 0.95, photo); lens.rotation.x = Math.PI / 2;
  const front = add(cyl(0.4, 0.4, 0.62, 30), mat(C.blue), 0, 5.75, 0.97, photo); front.rotation.x = Math.PI / 2;

  add(box(1.9, 0.85, 1.3), mat('#e8ecf5'), 0, 5.0, 0.2, xerox);
  add(box(2, 0.14, 1.4), mat(C.ink), 0, 5.48, 0.2, xerox);
  const sheets = [0, 1, 2].map((i) => { const m = add(box(0.62, 0.02, 0.85), mat('#ffffff'), 0, 5, 0.5, xerox); m.userData.p = i / 3; return m; });

  // ---------- three brand stalls, linked to the main store ----------
  const goods: THREE.MeshLambertMaterial[] = [];
  const wires: THREE.QuadraticBezierCurve3[] = [];
  ['Brand A', 'Brand B', 'Brand C'].forEach((name, i) => {
    const g = new THREE.Group(); g.position.set(5.5 + i * 2.65, 0, 0.5); g.userData.id = 'sync';
    scene.add(g); clickable.push(g);
    const c = [C.teal, C.marigold, C.blue][i];
    add(box(2, 0.95, 1.2), mat(c), 0, 0.5, 0, g);
    add(box(2.1, 0.08, 1.3), mat(C.white), 0, 1, 0, g);
    for (const s of [-0.9, 0.9]) add(cyl(0.05, 0.05, 2.5, 8), mat(C.wood), s, 1.25, -0.45, g);
    const r = add(box(2.3, 0.08, 1.7), new THREE.MeshLambertMaterial({ map: stripes(c, C.white, 8) }), 0, 2.45, 0.05, g); r.rotation.x = 0.16;
    add(box(1.8, 0.5, 0.08), [0, 1, 2, 3].map(() => mat(C.ink) as THREE.Material).concat(sign(name, '', C.ink, '#fff3c9', 1.8, 0.5), mat(C.ink)), 0, 2.88, 0.2, g);
    const m = mat(C.wood); goods.push(m);
    for (const s of [-0.5, 0, 0.5]) add(box(0.38, 0.38, 0.38), m, s, 1.23, 0.1, g);
    const a = new THREE.Vector3(2.2, 5.5, 0.3), b = new THREE.Vector3(5.5 + i * 2.65, 3.2, 0.5);
    const curve = new THREE.QuadraticBezierCurve3(a, new THREE.Vector3((a.x + b.x) / 2, 4.1 + i * 0.35, 0.4), b);
    wires.push(curve);
    add(new THREE.TubeGeometry(curve, 30, 0.02, 5), mat(C.ink), 0, 0, 0).castShadow = false;
  });
  const parcels: { mesh: THREE.Mesh; t: number; i: number; color: string; real: boolean }[] = [];
  function send(color: string, real = true) {
    wires.forEach((_, i) => {
      const mesh = add(box(0.42, 0.42, 0.42), mat(color), 0, -5, 0);
      parcels.push({ mesh, t: -i * 0.12, i, color, real });
    });
  }

  // ---------- street things ----------
  function palm(x: number, z: number, h: number) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(0.1, h * 0.6, 0), new THREE.Vector3(0.7, h, 0));
    add(new THREE.TubeGeometry(curve, 14, 0.14, 8), mat('#a9714a'), 0, 0, 0, g);
    const top = new THREE.Group(); top.position.set(0.7, h, 0); g.add(top);
    for (let i = 0; i < 9; i++) {
      const leaf = new THREE.Shape(); leaf.moveTo(0, 0); leaf.quadraticCurveTo(1.1, 0.5, 2.4, 0); leaf.quadraticCurveTo(1.1, -0.5, 0, 0);
      const lg = new THREE.ShapeGeometry(leaf, 8), p = lg.attributes.position;
      for (let k = 0; k < p.count; k++) { const q = p.getX(k) / 2.4; p.setZ(k, 0.75 * q - 2 * q * q); }
      lg.rotateX(-Math.PI / 2); lg.computeVertexNormals();
      const m = add(lg, new THREE.MeshLambertMaterial({ color: i % 2 ? '#2f9e57' : '#23834a', side: THREE.DoubleSide }), 0, 0, 0, top);
      m.rotation.y = (i / 9) * Math.PI * 2;
    }
    for (const a of [0, 2, 4]) add(new THREE.SphereGeometry(0.17, 12, 10), mat('#7cb342'), Math.cos(a) * 0.22, -0.2, Math.sin(a) * 0.22, top);
    return top;
  }
  const palms = [palm(-4.7, -1.9, 6.2), palm(12.9, -1.2, 6.4), palm(19.6, -2.6, 6.8), palm(26.2, -2.6, 6.6), palm(33, -2.6, 7), palm(40.6, -1.4, 6)];

  const lampMat = new THREE.MeshLambertMaterial({ color: '#fff3c9', emissive: '#ffc65c', emissiveIntensity: 0 });
  lit.push({ mat: lampMat, night: 1.6 });
  const lampLights: THREE.PointLight[] = [];
  for (const x of [-4.2, 4, 13.4, 19.8, 26.4, 33, 39.4]) {
    add(cyl(0.05, 0.08, 4, 8), mat(C.ink), x, 2, 2.7);
    add(box(0.06, 0.06, 0.8), mat(C.ink), x, 4, 3.05);
    add(new THREE.SphereGeometry(0.17, 14, 10), lampMat, x, 3.88, 3.4).castShadow = false;
    const l = new THREE.PointLight('#ffc26b', 0, 11, 1.6); l.position.set(x, 3.6, 3.5); scene.add(l); lampLights.push(l);
  }
  // Festival flags across the street front
  for (let s = 0; s < 6; s++) {
    if (s === 1) continue; // keep the three stalls clear
    const x0 = [-4.2, 4, 13.4, 19.8, 26.4, 33][s], x1 = [4, 13.4, 19.8, 26.4, 33, 39.4][s], n = Math.round((x1 - x0) / 0.62);
    for (let i = 1; i < n; i++) {
      const t = i / n, tri = new THREE.Shape(); tri.moveTo(-0.17, 0); tri.lineTo(0.17, 0); tri.lineTo(0, -0.36);
      add(new THREE.ShapeGeometry(tri), new THREE.MeshLambertMaterial({ color: [C.pink, C.marigold, C.teal, C.white, C.blue][i % 5], side: THREE.DoubleSide }), x0 + (x1 - x0) * t, 3.3 - Math.sin(Math.PI * t) * 0.35, 2.72).castShadow = false;
    }
  }

  // ---------- the auto ----------
  const auto = new THREE.Group(); auto.position.set(-22, 0, 5.4); scene.add(auto);
  const bodyShape = new THREE.Shape([[-1.25, 0.42], [1.1, 0.42], [1.46, 0.6], [1.5, 0.86], [1.3, 1.1], [0.88, 1.95], [-1.0, 2.02], [-1.26, 1.75], [-1.36, 1.05]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const hole of [[[-0.5, 0.7], [0.98, 0.7], [1.06, 1.1], [0.72, 1.78], [-0.56, 1.82]], [[-1.14, 1.2], [-0.74, 1.2], [-0.76, 1.78], [-1.0, 1.74]]])
    bodyShape.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y))));
  const bg = new THREE.ExtrudeGeometry(bodyShape, { depth: 1.36, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); bg.translate(0, 0, -0.68);
  const car = new THREE.Group(); auto.add(car);
  const yellow = new THREE.MeshLambertMaterial({ color: '#ffc400', emissive: '#ffb000', emissiveIntensity: 0 }); lit.push({ mat: yellow, night: 0.32 });
  add(bg, yellow, 0, 0, 0, car);
  add(box(2.15, 0.12, 1.5), mat(C.ink), -0.07, 2.05, 0, car).rotation.z = -0.035;
  add(box(2.5, 0.13, 1.5), mat(C.ink), 0, 0.5, 0, car);
  add(box(0.5, 0.3, 1.1), mat(C.pink), -0.3, 0.8, 0, car);
  add(box(0.14, 0.6, 1.1), mat(C.pink), -0.55, 1.15, 0, car);
  const shield = add(box(0.05, 0.75, 1.1), mat('#bfe6f5'), 1.13, 1.5, 0, car); shield.rotation.z = 0.46;
  const head = new THREE.MeshLambertMaterial({ color: '#fff8d8', emissive: '#ffe08a', emissiveIntensity: 0.2 }); lit.push({ mat: head, night: 2 });
  add(new THREE.SphereGeometry(0.15, 14, 10), head, 1.52, 0.8, 0, car);
  // driver
  add(cyl(0.2, 0.24, 0.5, 14), mat('#d9b27a'), 0.42, 1.05, 0.2, car);
  add(new THREE.SphereGeometry(0.19, 16, 12), mat('#9c6644'), 0.45, 1.46, 0.2, car);
  add(new THREE.SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.ink), 0.44, 1.5, 0.2, car);
  add(cyl(0.03, 0.03, 0.55, 8), mat(C.ink), 0.92, 1.0, 0.1, car).rotation.z = 0.5;
  const wheels = [[1, 0], [-0.8, 0.62], [-0.8, -0.62]].map(([x, z]) => {
    const w = new THREE.Group(); w.position.set(x, 0.3, z); auto.add(w);
    add(cyl(0.3, 0.3, 0.17, 22), mat('#1d2030'), 0, 0, 0, w).rotation.x = Math.PI / 2;
    for (const a of [0, Math.PI / 2]) add(box(0.36, 0.08, 0.19), mat('#cfd6e6'), 0, 0, 0, w).rotation.z = a;
    return w;
  });

  // ---------- stops and driving ----------
  const stops: Stop[] = [{ id: 'start', x: -9.5 }, { id: 'sync', x: 4 }, { id: 'eye', x: 18.9 }, { id: 'notes', x: 25.3 }, { id: 'about', x: 32.1 }, { id: 'resume', x: 38.6 }];
  const centre: Record<string, number> = { start: -6.5, sync: 3.4, eye: 16.4, notes: 23, about: 29.6, resume: 36.2 };
  let active = 'start', targetX = -9.5, camX = centre.start, camGoal = centre.start, facing = 1;
  function go(id: string) {
    const s = stops.find((q) => q.id === id); if (!s) return;
    active = id; targetX = s.x; camGoal = centre[id];
    if (still) { auto.position.x = targetX; camX = camGoal; }
    onStop(id);
    wake();
  }

  // ---------- pointer: look around, click a shop, drag along the street ----------
  const mouse = new THREE.Vector2(0, 0), ray = new THREE.Raycaster();
  let down: { x: number; goal: number; moved: boolean } | null = null;
  const pick = () => {
    ray.setFromCamera(mouse, camera);
    let o: THREE.Object3D | null = ray.intersectObjects(clickable, true)[0]?.object ?? null;
    while (o && !o.userData.id) o = o.parent;
    return o?.userData.id as string | undefined;
  };
  const setMouse = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); };
  addEventListener('pointermove', (e) => {
    setMouse(e);
    if (down) {
      const dx = e.clientX - down.x;
      if (Math.abs(dx) > 6) down.moved = true;
      if (down.moved) camGoal = THREE.MathUtils.clamp(down.goal - dx * 0.028, -8, 38);
    } else if (e.target === canvas) canvas.style.cursor = pick() ? 'pointer' : 'grab';
  }, { passive: true });
  let blink = 0;
  canvas.addEventListener('pointerdown', (e) => { setMouse(e); blink = 1; down = { x: e.clientX, goal: camGoal, moved: false }; });
  addEventListener('pointerup', (e) => {
    if (!down) return;
    if (!down.moved && e.target === canvas) { const id = pick(); if (id) go(id); }
    else if (down.moved) go(stops.reduce((a, b) => (Math.abs(centre[b.id] - camGoal) < Math.abs(centre[a.id] - camGoal) ? b : a)).id);
    down = null;
  });
  addEventListener('pointercancel', () => { down = null; });

  // ---------- day and night ----------
  let night = 0, nightGoal = 0;
  const dayC = { sky: new THREE.Color('#9adcf0'), sun: new THREE.Color('#fff0d0'), hemi: new THREE.Color('#ffffff'), gr: new THREE.Color('#e8b98a') };
  const nightC = { sky: new THREE.Color('#1c2158'), sun: new THREE.Color('#8fa0ff'), hemi: new THREE.Color('#6a78d8'), gr: new THREE.Color('#3a2f66') };
  const bgc = new THREE.Color(); scene.background = bgc; scene.fog = new THREE.Fog('#9adcf0', 45, 105);
  const starPos = new Float32Array(360).map((_, i) => (i % 3 === 0 ? (Math.random() - 0.5) * 130 : i % 3 === 1 ? 12 + Math.random() * 28 : -78));
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: '#fff', size: 0.28, transparent: true, opacity: 0, fog: false });
  const stars = new THREE.Points(starGeo, starMat); scene.add(stars);
  function applyLight() {
    bgc.lerpColors(dayC.sky, nightC.sky, night); (scene.fog as THREE.Fog).color.copy(bgc);
    sun.color.lerpColors(dayC.sun, nightC.sun, night); sun.intensity = 2.6 - 1.9 * night;
    sky.color.lerpColors(dayC.hemi, nightC.hemi, night); sky.groundColor.lerpColors(dayC.gr, nightC.gr, night); sky.intensity = 1.9 - 0.7 * night;
    for (const l of lit) l.mat.emissiveIntensity = l.night * night;
    for (const l of lampLights) l.intensity = 26 * night;
    starMat.opacity = night;
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    wake();
  }
  new ResizeObserver(resize).observe(canvas);

  // ---------- every frame ----------
  let last = 0, time = 0, visible = true, running = false, ambient = 3;
  function frame(now: number) {
    if (!visible) { running = false; return; }
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; time += dt;

    // drive
    const gap = targetX - auto.position.x;
    const speed = THREE.MathUtils.clamp(gap * 1.9, -13, 13);
    auto.position.x += Math.abs(gap) < 0.01 ? gap : speed * dt;
    if (Math.abs(speed) > 0.4) facing = Math.sign(speed);
    const turn = facing > 0 ? 0 : Math.PI;
    auto.rotation.y += (turn - auto.rotation.y) * Math.min(1, dt * 7);
    for (const w of wheels) w.rotation.z -= (Math.abs(speed) * dt) / 0.3;
    const move = Math.min(1, Math.abs(speed) / 6);
    car.position.y = still ? 0 : Math.sin(time * 26) * 0.012 * (0.4 + move) + Math.abs(Math.sin(time * 9)) * 0.03 * move;
    car.rotation.z = -speed * facing * 0.0022;

    // camera
    const wide = camera.aspect > 1.15;
    const goal = camGoal + (wide || down ? 0 : active === 'start' ? -2.4 : active === 'sync' ? -1.6 : 0);
    camX += (goal - camX) * Math.min(1, dt * (still ? 60 : 2.6));
    const dist = wide ? 21 : 28, shift = wide ? -Math.min(4.6, camera.aspect * 2.3) : 0;
    const lean = still ? 0 : mouse.x * 0.7;
    camera.position.set(camX + shift + lean, 5 - (still ? 0 : mouse.y * 0.4), dist);
    camera.lookAt(camX + shift, wide ? 2.65 : -1.7, 0);
    hills.position.x = stars.position.x = camera.position.x * 0.86;
    sun.position.set(camX - 9, 17, 14); sun.target.position.set(camX, 0, 0);

    // shutters roll up at the shop you are visiting
    for (const s of shutters) {
      const near = s.id === active && Math.abs(gap) < 5;
      s.open += ((near ? 1 : 0) - s.open) * Math.min(1, dt * 4);
      s.mesh.scale.y = 1 - 0.93 * s.open;
    }

    // the eye follows your pointer and blinks when you click
    const ex = new THREE.Vector3(); eye.getWorldPosition(ex).project(camera);
    iris.rotation.set(THREE.MathUtils.clamp(-(mouse.y - ex.y) * 0.75, -0.55, 0.55), THREE.MathUtils.clamp((mouse.x - ex.x) * 0.9, -0.7, 0.7), 0);
    blink = Math.max(0, blink - dt * 3.2);
    const wink = Math.max(Math.sin(blink * Math.PI), !still && time % 4.5 < 0.16 ? 1 : 0);
    lid.rotation.x = -0.7 + wink * 2.1;

    // parcels run along the wires, then the stall shows the new product
    if (!still && (ambient -= dt) < 0) { ambient = 6; if (Math.abs(camX - 3) < 13 && !parcels.length) send([C.pink, C.marigold, C.teal, C.leaf][Math.floor(time / 6) % 4]); }
    for (let i = parcels.length - 1; i >= 0; i--) {
      const p = parcels[i]; p.t += dt * (still ? 9 : 0.62);
      if (p.t >= 1) { goods[p.i].color.set(p.color); scene.remove(p.mesh); p.mesh.geometry.dispose(); parcels.splice(i, 1); }
      else if (p.t > 0) { wires[p.i].getPoint(p.t, p.mesh.position); p.mesh.position.y -= 0.28; p.mesh.rotation.z = Math.sin(time * 7) * 0.12; }
    }

    // small life
    if (!still) {
      palms.forEach((p, i) => { p.rotation.z = Math.sin(time * 0.9 + i) * 0.045; });
      for (const s of steam) { const t = (time * 0.3 + s.userData.p) % 1; s.position.set(Math.sin(t * 6 + s.userData.p * 9) * 0.22, 6.05 + t * 1.7, 0.4); s.scale.setScalar(0.5 + t); (s.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - t); }
    }
    for (const s of sheets) { const t = still ? s.userData.p : (time * 0.28 + s.userData.p) % 1; s.position.set(Math.sin(t * 5) * 0.4 * t, 5.05 + Math.sin(t * Math.PI) * 0.9 - t * 0.5, 0.7 + t * 1.5); s.rotation.set(0.3 + t * 1.1, 0, Math.sin(t * 7) * 0.35); s.scale.setScalar(t < 0.08 ? t / 0.08 : t > 0.88 ? (1 - t) / 0.12 : 1); }

    if (Math.abs(nightGoal - night) > 0.002) { night += (nightGoal - night) * Math.min(1, dt * (still ? 60 : 3)); applyLight(); }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  function wake() { if (!running && visible) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  // stop drawing when the street is scrolled out of view, to save battery
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(canvas);

  applyLight(); resize(); go('start');
  return {
    go, send: (c: string) => { send(c); wake(); },
    next: (d: number) => { const i = stops.findIndex((s) => s.id === active); go(stops[Math.min(stops.length - 1, Math.max(0, i + d))].id); },
    setNight: (on: boolean) => { nightGoal = on ? 1 : 0; wake(); },
  };
}
