// Contrechamp — scène 3D de l'accueil (« La galerie des arches »). Source : construire scene.js avec
//   npx esbuild scene-src.js --bundle --format=esm --minify --outfile=scene.js
// Chargée à la demande, après l'affichage du contenu ; jamais indispensable : la page garde un décor CSS équivalent.
import { WebGLRenderer, Scene, PerspectiveCamera, Color, Mesh, PlaneGeometry, ShaderMaterial, MeshBasicMaterial, TextureLoader, SRGBColorSpace, Group, ExtrudeGeometry, Shape, Path, MeshStandardMaterial, AmbientLight, DirectionalLight, PointLight, AdditiveBlending, BoxGeometry, Vector2 } from 'three';

const V = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
export function mountScene(canvas, { palette, images = [], lite = false, still = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  let dpr = Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.5); renderer.setPixelRatio(dpr); renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene(); const cam = new PerspectiveCamera(42, 1, .1, 120); cam.position.set(0, 1.25, 9);
  const C = k => new Color(palette?.[k] || { deep: '#101B29', surf: '#141E30', dom: '#35577D', sec: '#062D32', acc: '#D6BE91', light: '#F4F1EB' }[k]);
  const U = { uDeep: { value: C('deep') }, uDom: { value: C('dom') }, uSec: { value: C('sec') }, uAcc: { value: C('acc') }, uLight: { value: C('light') }, uT: { value: 0 }, uP: { value: new Vector2() } };
  // ciel et horizon lumineux
  const sky = new Mesh(new PlaneGeometry(90, 40), new ShaderMaterial({ uniforms: U, vertexShader: V, depthWrite: false, fragmentShader: `uniform vec3 uDeep,uDom,uSec,uAcc,uLight; uniform float uT; uniform vec2 uP; varying vec2 vUv;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} 
    void main(){ float y=vUv.y; vec3 c=mix(uSec*.55+uDeep*.6, uDeep, smoothstep(.36,1.,y)); float band=exp(-pow((y-.36)*9.,2.)); c+= mix(uAcc,uLight,.35)*band*.55; c+= uDom*exp(-pow((y-.42)*4.,2.))*.35;
    float glow=exp(-pow(length((vUv-vec2(.5+uP.x*.03,.38))*vec2(1.6,4.)),2.)*2.); c+=uAcc*glow*.25; c+= (h(vUv*800.+uT)-.5)*.018; gl_FragColor=vec4(c,1.);} ` }));
  sky.position.set(0, 6, -40); scene.add(sky);
  // sol réfléchissant : reflet de l'horizon et des volumes
  const floor = new Mesh(new PlaneGeometry(90, 60), new ShaderMaterial({ uniforms: U, vertexShader: V, transparent: true, fragmentShader: `uniform vec3 uDeep,uDom,uAcc,uLight; uniform float uT; varying vec2 vUv;
    void main(){ float d=vUv.y; vec3 c=uDeep*.7; float streak=exp(-pow((vUv.x-.5)*3.,2.))*smoothstep(.0,1.,d); c+=mix(uAcc,uLight,.4)*streak*.22*(.85+.15*sin(uT*.6+vUv.y*30.)); c+=uDom*.12*d; gl_FragColor=vec4(c, .96);} ` }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -1.6, -15); scene.add(floor);
  // arches monumentales
  const archShape = (w, h, t) => { const s = new Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0);
    const hole = new Path(); const wi = w - t * 2; hole.moveTo(-wi / 2, 0); hole.lineTo(-wi / 2, h - w / 2); hole.absarc(0, h - w / 2, wi / 2, Math.PI, 0, true); hole.lineTo(wi / 2, 0); hole.lineTo(-wi / 2, 0); s.holes.push(hole); return s; };
  const archMat = new MeshStandardMaterial({ color: C('surf'), metalness: .55, roughness: .32, emissive: C('dom'), emissiveIntensity: .08 });
  const arches = new Group(); const geo = new ExtrudeGeometry(archShape(5.2, 7.4, .42), { depth: .7, bevelEnabled: !lite, bevelSize: .06, bevelThickness: .06, bevelSegments: 2, curveSegments: lite ? 12 : 28 });
  for (let i = 0; i < (lite ? 4 : 6); i++) { const m = new Mesh(geo, archMat); m.position.set(0, -1.6, -2 - i * 4.2); arches.add(m); }
  scene.add(arches);
  // dalles de verre flottantes
  const glassMat = new MeshStandardMaterial({ color: C('light'), metalness: .1, roughness: .08, transparent: true, opacity: .14 });
  const slabs = []; for (let i = 0; i < (lite ? 2 : 4); i++) { const m = new Mesh(new BoxGeometry(1.4 + i * .3, 2.2 + i * .4, .06), glassMat); m.position.set((i % 2 ? 1 : -1) * (2.6 + i * .5), .6 + i * .3, -3 - i * 3); m.rotation.y = (i % 2 ? -.5 : .5); slabs.push(m); scene.add(m); }
  // photographies en profondeur, avec reflet au sol
  const loader = new TextureLoader(); loader.setCrossOrigin('anonymous'); const planes = []; const texs = [];
  const place = [[-2.9, 1.2, -5.5, 1.5], [2.8, 1.6, -7.5, 1.35], [-1.3, 2.4, -11, 1.6], [1.6, .9, -13.5, 1.4], [0, 2.1, -18, 2.4], [-3.4, 2.6, -15, 1.2], [3.6, 2.8, -10.5, 1.1]];
  images.slice(0, lite ? 4 : 7).forEach((u, i) => {
    const [x, y, z, s] = place[i]; const wide = /w780|w1280/.test(u); const w = wide ? s * 1.78 : s, h = wide ? s : s * 1.5;
    const mat = new MeshBasicMaterial({ transparent: true, opacity: 0 }); const m = new Mesh(new PlaneGeometry(w, h), mat); m.position.set(x, y, z); scene.add(m);
    const refl = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ transparent: true, opacity: 0 })); refl.scale.y = -1; refl.position.set(x, -1.6 - (y + 1.6), z); scene.add(refl);
    planes.push({ m, refl, y, ph: i * 1.7 });
    loader.load(u, t => { t.colorSpace = SRGBColorSpace; texs.push(t); mat.map = t; refl.material.map = t; mat.needsUpdate = refl.material.needsUpdate = true; m.userData.fade = 1; }, undefined, () => { m.visible = refl.visible = false; });
  });
  // faisceaux de lumière
  const shafts = []; if (!lite) for (let i = 0; i < 3; i++) { const m = new Mesh(new PlaneGeometry(2.2, 14), new ShaderMaterial({ uniforms: { ...U, uI: { value: i } }, vertexShader: V, transparent: true, depthWrite: false, blending: AdditiveBlending, fragmentShader: `uniform vec3 uAcc,uLight; uniform float uT,uI; varying vec2 vUv; void main(){ float a=(1.-abs(vUv.x-.5)*2.); a=pow(a,2.5)*smoothstep(0.,.9,vUv.y)*(.05+.03*sin(uT*.35+uI*2.)); gl_FragColor=vec4(mix(uAcc,uLight,.5)*a, a);} ` })); m.position.set(-3 + i * 3, 4, -6 - i * 3); m.rotation.z = .25 - i * .2; shafts.push(m); scene.add(m); }
  scene.add(new AmbientLight(0xffffff, .35)); const key = new DirectionalLight(C('light'), 1.1); key.position.set(-4, 6, 6); scene.add(key);
  const rim = new PointLight(C('acc'), 30, 40); rim.position.set(3, 3, -8); scene.add(rim); const cold = new PointLight(C('dom'), 26, 40); cold.position.set(-4, 2, -4); scene.add(cold);
  // boucle
  let raf = 0, run = true, vis = true, t0 = performance.now(), frames = 0, slow = 0; const ptr = new Vector2(), cur = new Vector2(); let target = null;
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.position.z = w < 700 ? 11.5 : 9; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();
  const onPtr = e => { ptr.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); };
  addEventListener('pointermove', onPtr, { passive: true });
  const io = new IntersectionObserver(es => { vis = es[0].isIntersecting; loop(); }); io.observe(canvas);
  const onVis = () => loop(); document.addEventListener('visibilitychange', onVis);
  function frame(now) {
    raf = 0; const t = (now - t0) / 1000; U.uT.value = t;
    cur.lerp(ptr, .04); U.uP.value.copy(cur); cam.position.x = cur.x * .45; cam.position.y = 1.25 - cur.y * .2; cam.lookAt(0, 1.4, -10);
    planes.forEach((p, i) => { p.m.position.y = p.y + Math.sin(t * .4 + p.ph) * .08; p.refl.position.y = -1.6 - (p.m.position.y + 1.6); if (p.m.userData.fade && p.m.material.opacity < .96) { p.m.material.opacity += .02; p.refl.material.opacity = p.m.material.opacity * .14; } });
    slabs.forEach((s, i) => { s.rotation.y += .0012 * (i % 2 ? -1 : 1); s.position.y += Math.sin(t * .5 + i) * .0015; });
    if (target) { for (const k of ['uDeep', 'uDom', 'uSec', 'uAcc', 'uLight']) U[k].value.lerp(target[k], .03); archMat.color.lerp(target.uSurf, .03); archMat.emissive.lerp(target.uDom, .03); rim.color.lerp(target.uAcc, .03); cold.color.lerp(target.uDom, .03); }
    renderer.render(scene, cam);
    // adaptation automatique de la qualité
    if (frames < 90) { frames++; const dt = now - (frame.last || now); frame.last = now; if (dt > 26) slow++; if (frames === 90 && slow > 40 && dpr > 1) { dpr = 1; renderer.setPixelRatio(1); resize(); shafts.forEach(s => s.visible = false); } }
    if (!still) loop();
  }
  function loop() { run = vis && !document.hidden; if (run && !raf) raf = requestAnimationFrame(frame); }
  loop(); if (still) setTimeout(() => requestAnimationFrame(frame), 400);
  return {
    setPalette(p) { target = { uDeep: new Color(p.deep), uDom: new Color(p.dom), uSec: new Color(p.sec), uAcc: new Color(p.acc), uLight: new Color(p.light), uSurf: new Color(p.surf) }; if (still) { for (let i = 0; i < 80; i++) frame(performance.now()); } },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', onPtr); document.removeEventListener('visibilitychange', onVis); scene.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose?.(); o.material.dispose(); } }); texs.forEach(t => t.dispose()); renderer.dispose(); renderer.forceContextLoss(); }
  };
}
