// Minijuego "Escapa del T. rex": carrera de 3 pistas con preguntas sobre la ficha.
const PREGUNTAS = [
  { q:'Si te quedas quieto, ¿el T. rex deja de verte?', ok:'No', no:'Sí', why:'Tenía una vista excelente. Lo de quedarse quieto es un mito del cine.' },
  { q:'¿Cuántos dedos tenía en cada mano?', ok:'2', no:'3', why:'Tenía dos dedos por mano, en brazos de apenas 1 metro.' },
  { q:'¿Qué usaba para hallar comida a lo lejos?', ok:'Olfato', no:'Manos', why:'Su olfato fue el mejor entre 21 dinosaurios estudiados.' },
  { q:'¿Cuánto medía de largo un T. rex adulto?', ok:'12 metros', no:'30 metros', why:'Cerca de 12 metros, como un bus de ciudad.' },
  { q:'¿Los humanos vivieron junto al T. rex?', ok:'No', no:'Sí', why:'Se extinguió hace 66 millones de años, mucho antes de los humanos.' },
  { q:'¿Qué comía el T. rex?', ok:'Carne', no:'Hojas', why:'Era carnívoro y podía triturar huesos con su mordida.' },
];
function makeRun(renderer) {
  const scene = new THREE.Scene(), env = makeEnv(scene), LANE = 2.4, META = 600, GATES = [150, 315, 480];
  scene.fog.near = 30; scene.fog.far = 150;
  const tex = Tex.suelo.clone(); tex.repeat.set(10, 40); tex.needsUpdate = true;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 320).rotateX(-Math.PI/2), new THREE.MeshStandardMaterial({ map:tex, color:'#a99258', roughness:1 })); ground.position.z = 60; ground.receiveShadow = true; scene.add(ground);
  const pathTex = Tex.suelo.clone(); pathTex.repeat.set(1.2, 40); pathTex.needsUpdate = true;
  const path = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 320).rotateX(-Math.PI/2), new THREE.MeshStandardMaterial({ map:pathTex, color:'#caa870', roughness:1, transparent:true, alphaMap:canvasTex(128, 4, (g, w, h) => { const l = g.createLinearGradient(0,0,w,0); l.addColorStop(0,'#000'); l.addColorStop(.2,'#fff'); l.addColorStop(.8,'#fff'); l.addColorStop(1,'#000'); g.fillStyle = l; g.fillRect(0,0,w,h); }, false) })); path.position.set(0,.015,60); path.receiveShadow = true; scene.add(path);
  const chunks = [], CL = 26, NC = 8;
  for (let c = 0; c < NC; c++) { const g = new THREE.Group(), L = { conifera:[], araucaria:[], helecho_a:[], cicada:[], helecho:[] };
    const put = (k, n, a, b, s0, s1) => { for (let i = 0; i < n; i++) { const s = i%2 ? 1 : -1; L[k].push([s*mix(a,b,rnd()), 0, (i+rnd())/n*CL, mix(s0,s1,rnd()), rnd()*7]); } };
    put('conifera',6,11,34,.6,1.1); put('araucaria',2,12,28,.7,1); put('helecho_a',3,7.5,16,.7,1.1); put('cicada',4,5.6,12,.6,1.1); put('helecho',22,4.7,14,.6,1.5);
    for (const k in L) plant(g, k, L[k], k !== 'helecho'); chunks.push(g); scene.add(g); }

  // Obstáculos y objetos
  const bark = Mat.bark, M = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  const rockGeo = new THREE.IcosahedronGeometry(1,1); { const p = rockGeo.attributes.position; for (let i = 0; i < p.count; i++) { const s = .85+Noise(p.getX(i)*2+5, p.getY(i)*2+p.getZ(i)*3)*.3; p.setXYZ(i, p.getX(i)*s, p.getY(i)*s, p.getZ(i)*s); } rockGeo.computeVertexNormals(); }
  const bone = new THREE.MeshStandardMaterial({ color:'#fff0c4', emissive:'#ffb52e', emissiveIntensity:.35, roughness:.4 });
  const toothGeo = (() => { const g = new THREE.ConeGeometry(.17,.8,10,8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i)+.4)/.8; p.setX(i, p.getX(i)*1.3 + t*t*.22); } g.computeVertexNormals(); return g; })();
  const mudGeo = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 28; i++) { const a = i/28*Math.PI*2, r = 1.05+Math.sin(a*3)*.12+Math.sin(a*5+1)*.08; s[i ? 'lineTo' : 'moveTo'](Math.cos(a)*r, Math.sin(a)*r*1.35); } return new THREE.ShapeGeometry(s).rotateX(-Math.PI/2); })();
  const mudMat = new THREE.MeshStandardMaterial({ color:'#4a3524', roughness:.12, metalness:.1 });
  const make = { 
    tronco() { const g = new THREE.Group(), l = M(new THREE.CylinderGeometry(.33,.38,2.3,12), bark); l.rotation.z = Math.PI/2; l.position.y = .34; g.add(l); return g; },
    rama() { const g = new THREE.Group(), l = M(new THREE.CylinderGeometry(.24,.3,2.5,10), bark); l.rotation.z = Math.PI/2; l.position.y = 1.62; g.add(l); for (const s of [-1,1]) { const q = M(new THREE.CylinderGeometry(.09,.13,1.8,7), bark); q.position.set(s*1.08,.85,0); q.rotation.z = s*.08; g.add(q); }
      const f = new Geo(); for (let i = 0; i < 9; i++) f.card([-1+i*.25,1.62,0], i%2 ? 1.6 : -1.6, -.3, 1.15, .5, 1.1, 3, 1); const h = M(f.done(), Mat.fronda); g.add(h); return g; },
    roca() { const g = new THREE.Group(), r = M(rockGeo, Mat.rock); r.scale.set(1.05,1.15,.85); r.position.y = .65; g.add(r); return g; },
    barro() { const g = new THREE.Group(), r = M(mudGeo, mudMat); r.castShadow = false; r.position.y = .035; g.add(r); return g; },
    diente() { const g = new THREE.Group(), r = M(toothGeo, bone); r.rotation.z = Math.PI-.25; r.position.y = .95; g.add(r); g.spin = r; return g; } };
  const pool = {}, items = []; for (const k in make) pool[k] = [];
  const add = (kind, lane, z) => { const o = pool[kind].pop() || make[kind](); o.visible = true; scene.add(o); o.position.set(-lane*LANE, 0, z); items.push({ kind, lane, z, o, hit:false }); };
  const drop = i => { const it = items[i]; scene.remove(it.o); if (pool[it.kind]) pool[it.kind].push(it.o); else it.o.traverse(m => { if (m.material?.map && m.own) { m.material.map.dispose(); m.material.dispose(); } }); items.splice(i, 1); };
  const sign = (txt, col) => { const t = canvasTex(512, 256, (g, w, h) => { g.fillStyle = col; g.beginPath(); g.roundRect(4,4,w-8,h-8,44); g.fill(); g.lineWidth = 12; g.strokeStyle = '#fff6dc'; g.stroke(); let f = 150; do { f -= 6; g.font = `400 ${f}px "Lilita One", sans-serif`; } while (g.measureText(txt).width > w-70); g.fillStyle = '#fffaf0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w/2, h/2+8); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3,1.5), new THREE.MeshBasicMaterial({ map:t, transparent:true, toneMapped:false })); m.rotation.y = Math.PI; m.own = true; return m; };
  function gate(z, qi) { const Q = PREGUNTAS[qi], left = Math.random() < .5, g = new THREE.Group();
    for (const s of [-1,1]) { const isL = s < 0, p = sign(isL === left ? Q.ok : Q.no, isL ? '#1f6f78' : '#d8481f'); p.position.set(-s*2.5, 3.05, 0); g.add(p); const q = M(new THREE.CylinderGeometry(.14,.2,3.9,8), bark); q.position.set(-s*4.1,1.9,.1); g.add(q); }
    const r = M(rockGeo, Mat.rock); r.scale.set(.85,1.9,.8); r.position.y = 1.2; g.add(r); scene.add(g); g.position.z = z; items.push({ kind:'gate', z, o:g, Q, okLane:left ? -1 : 1, left:left ? Q.ok : Q.no, right:left ? Q.no : Q.ok }); }
  function refuge(z) { const g = new THREE.Group(); for (const s of [-1,1]) for (let i = 0; i < 5; i++) { const r = M(rockGeo, Mat.rock); r.scale.set(2.2+i*.7, 2.6+i*1.0, 2.1); r.position.set(s*(3.1+i*2.5), 1.6+i*.35, .3*(i%2)); r.rotation.y = i*1.7+s; g.add(r); }
    g.position.z = z; scene.add(g); items.push({ kind:'meta', z, o:g }); }

  // Espejo retrovisor
  const rt = new THREE.WebGLRenderTarget(576, 256, { type:THREE.HalfFloatType, samples:2 }), mcam = new THREE.PerspectiveCamera(46, 576/256, .1, 1500);
  const mScene = new THREE.Scene(), ocam = new THREE.OrthographicCamera(0,1,1,0,-1,1), mq = new THREE.Mesh(new THREE.PlaneGeometry(1,1), new THREE.MeshBasicMaterial({ map:rt.texture, depthTest:false }));
  { const u = mq.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1-u.getX(i)); } mScene.add(mq);

  const S = { on:false }; let rex, hum, cam, cb;
  function start(o) { ({ rex, hum, cam, cb } = o); while (items.length) drop(0); const h = o.h/1.7;
    const qs = PREGUNTAS.map((_, i) => i).sort(() => Math.random()-.5).slice(0,3);
    Object.assign(S, { on:true, state:'run', go:0, dist:0, d:17, lane:0, x:0, y:0, vy:0, slide:0, inv:0, stumble:0, ph:0, rph:0, next:46, gi:0, qs, teeth:0, right:0, hits:0, shake:0, t:0, end:0, jaw:0, asked:null, roarT:3, rx:0, muddy:0, spd:0, scale:h });
    scene.add(rex.root, hum.root); hum.root.scale.setScalar(h); hum.root.visible = true; hum.root.rotation.set(0,0,0); rex.root.rotation.set(0,0,0); chunks.forEach((c, i) => c.position.z = (i-1.6)*CL); Sfx.chase(true); Sfx.roar(.8); }
  function stop() { S.on = false; Sfx.chase(false); while (items.length) drop(0); }
  function act(k) { if (S.state !== 'run') return; if (k === 'left' && S.lane > -1) S.lane--, Sfx.slide(); if (k === 'right' && S.lane < 1) S.lane++, Sfx.slide();
    if (k === 'up' && S.y <= .01) { S.vy = 6.9; S.slide = 0; Sfx.jump(); } if (k === 'down') { if (S.y > .05) S.vy = -9; S.slide = .72; Sfx.slide(); } }
  function row(z) { const p = S.dist/META, r = Math.random(), ls = [-1,0,1].sort(() => Math.random()-.5);
    if (p > .12 && r < .17) ls.forEach(l => add('tronco', l, z)); else if (p > .2 && r < .32) ls.forEach(l => add('rama', l, z));
    else { const n = r < .62 ? 2 : 1; for (let i = 0; i < n; i++) add(['roca','tronco','rama'][Math.random()*3|0], ls[i], z); if (Math.random() < .14 && p > .1) add('barro', ls[2], z); else for (let i = 0; i < 3; i++) add('diente', ls[2], z-2.4+i*2.4); } }
  function hurt() { S.hits++; S.d -= 5; S.inv = 1.25; S.stumble = 1; S.shake = .5; S.roarT = Math.min(S.roarT, .4); Sfx.hit(); cb.flash('mal'); }

  function step(dt) {
    S.t += dt; wind.value += dt; S.go += dt; const run = S.state === 'run', near = items.find(i => i.kind === 'gate' && !i.done), asking = near && near.z < 52;
    const top = (8.6 + 2.6*S.dist/META) * (asking ? .74 : 1); S.spd = run ? Math.min(top, S.spd + dt*9) : Math.max(0, S.spd - dt*14); const mv = S.spd*dt; S.dist += mv;
    tex.offset.y += mv/8; pathTex.offset.y += mv/8; chunks.forEach(c => { c.position.z -= mv; if (c.position.z < -CL*1.75) c.position.z += CL*NC; });
    if (run) { // generar pista
      while (S.next < S.dist + 95 && S.next < META - 14) { const g = GATES[S.gi]; if (g != null && S.next > g - 53) { gate(g - S.dist, S.qs[S.gi]); S.gi++; S.next = g + 15; continue; } row(S.next - S.dist); S.next += 13.5 - 2.6*S.dist/META; }
      if (!S.meta && META - S.dist < 110) { refuge(META - S.dist); S.meta = 1; } }
    if (S.go < .1) S.meta = 0;
    // jugador
    const tx = -S.lane*LANE; S.x += (tx - S.x)*Math.min(1, dt*13); S.vy -= 18.5*dt; S.y = Math.max(0, S.y + S.vy*dt); if (!S.y) S.vy = Math.max(0, S.vy); S.slide = Math.max(0, S.slide-dt); S.inv = Math.max(0, S.inv-dt); S.stumble = Math.max(0, S.stumble-dt*1.8); S.ph = (S.ph + dt*(1.1+S.spd*.17)*(S.spd > .3)) % 1; S.muddy = Math.max(0, S.muddy-dt);
    const caught = S.state === 'lose', am = Math.min(1, S.spd/4), k = x => smooth(0,1,x);
    hum.root.position.set(S.x, S.y, 0); hum.root.rotation.y = (tx - S.x)*.22 + (S.state === 'win' ? k(S.end*1.2)*Math.PI : 0);
    hum.pose({ phase:S.ph, amp:am, run:1, jump:Math.min(1, S.y*2), slide:k(Math.min(1, S.slide*7)), stumble:caught ? k(S.end*2)*.6 : S.stumble, t:S.t, up:S.state === 'win' ? .6 : 0 });
    hum.root.visible = !(S.inv > 0 && S.inv < 1.1 && Math.sin(S.t*34) > .35);
    // choques
    for (let i = items.length-1; i >= 0; i--) { const it = items[i], z0 = it.z; it.z -= mv; it.o.position.z = it.z; if (it.o.spin) it.o.spin.rotation.y += dt*3;
      if (run && it.z < .45 && z0 > -.5 && !it.hit) { const same = it.lane != null && Math.abs(S.x + it.lane*LANE) < 1.25;
        if (it.kind === 'diente') { if (same && Math.abs(S.y) < 1.3 && Math.abs(S.x + it.lane*LANE) < 1) { it.hit = true; it.o.visible = false; S.teeth++; Sfx.pick(S.teeth); } }
        else if (it.kind === 'barro') { if (same) { it.hit = true; S.d = Math.min(24, S.d+4.5); S.muddy = 2; Sfx.good(); cb.toast('¡Barro! Disimula tu olor y el T. rex se retrasa.'); } }
        else if (it.kind === 'gate') { if (it.z < 0) { it.done = it.hit = true; const ln = S.x < -1.1 ? 1 : S.x > 1.1 ? -1 : 0, ok = ln === it.okLane; if (ok) { S.right++; S.d = Math.min(24, S.d+5); Sfx.good(); cb.flash('bien'); } else { if (!ln) hurt(); else S.d -= 3.5; Sfx.bad(); } cb.answer(ok, it.Q); } }
        else if (it.lane != null && it.z > -.25 && Math.abs(S.x + it.lane*LANE) < .9 && !S.inv && ((it.kind === 'tronco' && S.y < .5) || (it.kind === 'rama' && S.slide <= .02) || (it.kind === 'roca' && S.y < 1.3))) { it.hit = true; hurt(); } }
      if (run && it.kind === 'meta' && it.z < -1.6 && !it.hit) { it.hit = true; finish('win'); }
      if (it.z < -26 && it.kind !== 'meta') drop(i); }
    if (S.asked !== (asking ? near : null)) { S.asked = asking ? near : null; cb.ask(S.asked); }
    // T. rex
    if (run) { S.d += (S.d < 18 ? .42 : 0)*dt; if (S.d <= 1.6) finish('lose'); } else { S.end += dt; const goal = S.state === 'win' ? 4.6 : .5; S.d += (goal - S.d)*Math.min(1, dt*2.2); }
    const rv = run ? S.spd : (S.state === 'win' ? Math.max(0, 1-S.end)*5 : 0), STR = 5.4, ramp = Math.min(1, rv/4); S.rph = (S.rph + rv/STR*dt) % 1; S.rx += ((S.state === 'win' ? 0 : S.x*.75) - S.rx)*Math.min(1, dt*2.2);
    S.roarT -= dt; if (S.roarT < 0) { S.roarT = 5+Math.random()*4; S.jt = 1.6; Sfx.roar(Math.min(1, .35+5/S.d)); } S.jt = Math.max(0, (S.jt||0)-dt); if (S.state === 'win' && S.end > 1.1 && !S.wr) { S.wr = 1; S.jt = 2.1; Sfx.roar(1); S.shake = .5; } if (S.go < .1) S.wr = 0;
    const jw = Math.max(S.jt > 0 ? k(Math.min(1, S.jt*3))*.55 : .1, S.d < 7 && run ? .25+Math.abs(Math.sin(S.t*5))*.25 : 0), low = smooth(12, 3, S.d);
    rex.root.position.set(S.rx, 0, -(S.d+5.35)); rex.root.rotation.y = (S.x - S.rx)*.05;
    const { swing } = rex.pose({ phase:S.rph, stride:STR*ramp, amp:ramp, run:ramp, jaw:caught ? .12 : jw, lean:.05+low*.07, nod:caught ? .5+k(S.end)*.35 : low*.38 - (S.wr ? .15 : 0), look:Math.max(-.6, Math.min(.6, (S.x-S.rx)*.25)), t:S.t, sway:Math.sin(S.t*2)*.3 });
    swing.forEach((s, i) => { if (S.sw && S.sw[i] && !s && rv > 1) { const v = Math.min(1, 6/(S.d+3)); Sfx.step(v); S.shake = Math.max(S.shake, v*.22); } }); S.sw = swing;
    // cámara
    S.shake = Math.max(0, S.shake - dt*1.3); const c = smooth(10.5, 5, S.d), asp = cam.aspect, wide = asp < 1 ? 1.25 : 1, sh = () => (Math.random()-.5)*S.shake*.5; let P, T;
    if (S.state === 'win') { P = [2.6,1.3,7.6]; T = [0,2.5,-3]; } else if (caught) { P = [asp < 1 ? -9 : -6.6,1.9,3.6]; T = [0,1.7,-2.2]; }
    else { P = [S.x*.45, mix(4.1,8.4,c)*wide, mix(-7.4,-14.5,c)*wide]; T = [S.x*.55, 1.1, mix(7.5,2,c)]; if (S.go < 2.2) { const q = k(Math.max(0, (S.go-1.1)/1.1)); P = [mix(4.2,P[0],q), mix(1.7,P[1],q), mix(6.5,P[2],q)]; const T0 = [0,2.4,-9]; T = T.map((v, i) => mix(T0[i], v, q)); if (q > 0 && q < 1) P[0] = mix(4.2, P[0], q) + Math.sin(q*Math.PI)*6; } }
    if (!run) { S.cp = S.cp || cam.position.toArray(); S.ct = S.ct || S.lt; const q = k(Math.min(1, S.end/.9)); P = P.map((v, i) => mix(S.cp[i], v, q)); T = T.map((v, i) => mix(S.ct[i], v, q)); if (S.state === 'win' && q < 1) P[0] += Math.sin(q*Math.PI)*1.2; } else { S.cp = S.ct = null; }
    S.lt = T; cam.position.set(P[0]+sh(), P[1]+sh(), P[2]); cam.lookAt(T[0]+sh(), T[1]+sh(), T[2]); const fov = asp < 1 ? 64 : 52; if (cam.fov !== fov) { cam.fov = fov; } { const q = run ? 0 : k(Math.min(1, S.end/.9)), w = innerWidth, h = innerHeight; cam.setViewOffset(w, h, asp < 1 ? 0 : .17*w*q, asp < 1 ? .2*h*q : 0, w, h); }
    env.focus(new THREE.Vector3(0,0,run ? 6 : -4)); cb.hud(S, META);
    if (!run && S.end > 2.6 && !S.done) { S.done = 1; cb.end(S.state === 'win', S); } if (S.go < .1) S.done = 0;
  }
  function finish(st) { S.state = st; S.end = 0; S.cp = null; Sfx.chase(false); cb.ask(null); S.asked = null; if (st === 'win') Sfx.good(); else { Sfx.roar(1); Sfx.bad(); } }
  let fr = 0;
  function render(w, h, rect) { const showM = S.state === 'run' && rect && S.go > 2;
    if (showM && fr++ % 2 === 0) { const v = hum.root.visible; hum.root.visible = false; mcam.position.set(S.x*.6, 2.1, -.4); mcam.lookAt(S.rx*.8, 2.5, -14); renderer.setRenderTarget(rt); renderer.shadowMap.autoUpdate = false; renderer.render(scene, mcam); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = true; hum.root.visible = v; }
    renderer.render(scene, cam);
    if (showM) { renderer.autoClear = false; renderer.setViewport(rect.x, h-rect.y-rect.h, rect.w, rect.h); renderer.setScissor(rect.x, h-rect.y-rect.h, rect.w, rect.h); renderer.setScissorTest(true); mq.position.set(.5,.5,0); renderer.render(mScene, ocam); renderer.setScissorTest(false); renderer.setViewport(0,0,w,h); renderer.autoClear = true; } }
  return { scene, S, items, start, stop, act, step, render };
}
