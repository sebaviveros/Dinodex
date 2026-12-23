// Flujo del juego: título, exploración, ficha, minijuego y resultado.
(async () => {
  const $ = id => document.getElementById(id), num = (n, d = 1) => n.toFixed(d).replace('.', ','), touch = matchMedia('(pointer:coarse)').matches;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, META = 600;
  const store = { get() { try { return JSON.parse(localStorage.getItem('dinodex') || '{}'); } catch (e) { return {}; } }, set() { try { localStorage.setItem('dinodex', JSON.stringify(save)); } catch (e) {} } };
  const save = Object.assign({ alt:1.4, pistas:[], ficha:false, estrellas:0, mejor:0 }, store.get());
  const tick = () => new Promise(r => setTimeout(r, 30)); await tick();
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas:$('c'), antialias:true, powerPreference:'high-performance' }); }
  catch (e) { document.querySelector('.solo-carga').textContent = 'Este navegador no puede mostrar gráficos 3D. Prueba con otro o activa la aceleración por hardware.'; return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const cam = new THREE.PerspectiveCamera(50, 1, .12, 1500);
  let W, H, ratio = Math.min(devicePixelRatio, touch ? 1.5 : 2);
  const resize = () => { W = innerWidth; H = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); cam.aspect = W/H; cam.updateProjectionMatrix(); };
  resize(); addEventListener('resize', resize);
  const rex = makeRex(); await tick(); const hum = makeHuman(); await tick(); const world = makeWorld(); await tick();
  const run = makeRun(renderer); try { await Promise.race([document.fonts.load('40px "Lilita One"'), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}

  let state = 'carga'; const go = s => { state = s; document.body.dataset.s = s; $('c').style.cursor = ''; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), v3 = V(), clampA = a => Math.atan2(Math.sin(a), Math.cos(a));
  const R = { x:0, z:0, yaw:-.5, ph:0, spd:0, mode:'idle', time:5, goal:[10,8], look:0, nod:0, jaw:0, sway:0, side:1 };
  const P = { x:0, z:0, yaw:0, ph:0, spd:0, h:save.alt, up:0 };
  const C = { yaw:0, pitch:.12, first:false, shake:0, pos:V(), tgt:V() };
  let time = 0, toastT = 0;
  const toast = (t, s = 5) => { $('aviso').textContent = t; $('aviso').classList.add('on'); toastT = s; };
  const fadeToast = dt => { if (toastT > 0 && (toastT -= dt) <= 0) $('aviso').classList.remove('on'); };
  const flash = k => { const v = $('velo'); v.className = ''; void v.offsetWidth; if (!calm || k === 'corte') v.className = k; };
  // Punto en el mundo relativo al T. rex: adelante, al lado, altura
  const around = (f, q, h) => { const s = Math.sin(R.yaw), c = Math.cos(R.yaw); return V(R.x+s*f+c*q, height(R.x,R.z)+h, R.z+c*f-s*q); };
  const place = (f, q) => { const p = around(f, q, 0); P.x = p.x; P.z = p.z; P.spd = 0; };
  const faceRex = pitch => { C.yaw = P.yaw = Math.atan2(R.x-P.x, R.z-P.z); C.pitch = pitch; C.snap = true; };

  // Regla de escala (se muestra junto a la ficha)
  const ruler = new THREE.Group(); { const [y, w, r] = ['#ffd23f','#fff8e6','#e8481a'].map(color => new THREE.MeshBasicMaterial({ color, fog:false }));
    const bx = (a, b, c, m, x, yy, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a,b,c), m); o.position.set(x,yy,z); ruler.add(o); };
    for (let i = 0; i < REX.largo; i++) { const l = Math.min(1, REX.largo-i); bx(.06,.06,l,i%2 ? w : y,1.9,.06,-7.05+i+l/2); }
    for (let i = 0; i < 4; i++) { const l = Math.min(1, REX.cadera-i); bx(.08,l,.08,i%2 ? w : r,1.9,i+l/2,-7.05); } }
  ruler.visible = false; rex.root.add(ruler);

  // Pistas escondidas en el claro
  const PISTAS = [
    { id:'huella', at:[17,-13], t:'¡Encontraste una huella! En Nuevo México hay una de 86 cm, probablemente de un T. rex. Tu pie cabe adentro varias veces.',
      o() { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color:'#3d2f1e', roughness:1 }); for (const [x,y,a,b,r] of [[0,.12,.17,.2,0],[0,-.26,.075,.25,0],[-.19,-.17,.07,.23,.5],[.19,-.17,.07,.23,-.5]]) { const q = new THREE.Mesh(new THREE.CircleGeometry(1,24), m); q.scale.set(a,b,1); q.rotation.set(-Math.PI/2,0,r); q.position.set(x,.05,y); q.receiveShadow = true; g.add(q); } return g; } },
    { id:'diente', at:[-21,9], t:'¡Un diente! Los más grandes medían unos 30 cm contando la raíz. Se le caían y le crecían otros nuevos.',
      o() { const g = new THREE.ConeGeometry(.055,.3,12,10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i)+.15)/.3; p.setX(i, p.getX(i)*1.4+t*t*.09); } g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color:'#efe0b8', roughness:.35 })); m.rotation.z = 1.25; m.position.y = .11; m.castShadow = true; return m; } },
    { id:'caca', at:[-6,27], t:'¡Caca de dinosaurio! Una enorme, de un tiranosáurido y ya hecha piedra, tenía entre 30 y 50% de trozos de hueso. Así sabemos que trituraban a sus presas.',
      o() { const g = Sculpt.build({ prims:[{a:[-.2,.07,0],b:[.2,.08,.03],r1:.09,r2:.1,k:.06,bone:0},{a:[-.1,.16,.02],b:[.12,.18,-.01],r1:.08,r2:.07,k:.05,bone:0},{a:[0,.25,0],b:[.03,.31,0],r1:.05,r2:.015,k:.05,bone:0}], lo:[-.4,-.05,-.2], hi:[.4,.42,.25], step:.018, color:(c, p, x, y, z) => c.set(Noise(x*22, y*30+z*20) > .66 ? '#d9cba6' : '#59412a') }); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.8 })); m.castShadow = true; return m; } } ];
  { const ringG = new THREE.RingGeometry(.75,.9,40).rotateX(-Math.PI/2), beamG = new THREE.CylinderGeometry(.75,.75,5,28,1,true).translate(0,2.5,0);
    const beamT = canvasTex(4, 64, (g, w, h) => { const l = g.createLinearGradient(0,0,0,h); l.addColorStop(0,'#ffd23f00'); l.addColorStop(1,'#ffd23f88'); g.fillStyle = l; g.fillRect(0,0,w,h); });
    for (const c of PISTAS) { const g = new THREE.Group(); c.m = new THREE.Group(); c.m.position.y = .06; c.m.add(new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color:'#ffd23f', transparent:true, opacity:.9 })), new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ map:beamT, transparent:true, side:THREE.DoubleSide, depthWrite:false }))); g.add(c.o(), c.m); g.position.set(c.at[0], height(...c.at)+.02, c.at[1]); world.scene.add(g); } }
  const dex = () => { const n = save.pistas.length; $('dx1').textContent = `Pistas ${n} de 3`; $('dx1').className = n > 2 ? 'ok' : ''; $('dx2').className = save.ficha ? 'ok' : ''; $('dx3').className = save.estrellas ? 'ok' : ''; $('dx3').textContent = save.estrellas ? `Escape: ${save.estrellas} de 3 estrellas` : 'Escape'; PISTAS.forEach(c => c.m.visible = !save.pistas.includes(c.id)); };

  // Etiquetas flotantes sobre el mundo 3D
  const tags = {}, tag = (id, txt, pos, cls = '') => { let t = tags[id]; if (!t) { t = tags[id] = document.createElement('span'); $('labels').append(t); } t.className = cls; if (t.textContent !== txt) t.textContent = txt; t.used = true; v3.copy(pos).project(cam); const on = v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1; t.style.display = on ? '' : 'none'; if (on) t.style.transform = `translate(${(v3.x*.5+.5)*W}px,${(-v3.y*.5+.5)*H}px) translate(-50%,-50%)`; };

  // Textos que dependen de la estatura
  const setH = h => { P.h = save.alt = h; $('altv').textContent = num(h,2)+' m'; hum.root.scale.setScalar(h/1.7);
    $('comp').textContent = `Harían falta ${num(REX.cadera/h)} como tú, uno sobre otro, para llegar a su cadera.`;
    $('tu').textContent = `Es tan largo como ${num(REX.largo/h)} personas de tu porte acostadas en fila.${h < 1.95 ? ' ¡Y tú no le llegas ni a la rodilla!' : ''}`; };
  $('datos').innerHTML = [['Largo','12,3 m'],['Alto a la cadera','3,8 m'],['Peso','5,4 a 9 toneladas'],['Comida','Carne y huesos'],['Época','Hace 69 a 66 millones de años'],['Lugar','Oeste de Norteamérica']].map(([a,b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('poderes').innerHTML = [['Mordida','de las más fuertes que ha tenido un animal terrestre: hasta 57.000 newtons.'],['Olfato','el mejor entre 21 dinosaurios estudiados. Olía comida desde lejos.'],['Vista','calculaba distancias mejor que un halcón. Quedarse quieto no te salvaría.'],['Brazos','de apenas 1 metro y con dos dedos.'],['Velocidad','paseaba a unos 4,6 km/h. Con tanto peso, es probable que no pudiera correr, solo caminar muy rápido.']].map(([a,b]) => `<li><b>${a}:</b> ${b}</li>`).join('');

  // Controles
  const key = {}, KM = { arrowleft:'left', a:'left', arrowright:'right', d:'right', arrowup:'up', w:'up', ' ':'up', arrowdown:'down', s:'down' };
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (e.ctrlKey || e.metaKey || e.altKey || e.target.type === 'range') return; if (KM[k] && !(k === ' ' && e.target.tagName === 'BUTTON') && state !== 'ficha') e.preventDefault(); key[k] = true;
    if (state === 'carrera' && !e.repeat && KM[k]) run.act(KM[k]); else if (state === 'mundo' && k === 'e') openCard(); else if (state === 'mundo' && k === 'v') $('ojos').click(); else if (state === 'ficha' && k === 'escape') closeCard(); });
  addEventListener('keyup', e => key[e.key.toLowerCase()] = false); addEventListener('blur', () => { for (const k in key) key[k] = false; });
  const ptr = {}; let joy = null; const cv = $('c');
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} const p = ptr[e.pointerId] = { x:e.clientX, y:e.clientY, x0:e.clientX, y0:e.clientY, t:performance.now(), d:0 };
    if (state === 'mundo' && e.pointerType !== 'mouse' && e.clientX < W*.45 && !joy) { joy = p; p.joy = true; p.vx = p.vy = 0; const j = $('palanca'); j.style.cssText = `display:block;left:${p.x0}px;top:${p.y0}px`; j.firstChild.style.transform = ''; } });
  cv.addEventListener('pointermove', e => { const p = ptr[e.pointerId]; if (!p) { if (state === 'mundo' && e.pointerType === 'mouse') cv.style.cursor = pick(e.clientX, e.clientY) ? 'pointer' : 'grab'; return; }
    const dx = e.clientX-p.x, dy = e.clientY-p.y; p.x = e.clientX; p.y = e.clientY; p.d += Math.abs(dx)+Math.abs(dy); const X = p.x-p.x0, Y = p.y-p.y0;
    if (state === 'carrera' && !p.used && Math.max(Math.abs(X),Math.abs(Y)) > 28) { p.used = true; run.act(Math.abs(X) > Math.abs(Y) ? (X > 0 ? 'right' : 'left') : (Y > 0 ? 'down' : 'up')); }
    if (state === 'mundo') { if (p.joy) { const m = Math.min(1, 50/(Math.hypot(X,Y)||1)); p.vx = X*m/50; p.vy = Y*m/50; $('palanca').firstChild.style.transform = `translate(${X*m}px,${Y*m}px)`; } else { C.yaw -= dx*.0052; C.pitch = Math.max(-.75, Math.min(.95, C.pitch + dy*.004)); } } });
  const lift = (e, click) => { const p = ptr[e.pointerId]; if (!p) return; delete ptr[e.pointerId]; if (p.joy) { joy = null; $('palanca').style.display = 'none'; } if (click && state === 'mundo' && p.d < 9 && performance.now()-p.t < 500 && pick(e.clientX, e.clientY)) openCard(); };
  cv.addEventListener('pointerup', e => lift(e, true)); cv.addEventListener('pointercancel', e => lift(e, false));
  const ray = new THREE.Raycaster(), m2 = new THREE.Vector2(), RAD = [1.05,1,.75,.65,.75,.5,.9,.7,.5,.4,.3,.3,.3,.3,.9,.9,.5,.5,.45,.45,.45,.45];
  const pick = (x, y) => { m2.set(x/W*2-1, -y/H*2+1); ray.setFromCamera(m2, cam); return rex.bones.some((b, i) => ray.ray.distanceSqToPoint(b.getWorldPosition(v3)) < RAD[i]**2); };
  const dRex = () => Math.hypot(P.x-R.x, P.z-R.z);

  function openCard() { if (state !== 'mundo') return; if (dRex() > 26) return toast('Está muy lejos. Acércate más para estudiarlo.', 3);
    go('ficha'); save.ficha = true; store.set(); dex(); C.first = false; $('ojos').textContent = 'Mis ojos';
    R.side = Math.sign((P.x-R.x)*Math.cos(R.yaw) - (P.z-R.z)*Math.sin(R.yaw)) || 1; ruler.scale.x = R.side; ruler.visible = true; place(2.7, R.side*2.1); P.yaw = R.yaw + R.side*Math.PI/2; R.mode = 'idle'; Sfx.snort(1); flash('corte'); document.querySelector('.cuerpo').scrollTop = 0; }
  function closeCard() { go('mundo'); ruler.visible = false; R.time = 5; place(5, R.side*6); faceRex(.05); flash('corte'); }
  function toWorld() { run.stop(); world.scene.add(rex.root, hum.root); go('mundo'); setH(P.h); R.mode = 'idle'; R.time = 4; place(8, 7); faceRex(.05); flash('corte'); dex(); }
  const cbs = { flash, toast:t => toast(t, 2.6), answer:(ok, Q) => toast((ok ? '¡Correcto! ' : `Era “${Q.ok}”. `) + Q.why, 4.2),
    ask(g) { const p = $('preg'); p.classList.toggle('on', !!g); $('espejo').classList.toggle('fuera', !!g); if (g) { p.firstChild.textContent = g.Q.q; p.querySelector('.iz').textContent = g.left; p.querySelector('.de').textContent = g.right; } },
    hud(S) { const d = Math.max(0, S.d); $('dist').textContent = `T. rex a ${Math.round(d)} m`; $('espejo').classList.toggle('peligro', d < 8); $('espejo').style.visibility = S.go > 2 && S.state === 'run' ? '' : 'hidden'; $('prog').firstChild.style.width = Math.min(100, S.dist/META*100)+'%'; $('dientes').textContent = S.teeth; $('ctrl').style.opacity = S.go < 7 ? 1 : 0; },
    end(win, S) { const st = win ? 1 + (S.right >= 2) + (S.right === 3 && S.hits <= 2) : 0, pts = S.teeth*10 + S.right*100 + (win ? 300 : 0), rec = pts > save.mejor; if (rec) save.mejor = pts; save.estrellas = Math.max(save.estrellas, st); store.set(); dex();
      $('fin').querySelector('h2').textContent = win ? '¡Escapaste!' : '¡Te alcanzó!'; $('estrellas').style.display = win ? '' : 'none'; $('estrellas').innerHTML = [0,1,2].map(i => `<svg viewBox="0 0 24 24" class="${i < st ? 'on' : ''}"><path d="M12 1.5l3.2 6.8 7.3.9-5.4 5.1 1.4 7.4L12 18l-6.5 3.7 1.4-7.4L1.5 9.2l7.3-.9z"/></svg>`).join('');
      $('fint').textContent = win ? (st === 3 ? 'Ya eres experto en T. rex. ¡Ficha completa!' : 'El T. rex no cabe en tu refugio. Para ganar 3 estrellas, acierta las 3 preguntas y choca 2 veces como máximo.') : `Te olfateó y decidió que no valías el bocado. Te faltaban ${Math.max(1, Math.round(META-S.dist))} m para el refugio.`;
      $('find').innerHTML = [['Dientes', S.teeth],['Respuestas correctas', `${S.right} de 3`],['Puntaje', pts],[rec ? '¡Nuevo récord!' : 'Tu récord', save.mejor]].map(([a,b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); go('fin'); } };
  function play() { Sfx.start(); go('carrera'); ruler.visible = false; for (const k in tags) tags[k].style.display = 'none'; $('aviso').classList.remove('on'); $('ctrl').textContent = touch ? 'Desliza a los lados para cambiar de pista, arriba para saltar y abajo para agacharte' : 'Flechas o WASD: a los lados cambias de pista, arriba saltas, abajo te agachas'; cam.clearViewOffset(); flash('corte'); run.start({ rex, hum, cam, cb:cbs, h:P.h }); document.activeElement?.blur(); }
  $('alt').value = save.alt; $('alt').oninput = e => { setH(+e.target.value); store.set(); };
  $('entrar').onclick = e => { Sfx.start(); e.target.blur(); go('mundo'); R.mode = 'idle'; R.time = 3; place(14, 9); faceRex(.06); flash('corte'); $('ayuda').textContent = touch ? 'Muévete con el pulgar izquierdo y mira con el derecho. Toca al T. rex para conocerlo.' : 'WASD o flechas para caminar, Shift para correr, arrastra para mirar. Haz clic en el T. rex.'; setTimeout(() => $('ayuda').style.opacity = 0, 14000); setTimeout(() => Sfx.roar(.5), 900); };
  $('cerrar').onclick = closeCard; $('ver').onclick = openCard; $('jugar').onclick = play; $('otra').onclick = play; $('volver').onclick = toWorld;
  $('ojos').onclick = () => { C.first = !C.first; $('ojos').textContent = C.first ? 'Verme' : 'Mis ojos'; $('ojos').blur(); C.snap = true; };
  $('son').onclick = () => { Sfx.start(); Sfx.mute(Sfx.on); $('son').textContent = 'Sonido: ' + (Sfx.on ? 'sí' : 'no'); $('son').blur(); };

  function stepRex(dt) {
    const posing = state === 'ficha' || state === 'titulo', d = dRex(); R.time -= dt;
    if (!posing && R.time < 0) { if (R.mode === 'idle' && Math.random() < .28) { R.mode = 'roar'; R.time = 2.9; Sfx.roar(Math.min(1, 14/(d+6))); } else if (R.mode === 'walk') { R.mode = 'idle'; R.time = 4+Math.random()*5; } else { R.mode = 'walk'; R.time = 14+Math.random()*14; const a = Math.random()*7, q = 8+Math.random()*18; R.goal = [Math.cos(a)*q, Math.sin(a)*q]; } }
    let want = 0, turn = 0; if (R.mode === 'walk' && !posing) { const gx = R.goal[0]-R.x, gz = R.goal[1]-R.z; turn = clampA(Math.atan2(gx,gz)-R.yaw); want = 1.28; if (Math.hypot(gx,gz) < 4) { R.mode = 'idle'; R.time = 5; } } // 1,28 m/s: su paso estimado real
    R.spd += (want-R.spd)*Math.min(1, dt*1.4); const w = Math.max(-.22, Math.min(.22, turn*.6))*(R.spd/1.28); R.yaw += w*dt; R.sway += (-w*3.2-R.sway)*Math.min(1, dt); R.x += Math.sin(R.yaw)*R.spd*dt; R.z += Math.cos(R.yaw)*R.spd*dt;
    const ST = 2.9, amp = smooth(0, 1, R.spd/1.1); R.ph = (R.ph + R.spd/ST*dt) % 1;
    const rel = clampA(Math.atan2(P.x-R.x, P.z-R.z)-R.yaw), sees = !posing && Math.abs(rel) < 2 && d < 30;
    let look = sees ? Math.max(-1.05, Math.min(1.05, rel)) : posing ? R.side*.3+Math.sin(time*.4)*.12 : Math.sin(time*.35)*.35, nod = sees ? Math.min(.6, 5/(d+5)) : .04+Math.sin(time*.5)*.06, jaw = .03+Math.max(0, Math.sin(time*.9))*.05;
    if (R.mode === 'roar' && !posing) { const u = 2.9-R.time; nod = -.3; jaw = .62*smooth(.2,.6,u)*smooth(2.7,2,u); look = look*.5+Math.sin(u*9)*.05*jaw; if (d < 30 && u > .4 && u < 2) C.shake = Math.max(C.shake, .16*(1-d/34)); }
    R.look += (look-R.look)*Math.min(1, dt*1.8); R.nod += (nod-R.nod)*Math.min(1, dt*2.5); R.jaw += (jaw-R.jaw)*Math.min(1, dt*7);
    const y = height(R.x, R.z), feet = R.feet || [0,0]; rex.root.position.set(R.x, y, R.z); rex.root.rotation.y = R.yaw;
    const ground = feet.map((f, i) => { const p = around(.2+f, i ? .52 : -.52, 0); return Math.max(-.4, Math.min(.4, height(p.x, p.z)-y)); });
    const o = rex.pose({ phase:R.ph, stride:ST*amp, amp, look:R.look, nod:R.nod, jaw:R.jaw, sway:R.sway, t:time, ground }); R.feet = o.feet;
    o.swing.forEach((q, i) => { if (R.sw && R.sw[i] && !q && R.spd > .5) { const f = Math.max(0, 1-d/40); Sfx.step(f**1.5); C.shake = Math.max(C.shake, .13*f*f); } }); R.sw = o.swing;
  }
  function stepPlayer(dt) {
    let ix = 0, iz = 0; if (state === 'mundo') { ix = !!(key.d||key.arrowright) - !!(key.a||key.arrowleft); iz = !!(key.w||key.arrowup) - !!(key.s||key.arrowdown); if (joy) { ix = joy.vx; iz = -joy.vy; } }
    const l = Math.min(1, Math.hypot(ix, iz)), want = l*((key.shift || (joy && l > .92)) ? 6.2 : 2.6); P.spd += (want-P.spd)*Math.min(1, dt*8);
    if (l > .05) P.yaw += clampA(C.yaw + Math.atan2(-ix, iz) - P.yaw)*Math.min(1, dt*11);
    P.x += Math.sin(P.yaw)*P.spd*dt; P.z += Math.cos(P.yaw)*P.spd*dt;
    const push = (x, z, r) => { const dx = P.x-x, dz = P.z-z, d = Math.hypot(dx,dz); if (d < r && d > .001) { P.x = x+dx/d*r; P.z = z+dz/d*r; } };
    if (state === 'mundo') { for (const s of world.solid) if (Math.abs(s[0]-P.x) < 4 && Math.abs(s[1]-P.z) < 4) push(s[0], s[1], s[2]+.28); [-.52,.52].forEach((q, i) => { const p = around(.45+(R.feet ? R.feet[i] : 0), q, 0); push(p.x, p.z, .75); }); const r = Math.hypot(P.x, P.z); if (r > LIMIT) { P.x *= LIMIT/r; P.z *= LIMIT/r; } }
    const rn = smooth(2.8, 5.6, P.spd); P.ph = (P.ph + P.spd*dt/((1.35+rn*1.15)*Math.max(.7, P.h/1.7))) % 1; P.up += ((state === 'mundo' && P.spd < .4 && dRex() < 12 ? .8 : 0)-P.up)*Math.min(1, dt*3);
    hum.root.position.set(P.x, height(P.x, P.z), P.z); hum.root.rotation.set(0, P.yaw, 0); hum.pose({ phase:P.ph, amp:Math.min(1, P.spd/1.6), run:rn, t:time, up:P.up }); hum.root.visible = !(C.first && state === 'mundo');
    if (state === 'mundo') for (const c of PISTAS) if (!save.pistas.includes(c.id) && Math.hypot(P.x-c.at[0], P.z-c.at[1]) < 2) { save.pistas.push(c.id); store.set(); dex(); Sfx.good(); toast(c.t, 9); }
  }
  function stepCam(dt) {
    const a = cam.aspect, w = Math.sin(time*.13)*.8; let fov = a < 1 ? 62 : 52, px = 0, py = 0;
    if (state === 'titulo') { if (a < 1) { fov = 58; C.pos.copy(around(11+w, 10, 1.7)); C.tgt.copy(around(.6, 0, 2.2)); py = -.24; } else { fov = 40; C.pos.copy(around(10.5+w, 9.5, 1.5)); C.tgt.copy(around(1.2, .4, 2.35)); px = .2; } }
    else if (state === 'ficha') { fov = 34; const free = a < 1 ? 1 : 1-Math.min(430/W, .44), D = Math.max(a < 1 ? 0 : 13, 7.4/(Math.tan(fov*Math.PI/360)*a*free)); C.pos.copy(around(-.9, R.side*(D+1), 2.5)); C.tgt.copy(around(-.9, 0, 2.15)); if (a < 1) py = -.27; else px = -(1-free)/2; }
    else { const y = height(P.x, P.z)+P.h*.93, c = Math.cos(C.pitch), dir = V(Math.sin(C.yaw)*c, Math.sin(C.pitch), Math.cos(C.yaw)*c);
      if (C.first) { fov = a < 1 ? 72 : 66; C.pos.set(P.x, y+Math.abs(Math.sin(P.ph*Math.PI*2))*.04*Math.min(1,P.spd), P.z); C.tgt.copy(C.pos).add(dir); }
      else { const lado = a < 1 ? .3 : .95, T = V(P.x, y+.15, P.z), q = T.clone().addScaledVector(dir, -(3.1+P.h*.9)); q.x -= Math.cos(C.yaw)*lado; q.z += Math.sin(C.yaw)*lado; T.x -= Math.cos(C.yaw)*lado; T.z += Math.sin(C.yaw)*lado; q.y = Math.max(q.y, height(q.x, q.z)+.3); const k = C.snap ? 1 : Math.min(1, dt*12); C.pos.lerp(q, k); C.tgt.lerp(T.addScaledVector(dir, 6), k); } }
    C.snap = false; C.shake = Math.max(0, C.shake-dt*.55); const h = calm ? 0 : C.shake; cam.position.copy(C.pos); cam.position.x += (Math.random()-.5)*h*.5; cam.position.y += (Math.random()-.5)*h; cam.lookAt(C.tgt);
    cam.fov = fov; cam.setViewOffset(W, H, -px*W, -py*H, W, H); cam.updateMatrixWorld();
  }
  function stepHud() {
    for (const k in tags) tags[k].used = false; const me = () => tag('y', `Tú: ${num(P.h,2)} m`, hum.root.position.clone().add(V(0, P.h+.34, 0)), 'y');
    if (state === 'ficha') { tag('l', '12,3 m de largo', around(-3.4, R.side*1.9, -.35), 'm'); tag('c', '3,8 m', around(-7.05, R.side*1.9, 4.15), 'm'); me(); }
    if (state === 'titulo') me();
    if (state === 'mundo') { const d = dRex(); $('brujula').firstElementChild.style.transform = `rotate(${-clampA(Math.atan2(R.x-P.x, R.z-P.z)-C.yaw)}rad)`; $('brujula').lastElementChild.textContent = `T. rex a ${Math.round(d)} m`; $('ver').classList.toggle('on', d < 16); for (const q of PISTAS) if (q.m.visible && Math.hypot(P.x-q.at[0], P.z-q.at[1]) < 30) tag(q.id, 'Pista', V(q.at[0], height(...q.at)+1.5, q.at[1])); }
    for (const k in tags) if (!tags[k].used) tags[k].style.display = 'none';
  }
  const racing = () => state === 'carrera' || state === 'fin';
  function step(dt) { time += dt; fadeToast(dt); if (racing()) return run.step(dt);
    wind.value += dt; if (state === 'titulo') { place(3.6, 1.9); P.yaw = R.yaw+.75; } stepRex(dt); stepPlayer(dt); stepCam(dt);
    world.env.focus(state === 'mundo' ? hum.root.position : rex.root.position); PISTAS.forEach(c => c.m.children[0].scale.setScalar(1+Math.sin(time*3)*.08)); stepHud(); }
  function draw() { if (racing()) { const r = $('espejo').getBoundingClientRect(); run.render(W, H, $('espejo').classList.contains('fuera') ? null : { x:r.x+6, y:r.y+6, w:r.width-12, h:r.height-12 }); } else renderer.render(world.scene, cam); }

  setH(save.alt); dex(); world.scene.add(rex.root, hum.root); go('titulo');
  // Calidad adaptable: baja la resolución si el equipo no da abasto
  let last = 0, slow = 0, frames = 0;
  function loop(t) { requestAnimationFrame(loop); const raw = (t-last)/1000; last = t; if (raw > 2) return; step(Math.min(.05, raw)); draw(); if (++frames > 40) { slow = Math.max(0, slow + (raw > 1/38 ? 1 : -1)); if (slow > 45 && ratio > .7) { ratio *= .8; slow = 0; resize(); } } }
  if (location.hash === '#prueba') window.juego = { step, draw, run, R, P, C, get state() { return state; }, openCard, closeCard }; else requestAnimationFrame(loop);
})();
