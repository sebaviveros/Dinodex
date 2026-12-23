// Tyrannosaurus rex adulto a escala real: 12,3 m de largo y unos 3,8 m a la cadera (basado en "Sue").
const REX = { largo: 12.3, cadera: 3.8 };
const B = { pelvis:0, chest:1, neck1:2, neck2:3, head:4, jaw:5, tail1:6, tail2:7, tail3:8, tail4:9, armU:10, armF:12, thigh:14, shin:16, meta:18, toe:20 };
const LEG = { hip:[.46,3.02,.02], knee:[.6,2.0,.72], ankle:[.52,.95,-.12], foot:[.52,.19,.2] };

function makeRex() {
  const P = [], up = (a, b, r1, r2, o) => P.push({ a, b, r1, r2, ...o });
  // Tronco y cola
  const spine = [
    [-7.05,3.02,.03,1,'tail4'],[-6.2,2.98,.11,1,'tail4'],[-5,2.98,.2,.95,'tail3'],[-3.8,3.0,.32,.88,'tail3'],[-2.7,3.03,.46,.82,'tail2'],
    [-1.6,3.08,.62,.78,'tail1'],[-.5,3.08,.75,.76,'pelvis'],[.4,2.98,.82,.78,'pelvis'],[1.2,2.9,.88,.8,'chest'],[1.95,2.98,.76,.78,'chest'],
    [2.5,3.25,.6,.74,'neck1'],[3.0,3.62,.49,.74,'neck1'],[3.45,3.98,.43,.78,'neck2'],[3.8,4.16,.38,.86,'head']];
  for (let i = 0; i < spine.length - 1; i++) {
    const s = spine[i], t = spine[i+1];
    up([0,s[1],s[0]], [0,t[1],t[0]], s[2], t[2], { sx:(s[3]+t[3])/2, k:.1, bone:B[t[0] <= -.5 ? s[4] : t[4]], col:'piel' });
  }
  // Cráneo: ancho atrás, hocico angosto, cejas marcadas
  const top = { cut:{ y:3.965, up:1 }, bone:B.head, col:'cabeza' };
  up([0,4.22,3.85],[0,4.22,4.3], .37,.31, { ...top, k:.12, sx:1.02 });
  up([0,4.19,4.3],[0,4.1,4.96], .29,.165, { ...top, k:.12, sx:.86 });
  up([0,4.4,4.35],[0,4.24,4.95], .075,.05, { ...top, k:.1, sx:1.3 });
  for (const s of [-1, 1]) {
    up([s*.23,4.5,4.15],[s*.2,4.47,4.42], .075,.05, { ...top, k:.06 });
    up([s*.28,4.16,3.95],[s*.23,4.08,4.35], .15,.09, { ...top, k:.1 });
    up([s*.17,4.06,4.4],[s*.09,4.03,5.0], .075,.07, { ...top, k:.06 });
    // Brazos: cortos (cerca de 1 m) y con dos dedos
    const i = s < 0 ? 0 : 1;
    up([s*.5,2.68,2.0],[s*.6,2.32,1.86], .17,.1, { k:.12, bone:B.armU+i, col:'piel' });
    up([s*.6,2.32,1.86],[s*.55,2.16,2.2], .09,.055, { k:.05, bone:B.armF+i, col:'piel' });
    for (const f of [-.045,.045]) {
      up([s*.55+f,2.15,2.22],[s*.55+f,2.05,2.36], .035,.028, { k:.03, bone:B.armF+i, col:'piel' });
      up([s*.55+f,2.05,2.36],[s*.55+f,1.95,2.38], .024,.006, { k:.01, bone:B.armF+i, col:'garra' });
    }
    // Piernas
    const m = v => [v[0]*s, v[1], v[2]], { hip, knee, ankle, foot } = LEG;
    up(m([.4,2.98,-.02]), m([.58,2.1,.6]), .8,.38, { sx:.6, k:.2, bone:B.thigh+i, col:'piel' });
    up(m([.36,2.75,-.45]), m([.55,2.0,.1]), .5,.25, { sx:.6, k:.2, bone:B.thigh+i, col:'piel' });
    up(m(knee), m(ankle), .31,.14, { sx:.85, k:.14, bone:B.shin+i, col:'pata' });
    up(m([.58,1.85,.42]), m([.54,1.3,.08]), .3,.17, { sx:.85, k:.12, bone:B.shin+i, col:'pata' });
    up(m(ankle), m(foot), .135,.13, { k:.06, bone:B.meta+i, col:'pata' });
    for (const [tx, tz] of [[-.3,.72],[0,.9],[.3,.72]]) {
      const x = foot[0]+tx, z = foot[2]+tz;
      up(m([foot[0]+tx*.25,.17,foot[2]]), m([x,.09,z]), .14,.085, { k:.07, bone:B.toe+i, col:'pata' });
      up(m([x,.1,z]), m([x+tx*.22,.035,z+.24]), .065,.012, { k:.015, bone:B.toe+i, col:'garra' });
    }
    up(m([foot[0]-.1,.3,foot[2]-.14]), m([foot[0]-.16,.2,foot[2]-.28]), .05,.015, { k:.03, bone:B.meta+i, col:'garra' });
  }
  const base = new THREE.Color('#7d6440'), back = new THREE.Color('#3b3322'), belly = new THREE.Color('#c9ae7c'),
        claw = new THREE.Color('#1e1a16'), rust = new THREE.Color('#8f4426'), mouth = new THREE.Color('#a8474a');
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x-a)/(b-a))); return x*x*(3-2*x); };
  const skin = (c, p, x, y, z, nx, ny, nz) => {
    if (p.col === 'garra') return c.copy(claw);
    const n = Math.sin(z*2.1+Math.sin(y*3+z)*1.2)*.5 + Math.sin(z*4.7+y*2.3+Math.abs(x)*4)*.3;
    c.copy(base).lerp(belly, ss(.1, -.75, ny));
    c.lerp(back, ss(-.15, .75, ny + n*.35) * .8);
    if (p.col === 'piel') c.lerp(back, ss(.35, .7, Math.sin(z*3.4+Math.sin(y*2.5)*.8)) * ss(-.35, .25, ny) * .55);
    if (p.col === 'pata') c.lerp(back, ss(1.3, .3, y) * .6);
    if (p.col === 'cabeza') {
      c.lerp(rust, ss(4.36, 4.6, y) * .5);
      if (ny < -.7 && y < 4.02) c.copy(mouth);
      const d = Math.hypot(y-4.35, z-4.3); if (Math.abs(x) > .12) c.lerp(back, ss(.17, .07, d) * .85);
      if (Math.hypot(Math.abs(x)-.09, (y-4.2)*1.3, z-5.05) < .045) c.copy(claw);
    }
    return c;
  };
  const geo = Sculpt.build({ prims:P, lo:[-1.15,-.06,-7.35], hi:[1.15,4.75,5.25], step:.043, color:skin, soft:.09 });

  const mat = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.78 });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rest; varying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = rest;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRest;
      vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.103,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
      float escamas(vec3 p){ vec3 i=floor(p),f=fract(p); float a=9.,b=9.;
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z),r=g+h3(i+g)-f; float d=dot(r,r); if(d<a){b=a;a=d;}else if(d<b)b=d; }
        return smoothstep(.0,.35,sqrt(b)-sqrt(a)); }
      float gE;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float cerca = 1. - smoothstep(5., 17., length(vViewPosition));
        gE = cerca > 0. ? mix(escamas(vRest*13.), escamas(vRest*26.), .2) : .8;
        diffuseColor.rgb *= mix(.93, mix(.62, 1.12, gE), cerca);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float H = gE*.011*cerca + .02*sin(vRest.z*9.+sin(vRest.y*7.)*1.5)*sin(vRest.y*11.+vRest.x*8.)*.5;
          vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), R1=cross(sy,normal), R2=cross(normal,sx); float det=dot(sx,R1);
          vec3 gr=sign(det)*(dFdx(H)*R1+dFdy(H)*R2); normal=normalize(abs(det)*normal-gr); }`);
  };

  const defs = [];
  const def = (i, p, parent) => defs[i] = { p, parent };
  def(B.pelvis,[0,3.05,0]); def(B.chest,[0,3.0,.7],B.pelvis); def(B.neck1,[0,3.15,2.25],B.chest); def(B.neck2,[0,3.72,3.12],B.neck1);
  def(B.head,[0,4.15,3.68],B.neck2); def(B.jaw,[0,4.0,3.88],B.head);
  def(B.tail1,[0,3.08,-1.1],B.pelvis); def(B.tail2,[0,3.05,-2.2],B.tail1); def(B.tail3,[0,3.0,-3.7],B.tail2); def(B.tail4,[0,2.98,-5.4],B.tail3);
  [-1,1].forEach((s, i) => {
    def(B.armU+i,[s*.5,2.68,2.0],B.chest); def(B.armF+i,[s*.6,2.32,1.86],B.armU+i);
    const m = v => [v[0]*s, v[1], v[2]];
    def(B.thigh+i, m(LEG.hip)); def(B.shin+i, m(LEG.knee)); def(B.meta+i, m(LEG.ankle)); def(B.toe+i, m(LEG.foot));
  });
  const { root, mesh, bones } = Sculpt.rig(geo, mat, defs);

  // Mandíbula: pieza rígida unida a su hueso
  const at = (bone, obj) => { const g = new THREE.Group(), p = defs[bone].p; g.position.set(-p[0], -p[1], -p[2]); g.add(obj); bones[bone].add(g); return obj; };
  const J = [], cut = { y:3.965, up:-1 };
  J.push({ a:[0,3.98,3.88], b:[0,3.95,4.4], r1:.27, r2:.23, sx:1.02, k:.08, bone:0, col:'cabeza', cut });
  J.push({ a:[0,3.95,4.4], b:[0,3.955,4.93], r1:.21, r2:.125, sx:.95, k:.1, bone:0, col:'cabeza', cut });
  const jaw = new THREE.Mesh(Sculpt.build({ prims:J, lo:[-.4,3.55,3.5], hi:[.4,4.05,5.2], step:.03, soft:1,
    color:(c, p, x, y, z, nx, ny) => ny > .7 ? c.copy(mouth) : skin(c, { col:'mand' }, x, y, z, nx, Math.min(ny, -.1), 0) }), mat);
  jaw.castShadow = true; at(B.jaw, jaw);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshStandardMaterial({ color:'#c25a5e', roughness:.35 }));
  tongue.scale.set(.1,.035,.42); tongue.position.set(0,3.98,4.42); at(B.jaw, tongue);

  // Dientes: con la boca cerrada quedan cubiertos
  const tm = new THREE.MeshStandardMaterial({ color:'#efe3c4', roughness:.35 }), tg = new THREE.ConeGeometry(.024, 1, 7);
  const row = (bone, dir, y, w) => {
    const im = new THREE.InstancedMesh(tg, tm, 26), o = new THREE.Object3D(); let n = 0;
    for (const s of [-1,1]) for (let i = 0; i < 13; i++) {
      const t = i/12, z = 4.1 + t*.93, len = (.09 + .085*Math.sin((t*.75+.25)*Math.PI)) * (i%2 ? .8 : 1) * (t > .88 ? .6 : 1);
      const x = s * (t > .88 ? w(.88) * (1-(t-.88)/.16) : w(t));
      o.position.set(x, y + dir*len*.42, z); o.scale.set(1,len,1.35); o.rotation.set(dir < 0 ? Math.PI-.12 : .12, 0, 0); o.updateMatrix(); im.setMatrixAt(n++, o.matrix);
    }
    im.frustumCulled = false; at(bone, im);
  };
  row(B.head, -1, 3.98, t => .2 - t*.115); row(B.jaw, 1, 3.95, t => .17 - t*.1);

  // Ojos
  const eyeTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#2a1608'; g.fillRect(0,0,128,64); const r = g.createRadialGradient(64,32,4,64,32,19); r.addColorStop(0,'#ffcf3a'); r.addColorStop(.7,'#e08a12'); r.addColorStop(1,'#4a2408');
    g.fillStyle = r; g.beginPath(); g.arc(64,32,19,0,7); g.fill(); g.fillStyle = '#060403'; g.beginPath(); g.arc(64,32,8,0,7); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const f = Sculpt.field(P), em = new THREE.MeshStandardMaterial({ map:eyeTex, roughness:.08 });
  for (const s of [-1,1]) {
    let x = .5; while (x > 0 && f(s*x, 4.36, 4.31) > 0) x -= .005;
    const e = new THREE.Mesh(new THREE.SphereGeometry(.058, 20, 14), em);
    e.position.set(s*(x-.022), 4.36, 4.31); e.rotation.y = s > 0 ? -.35 : Math.PI + .35; at(B.head, e);
  }

  // Pose. s: {phase, stride, amp, look, nod, jaw, sway, lean, t, ground}
  const ang = (y, z) => Math.atan2(z, y), len = (a, b) => Math.hypot(a[1]-b[1], a[2]-b[2]);
  const L1 = len(LEG.hip, LEG.knee), L2 = len(LEG.knee, LEG.ankle), L3 = len(LEG.ankle, LEG.foot);
  const A1 = ang(LEG.knee[1]-LEG.hip[1], LEG.knee[2]-LEG.hip[2]), A2 = ang(LEG.ankle[1]-LEG.knee[1], LEG.ankle[2]-LEG.knee[2]), A3 = ang(LEG.ankle[1]-LEG.foot[1], LEG.ankle[2]-LEG.foot[2]);
  const lerp = (a, b, t) => a + (b-a)*t;
  function pose(s) {
    const { phase = 0, stride = 0, amp = 0, look = 0, nod = 0, jaw = 0, sway = 0, lean = 0, t = 0, run = 0 } = s, tau = Math.PI*2;
    const br = Math.sin(t*1.3), bob = -.05*amp + Math.cos(phase*tau*2 + .6)*.055*amp*(1+run), roll = Math.sin(phase*tau)*.035*amp;
    const drop = run*.16;
    const b = bones, pel = b[B.pelvis]; pel.position.y = pel.rest.y + bob - drop; pel.rotation.set(lean, Math.sin(phase*tau)*.05*amp, roll);
    b[B.chest].rotation.set(br*.008, -Math.sin(phase*tau)*.06*amp + look*.12, -roll); b[B.chest].scale.setScalar(1 + br*.007);
    b[B.neck1].rotation.set(nod*.35 + br*.012 - Math.cos(phase*tau*2)*.02*amp, look*.3, 0);
    b[B.neck2].rotation.set(nod*.3, look*.35, 0);
    b[B.head].rotation.set(nod*.35 - lean*.8 + Math.cos(phase*tau*2)*.025*amp, look*.35, look*-.12);
    b[B.jaw].rotation.x = jaw;
    for (let i = 0; i < 4; i++) b[B.tail1+i].rotation.set(-lean*.5*(i ? .2 : 1) + Math.sin(t*.7 - i*.7)*.015, sway*.16 + Math.sin(t*.8 - i*.8)*.045 + Math.sin(phase*tau - i*.75)*.06*amp, 0);
    const swing = [], feet = [];
    for (let i = 0; i < 2; i++) {
      const p = (phase + i*.5) % 1, duty = lerp(.62, .52, run), S = stride*duty;
      let z, y = 0, heel, curl = 0;
      if (p < duty) { const u = p/duty; z = S*(.5-u); heel = Math.max(0, u-.55)*1.15*amp; }
      else { const u = (p-duty)/(1-duty), e = u*u*(3-2*u); z = S*(-.5+e); y = Math.sin(u*Math.PI)*(.34+run*.25)*amp; heel = (.52*Math.cos(u*Math.PI*.5) + Math.sin(u*Math.PI)*.5)*amp; curl = Math.sin(u*Math.PI)*.75*amp - (u > .75 ? (u-.75)*1.0*amp : 0); }
      swing[i] = p >= duty; feet[i] = z;
      const g = s.ground ? s.ground[i] : 0, f = [0, LEG.foot[1]+y+g, LEG.foot[2]+z], ma = A3 + heel;
      const an = [f[1] + Math.cos(ma)*L3, f[2] + Math.sin(ma)*L3], sd = i ? 1 : -1;
      const hy = LEG.hip[1] + bob - drop + sd*roll*.46, hz = LEG.hip[2], dy = an[0]-hy, dz = an[1]-hz, D = Math.min(Math.hypot(dy, dz), L1+L2-.01);
      const al = Math.acos(Math.max(-1, Math.min(1, (L1*L1 + D*D - L2*L2)/(2*L1*D)))), dir = ang(dy, dz);
      const cand = [dir - al, dir + al].map(q => [hy + Math.cos(q)*L1, hz + Math.sin(q)*L1, q]), kn = cand[0][1] > cand[1][1] ? cand[0] : cand[1];
      const wrap = q => Math.atan2(Math.sin(q), Math.cos(q)), x0 = LEG.hip[0]*sd;
      b[B.thigh+i].position.set(x0, hy, hz); b[B.thigh+i].rotation.x = wrap(kn[2]-A1);
      b[B.shin+i].position.set(LEG.knee[0]*sd, kn[0], kn[1]); const aa = ang(an[0]-kn[0], an[1]-kn[1]); b[B.shin+i].rotation.x = wrap(aa-A2);
      const ax = [kn[0] + Math.cos(aa)*L2, kn[1] + Math.sin(aa)*L2];
      b[B.meta+i].position.set(LEG.ankle[0]*sd, ax[0], ax[1]); b[B.meta+i].rotation.x = heel;
      b[B.toe+i].position.set(LEG.foot[0]*sd, ax[0]-Math.cos(ma)*L3, ax[1]-Math.sin(ma)*L3); b[B.toe+i].rotation.x = curl;
      b[B.armU+i].rotation.x = Math.sin(phase*tau + i*Math.PI)*.12*amp + br*.03; b[B.armF+i].rotation.x = br*.06 - .1;
    }
    return { swing, feet };
  }
  bones[B.head].scale.setScalar(1.12);
  pose({});
  return { root, mesh, bones, pose };
}
