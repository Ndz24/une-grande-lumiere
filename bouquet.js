// Bouquet 3D : chaque pétale est calculé en trois états (bouton, entrouvert, ouvert).
function creerBouquet(canvas, calme) {
  const T = THREE, PI = Math.PI, mix = (a, b, t) => a + (b - a) * t;
  let graine = 11;
  const al = (a = 0, b = 1) => a + ((graine = graine * 16807 % 2147483647) / 2147483647) * (b - a);
  const rgb = h => { const c = new T.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; };
  const mel = (a, b, t) => { t = Math.max(0, Math.min(1, t)); return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
  const doux = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  class Forme {
    constructor() { this.p = [[], [], []]; this.c = []; this.i = []; }
    surf(nu, nv, f, col) {
      const b = this.c.length / 3;
      for (let j = 0; j <= nv; j++) for (let k = 0; k <= nu; k++) {
        const u = k / nu * 2 - 1, v = j / nv;
        [1, .5, 0].forEach((o, e) => this.p[e].push(...f(o, u, v)));
        this.c.push(...col(u, v));
        if (j < nv && k < nu) { const a = b + j * (nu + 1) + k, d = a + nu + 1; this.i.push(a, a + 1, d, a + 1, d + 1, d); }
      }
      return this;
    }
    geo() {
      const attr = p => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(this.i); g.computeVertexNormals(); return g; };
      const [a, b, c] = this.p.map(attr);
      a.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      a.morphAttributes.position = [c.attributes.position, b.attributes.position];
      a.morphAttributes.normal = [c.attributes.normal, b.attributes.normal];
      return a;
    }
  }
  // P : L longueur, W largeur, f0/f1 inclinaison et courbure [fermé, ouvert], cup creux, ruf ondulation
  const petale = P => (o, u, v) => {
    const f0 = mix(P.f0[0], P.f0[1], o), f1 = mix(P.f1[0], P.f1[1], o), n = 10, L = P.L * mix(P.court || .8, 1, o);
    let r = P.r0 || 0, z = P.y0 || 0, f = f0;
    for (let s = 0; s < n; s++) { f = f0 + f1 * Math.pow((s + .5) / n * v, P.k || 1.4); r += Math.sin(f) * L * v / n; z += Math.cos(f) * L * v / n; }
    const w = P.W * P.prof(v) * mix(.6, 1, o), cup = Math.max(.02, mix(P.cup[0], P.cup[1], o));
    const x = w * Math.sin(cup * u) / cup, d = w * (1 - Math.cos(cup * u)) / cup + (P.ruf || 0) * o * Math.sin(u * (P.rf || 5) + v * 5 + P.th * 3) * v * v * (.3 + .7 * u * u);
    const R = r - Math.cos(f) * d, Z = z + Math.sin(f) * d, t = P.th + (P.vr || 0) * (1 - o) * v, c = Math.cos(t), q = Math.sin(t);
    return [R * c - x * q, Z, R * q + x * c];
  };
  const large = (e, m = .55) => v => Math.pow(Math.max(0, Math.sin(PI * Math.pow(mix(.02, .985, v), e))), m);

  function rose(t1, t2, t3) {
    const F = new Forme(), A = rgb(t1), B = rgb(t2), C = rgb(t3);
    [[3, .40, .30, 4, 1.7], [4, .52, .38, 11, 1.35], [5, .64, .46, 22, 1.1], [5, .76, .54, 38, .9], [6, .88, .62, 57, .7]].forEach(([n, L, W, deg, cup], c) => {
      for (let k = 0; k < n; k++) {
        const th = k / n * 2 * PI + c * .9 + al(-.12, .12), s = al(-.04, .04), a = deg * PI / 180 + al(-.05, .05);
        F.surf(10, 12, petale({ L, W, th, r0: .015 + c * .018, f0: [.02 + c * .035, a], f1: [-.12, c > 1 ? .35 + c * .16 : -.25], k: 2.4, cup: [1.9, cup], ruf: .012 * c, rf: 3, prof: large(1.35, .5) }),
          (u, v) => { const x = mel(mel(C, A, .25 + c * .17 + v * .35), B, doux(.55, 1, v) * .75 + u * u * .15); return x.map(q => q * (1 + s) * mix(.72, 1, doux(0, .5, v))); });
      }
    });
    return F.geo();
  }
  const bra = large(.86, .85);
  function lis() {
    const F = new Forme(), A = rgb('#f3efe4'), M = rgb('#cfdba6'), G = rgb('#a9c062'), O = rgb('#c9691c'), V = rgb('#dfe6b8');
    for (let k = 0; k < 6; k++) {
      const int = k % 2, th = k * 1.0472, s = al(-.03, .02);
      F.surf(12, 20, petale({ L: 1.08, W: int ? .3 : .22, th, r0: .035, y0: int * .012, f0: [.02, .5 - int * .05], f1: [0, 1.35], k: 1.7, cup: [2.1, .62], ruf: .028, rf: 5, prof: large(.95, .8) }),
        (u, v) => mel(mel(A, M, doux(.16, 0, Math.abs(u)) * .55 * (1 - v * .6)), G, doux(.3, .02, v) * .75).map(q => q * (1 + s) * (1 - .1 * u * u)));
    }
    const fil = (a, l, e, tete, r, c1, c2) => {
      const p = (o, v) => { const L = l * mix(.4, 1, o) * v, d = e * mix(.1, 1, o) * v * v; return [Math.cos(a) * d, L, Math.sin(a) * d]; };
      F.surf(5, 6, (o, u, v) => { const [x, y, z] = p(o, v); return [x + Math.cos(u * PI) * r, y, z - Math.sin(u * PI) * r]; }, () => c1);
      F.surf(6, 6, (o, u, v) => { const [x, y, z] = p(o, 1), q = v * PI, w = Math.cos(q) * tete * mix(.5, 1, o), R = Math.sin(q) * .024; return [x - Math.sin(a) * w + Math.cos(a) * Math.cos(u * PI) * R, y - Math.sin(u * PI) * R, z + Math.cos(a) * w + Math.sin(a) * Math.cos(u * PI) * R]; }, () => c2);
    };
    for (let k = 0; k < 6; k++) fil(k * 1.0472 + .5, .7, .26, .085, .009, V, O);
    fil(0, .84, .03, .035, .014, V, G);
    return F.geo();
  }
  function etoile() {
    const F = new Forme(), A = rgb('#f4f1ea'), G = rgb('#b8cc7a'), J = rgb('#f2b632');
    for (let k = 0; k < 6; k++) F.surf(4, 7, petale({ L: .36, W: .088, th: k * 1.0472, r0: .012, y0: k % 2 * .006, f0: [.03, .95], f1: [0, .35], cup: [2, .5], prof: large(.9, .8) }), (u, v) => mel(A, G, doux(.3, 0, v) * .8 + doux(.2, 0, Math.abs(u)) * .12));
    F.surf(8, 6, (o, u, v) => { const q = v * PI; return [Math.sin(q) * Math.cos(u * PI) * .035, .035 + Math.cos(q) * .045, -Math.sin(q) * Math.sin(u * PI) * .035]; }, () => G);
    for (let k = 0; k < 6; k++) F.surf(5, 4, (o, u, v) => { const q = v * PI, a = k * 1.0472 + .5, d = mix(.02, .085, o); return [Math.cos(a) * d + Math.sin(q) * Math.cos(u * PI) * .016, .07 + Math.cos(q) * .018, Math.sin(a) * d - Math.sin(q) * Math.sin(u * PI) * .016]; }, () => J);
    return F.geo();
  }
  function feuille(c1, c2, L, W) {
    const A = rgb(c1), B = rgb(c2);
    return new Forme().surf(8, 12, petale({ L, W, th: 0, court: .85, f0: [.1, .3], f1: [.2, .75], cup: [1.3, .5], ruf: .02, rf: 3, prof: bra }), (u, v) => mel(A, B, doux(.12, 0, Math.abs(u)) * .7 + v * .2 + Math.pow(Math.abs(Math.sin((v * 9 - Math.abs(u) * 2.2) * PI / 1.6)), 14) * .25)).geo();
  }
  function olivier() {
    const F = new Forme(), A = rgb('#6d8453'), B = rgb('#b4c49a'), T1 = rgb('#7a6a4c'), N = [rgb('#454f2c'), rgb('#5a3a55')], tx = h => h * h * .16;
    F.surf(4, 8, (o, u, v) => [Math.cos(u * PI) * .014 * (1.2 - v) + tx(v * 1.6), v * 1.6, -Math.sin(u * PI) * .014 * (1.2 - v)], () => T1);
    for (let k = 0; k < 18; k++) {
      const h = .2 + Math.floor(k / 2) / 9 * 1.38, th = (k % 2) * PI + Math.floor(k / 2) * 1.3, f = petale({ L: .44 - k * .008, W: .06, th, f0: [.35, .8], f1: [0, .25], cup: [.5, .4], prof: bra });
      F.surf(4, 7, (o, u, v) => { const p = f(o, u, v); return [p[0] + tx(h), p[1] + h, p[2]]; }, (u, v) => mel(A, B, doux(.25, 0, Math.abs(u)) * .7 + v * .15));
    }
    for (let k = 0; k < 4; k++) { const h = .55 + k * .26, a = k * 2.3, x = tx(h) + Math.cos(a) * .09, z = Math.sin(a) * .09; F.surf(8, 7, (o, u, v) => { const q = v * PI; return [x + Math.sin(q) * Math.cos(u * PI) * .048, h - .05 + Math.cos(q) * .068, z - Math.sin(q) * Math.sin(u * PI) * .048]; }, () => N[k % 2]); }
    return F.geo();
  }

  // scène
  const rendu = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  rendu.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  rendu.outputEncoding = T.sRGBEncoding; rendu.toneMapping = T.LinearToneMapping;
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 60), tout = new T.Group();
  scene.add(tout);
  const ciel = new T.HemisphereLight(0xffffff, 0xffffff, .8), soleil = new T.DirectionalLight(0xffffff, 2), contre = new T.DirectionalLight(0xffffff, .8);
  soleil.position.set(-3.5, 7, 6.5); contre.position.set(3, 3, -5);
  soleil.castShadow = true; soleil.shadow.mapSize.set(1536, 1536); soleil.shadow.radius = 4; soleil.shadow.bias = -.0006; soleil.shadow.normalBias = .03;
  Object.assign(soleil.shadow.camera, { left: -3.6, right: 3.6, top: 3.8, bottom: -3.8, near: 1, far: 20 });
  soleil.target.position.set(0, 1.4, 0); scene.add(ciel, soleil, soleil.target, contre);

  const gel = { value: 1 };
  const matiere = (rough, trans) => {
    const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: rough });
    m.onBeforeCompile = s => {
      s.uniforms.gel = gel;
      s.fragmentShader = 'uniform float gel;\n' + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.48,.72)*(lum*.9+.22),gel*.8);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*' + trans.toFixed(2) + ';');
    };
    return m;
  };
  const mFleur = matiere(.66, .07), mVert = matiere(.7, .05), mRuban = matiere(.38, .04);
  const Y = new T.Vector3(0, 1, 0), V3 = (x, y, z) => new T.Vector3(x, y, z);
  const fleurs = [], vents = [];
  function poser(g, m, pos, axe, ech, delai, tour = 0) {
    const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    o.position.copy(pos); o.quaternion.setFromUnitVectors(Y, axe.clone().normalize()); o.rotateY(tour); o.scale.setScalar(ech);
    o.morphTargetInfluences = [1, 0]; tout.add(o);
    fleurs.push({ o, ech, delai, duree: 3.4 }); vents.push({ o, q: o.quaternion.clone(), ph: al(0, 6), am: .012 + Math.max(0, pos.y) * .008 });
    return o;
  }
  function tige(a, b, c, r1, r2, col, mat = mVert) {
    const k = new T.QuadraticBezierCurve3(a, b, c), g = new T.TubeGeometry(k, 18, 1, 7), p = g.attributes.position, n = 8, q = rgb(col), cs = [];
    for (let i = 0; i < p.count; i++) { const v = Math.floor(i / n) / 18, pt = k.getPoint(v), r = mix(r1, r2, v); p.setXYZ(i, pt.x + (p.getX(i) - pt.x) * r, pt.y + (p.getY(i) - pt.y) * r, pt.z + (p.getZ(i) - pt.z) * r); cs.push(...q.map(x => x * mix(.75, 1.15, v))); }
    g.setAttribute('color', new T.Float32BufferAttribute(cs, 3));
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; tout.add(m); return k;
  }
  const verts = ['#4f7d3f', '#5b8a45', '#436f3a'], O = V3(0, 0, 0);
  const versTete = (p, arr = .25) => {
    const d = p.clone().normalize(), b = V3(d.x * .1, .1, d.z * .1), m = p.clone().multiplyScalar(.5); m.y += p.y * .12 + .1; m.x *= .7;
    tige(b, m, p.clone().addScaledVector(d, -.02), .035, .028, verts[Math.floor(al(0, 3))]);
    const f = V3(-d.x * al(.35, .75) + al(-.12, .12), -al(1.35, 1.75), -d.z * .35 + al(-.1, .1));
    tige(b, V3(0, -.2, 0), f, .035, .033, verts[Math.floor(al(0, 3))]);
  };
  const face = (p, k = .85) => p.clone().normalize().multiplyScalar(.75).add(V3(0, .05, k));

  const R1 = rose('#f2b3ae', '#fbdcd4', '#d9777c'), R2 = rose('#f5c4ba', '#fde6dc', '#e08d88'), LI = lis(), ET = etoile();
  [[.02, 3.5, .3, .8, .3], [-1.22, 2.55, .68, .82, 1.0], [1.24, 2.62, .6, .8, 1.6], [.42, 1.4, 1.2, .8, 2.2]].forEach(([x, y, z, e, d], i) => { const p = V3(x, y, z); versTete(p); poser(LI, mFleur, p, face(p, 1.05), e, d, i * .7); });
  [[R1, .06, 2.42, .92, .76, .8], [R2, -.72, 1.42, 1.1, .74, 1.4], [R2, 1.52, 1.52, .6, .68, 2.0], [R1, -1.8, 1.45, .4, .66, 2.4], [R2, -.72, 3.3, .05, .56, 2.6], [R1, .82, 3.36, .0, .54, 2.8]].forEach(([g, x, y, z, e, d], i) => { const p = V3(x, y, z); versTete(p); poser(g, mFleur, p, face(p, 1), e, d, i * 1.3); });
  // étoiles de Bethléem : rameaux arqués
  [[-2.35, 2.75, .1, 2.0], [2.35, 2.55, .1, 2.3], [-2.05, .95, .55, 2.8], [2.0, .82, .6, 3.0], [.35, .72, 1.35, 2.6], [1.75, 3.45, -.35, 3.1], [-1.95, 3.5, -.4, 3.1]].forEach(([x, y, z, d], r) => {
    const fin = V3(x, y, z), k = tige(V3(0, .1, 0), V3(x * .42, y * .85 + .35, z * .7), fin, .028, .012, '#6f8a4e');
    for (let i = 0; i < 9; i++) {
      const p = k.getPoint(.62 + i * .0475), a = i * 2.4 + r, e = V3(Math.cos(a) * .17, Math.sin(a) * .17, .08 + al(-.05, .12));
      p.add(e); poser(ET, mFleur, p, e.multiplyScalar(4).add(V3(x * .1, .2, .7)), al(.72, .95), d + i * .12, al(0, 6));
    }
  });
  const F1 = feuille('#3f6d35', '#8fb56a', 1.0, .24), F2 = feuille('#527f3f', '#a5c57c', .85, .2), AB = olivier();
  for (let i = 0; i < 56; i++) {
    const a = i * 2.39996, e = Math.sqrt((i + .5) / 56), h = mix(2.35, .35, e * e) + al(-.2, .2), p = V3(Math.cos(a) * e * 1.55, h * .86 + .1, Math.sin(a) * e * .85 + .02);
    poser(i % 2 ? F1 : F2, mVert, p, V3(p.x * 1.1, .55, p.z + .35), al(.8, 1.15), al(0, 1.4), al(0, 6));
  }
  [[-2.3, 3.0, -.2], [2.3, 3.0, -.2], [-1.0, 3.5, -.3], [1.0, 3.55, -.3], [-2.4, 1.5, .1], [2.4, 1.5, .1], [-1.5, .75, .75], [1.6, .7, .75], [.0, 1.9, .5]].forEach(([x, y, z], i) => { const p = V3(x * .5, y * .62, z * .6); poser(AB, mVert, p, V3(x * .75, 1.05, z + .25), al(.95, 1.15), .4 + i * .15, i); });

  // ruban
  const bande = (pts, larg, col) => {
    const k = new T.CatmullRomCurve3(pts.map(p => V3(...p))), A = rgb(col), F = new Forme();
    F.surf(4, 40, (o, u, v) => { const p = k.getPoint(v), t = k.getTangent(v), n = V3(t.y * .25, -t.x * .25, 1).cross(t).normalize(), l = larg * (typeof v === 'number' ? 1 : 1); return [p.x + n.x * u * l, p.y + n.y * u * l, p.z + n.z * u * l]; }, (u, v) => A.map(q => q * (1 + .25 * Math.sin(v * 9) - u * u * .15)));
    const m = new T.Mesh(F.geo(), mRuban); m.morphTargetInfluences = [0, 0]; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; tout.add(m); return m;
  };
  const col = new Forme().surf(28, 6, (o, u, v) => { const r = .2 + .02 * Math.sin(v * PI * 3); return [Math.cos(u * PI) * r, (v - .5) * .34, -Math.sin(u * PI) * r]; }, (u, v) => rgb('#e0ae48').map(q => q * (.85 + .3 * Math.abs(Math.sin(v * PI * 3)))));
  const mc = new T.Mesh(col.geo(), mRuban); mc.castShadow = mc.receiveShadow = true; tout.add(mc);
  for (const s of [-1, 1]) {
    bande([[0, 0, .24], [s * .3, .24, .36], [s * .66, .24, .34], [s * .74, .03, .32], [s * .5, -.1, .34], [s * .2, -.05, .32], [0, 0, .25]], .105, '#f2c765');
    bande([[0, 0, .24], [s * .12, -.3, .34], [s * .2, -.68, .3], [s * .36, -1.05, .38], [s * .34, -1.42, .3]], .095, '#dba63f');
  }
  poser(new Forme().surf(10, 6, (o, u, v) => { const q = v * PI; return [Math.sin(q) * Math.cos(u * PI) * .1, Math.cos(q) * .12, -Math.sin(q) * Math.sin(u * PI) * .07]; }, () => rgb('#f7d47c')).geo(), mRuban, V3(0, 0, .28), Y, 1, 0);

  const froid = { a: new T.Color('#9db8ea'), b: new T.Color('#2c3c66'), s: new T.Color('#b9cdf5'), k: new T.Color('#7f9be0') };
  const chaud = { a: new T.Color('#fff1da'), b: new T.Color('#b98a63'), s: new T.Color('#ffe2b4'), k: new T.Color('#ffb27a') };
  let num = 0, avant = 0, lent = 0, net = Math.min(2, devicePixelRatio || 1); rendu.shadowMap.autoUpdate = false;
  let debut = null, glisse = 0, cible = 0, dist = 14, fin = false;
  function taille() {
    const w = innerWidth, h = innerHeight; rendu.setSize(w, h, false); cam.aspect = w / h;
    const t = Math.tan(cam.fov * PI / 360); dist = Math.max(8.1 / 2 / t, 5.55 / 2 / t / cam.aspect); cam.updateProjectionMatrix();
  }
  addEventListener('resize', taille); taille();
  let x0 = null;
  canvas.addEventListener('pointerdown', e => { x0 = e.clientX - cible * 260; });
  addEventListener('pointermove', e => { if (x0 !== null) cible = Math.max(-.9, Math.min(.9, (e.clientX - x0) / 260)); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { x0 = null; });
  const q = new T.Quaternion(), eu = new T.Euler(), aise = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  function image(ms) {
    const t = ms / 1000, e = debut === null ? 0 : calme ? 99 : t - debut, k = doux(0, 4.5, e);
    gel.value = 1 - k; ciel.color.lerpColors(froid.a, chaud.a, k); ciel.groundColor.lerpColors(froid.b, chaud.b, k); soleil.color.lerpColors(froid.s, chaud.s, k); contre.color.lerpColors(froid.k, chaud.k, k);
    ciel.intensity = mix(.6, .38, k); soleil.intensity = mix(.9, .74, k); contre.intensity = mix(.5, .34, k); rendu.toneMappingExposure = mix(.85, .98, k);
    if (!fin) for (const f of fleurs) {
      const s = aise(Math.max(0, Math.min(1, (e - f.delai) / f.duree))), a = mix(.1, 1, s);
      f.o.morphTargetInfluences[0] = Math.max(0, 1 - 2 * a); f.o.morphTargetInfluences[1] = a < .5 ? 2 * a : 2 - 2 * a; f.o.scale.setScalar(f.ech * mix(.72, 1, s));
    }
    if (e > 9) fin = true;
    if (!calme) for (const v of vents) { eu.set(Math.sin(t * .9 + v.ph) * v.am, 0, Math.sin(t * .7 + v.ph * 1.7) * v.am); v.o.quaternion.copy(v.q).multiply(q.setFromEuler(eu)); }
    if (x0 === null) cible *= .985;
    glisse += (cible - glisse) * .08; tout.rotation.y = glisse + (calme ? 0 : Math.sin(t * .28) * .16);
    const d = dist * mix(1.05, 1, k); cam.position.set(0, 1.5 + d * .13, d); cam.lookAt(0, 1.42, 0);
    rendu.shadowMap.needsUpdate = num % 3 === 0;
    if (num++ > 10 && ms - avant < 400) { lent = lent * .95 + (ms - avant) * .05; if (num % 60 === 0 && lent > 27 && net > 1) { net = Math.max(1, net - .35); rendu.setPixelRatio(net); taille(); } }
    avant = ms;
    rendu.render(scene, cam);
    requestAnimationFrame(image);
  }
  requestAnimationFrame(image);
  return { eclore() { debut = performance.now() / 1000; } };
}
