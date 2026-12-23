// Mundo del Cretácico: cielo, luz, terreno, río y vegetación (sin pasto: casi no existía).
const rnd = (seed => () => (seed = (seed*16807) % 2147483647) / 2147483647)(7331);
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x-a)/(b-a))); return x*x*(3-2*x); };
const mix = (a, b, t) => a + (b-a)*t;
const Noise = (() => { const h = (x, y) => { const s = Math.sin(x*127.1 + y*311.7)*43758.5453; return s - Math.floor(s); };
  const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = smooth(0,1,x-i), g = smooth(0,1,y-j); return mix(mix(h(i,j),h(i+1,j),f), mix(h(i,j+1),h(i+1,j+1),f), g); };
  return (x, y) => n(x,y)*.6 + n(x*2.1+9,y*2.1)*.27 + n(x*4.3,y*4.3+5)*.13; })();
const wind = { value:0 };

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const Tex = {
  fronda: canvasTex(256, 64, (g, w, h) => { g.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const t = i/46, x = 6+t*(w-16), l = (h*.47)*Math.sin(Math.min(1, t*1.5+.25)*Math.PI*.5)*(1-t**3);
      for (const s of [-1,1]) { g.strokeStyle = `hsl(${92+Math.random()*14},${38+Math.random()*12}%,${30+Math.random()*16}%)`; g.lineWidth = 3.6; g.beginPath(); g.moveTo(x, h/2); g.quadraticCurveTo(x+l*.35, h/2+s*l*.6, x+l*.5, h/2+s*l); g.stroke(); } }
    g.strokeStyle = '#6b6a35'; g.lineWidth = 3; g.beginPath(); g.moveTo(0,h/2); g.lineTo(w-6,h/2); g.stroke(); }),
  rama: canvasTex(256, 128, (g, w, h) => { g.lineCap = 'round'; const tw = (x, y, a, l, d) => { const X = x+Math.cos(a)*l, Y = y+Math.sin(a)*l;
      g.strokeStyle = '#4c3b26'; g.lineWidth = d ? 3 : 1.5; g.beginPath(); g.moveTo(x,y); g.lineTo(X,Y); g.stroke();
      for (let i = 0; i < l/3.2; i++) { const t = i/(l/3.2), px = mix(x,X,t), py = mix(y,Y,t); for (const s of [-1,1]) { g.strokeStyle = `hsl(${120+Math.random()*24},${26+Math.random()*12}%,${20+Math.random()*15}%)`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(px,py); g.lineTo(px+Math.cos(a+s*.85)*10, py+Math.sin(a+s*.85)*10); g.stroke(); } }
      if (d) for (let i = 1; i < 9; i++) { const t = i/9.5; for (const s of [-1,1]) tw(mix(x,X,t), mix(y,Y,t), a+s*.75, l*.3*(1.15-t), d-1); } };
    tw(2, h/2, 0, w-16, 1); }),
  suelo: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c9c2b4'; g.fillRect(0,0,w,h);
    for (let i = 0; i < 9000; i++) { const v = 130+Math.random()*125, r = Math.random()**3*7+.8; g.fillStyle = `rgba(${v},${v*.95},${v*.86},${.12+Math.random()*.3})`; g.beginPath(); g.ellipse(Math.random()*w, Math.random()*h, r*1.6, r*.7, Math.random()*3, 0, 7); g.fill(); }
    for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${70+Math.random()*60},${50+Math.random()*40},30,.5)`; g.lineWidth = 1.2; const x = Math.random()*w, y = Math.random()*h, a = Math.random()*7; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*11,y+Math.sin(a)*11); g.stroke(); } }),
  corteza: canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#8a7058'; g.fillRect(0,0,w,h); for (let i = 0; i < 500; i++) { const v = 60+Math.random()*110; g.fillStyle = `rgba(${v},${v*.78},${v*.6},.35)`; g.fillRect(Math.random()*w, Math.random()*h, 2+Math.random()*3, 14+Math.random()*40); } }),
};
Tex.suelo.wrapS = Tex.suelo.wrapT = Tex.corteza.wrapS = Tex.corteza.wrapT = THREE.RepeatWrapping;

const Mat = { bark: new THREE.MeshStandardMaterial({ map:Tex.corteza, roughness:1 }), rock: new THREE.MeshStandardMaterial({ color:'#8b8172', roughness:.95, flatShading:true }) };
for (const k of ['fronda','rama']) {
  const m = Mat[k] = new THREE.MeshStandardMaterial({ map:Tex[k], alphaTest:.42, side:THREE.DoubleSide, roughness:.9, vertexColors:true });
  m.onBeforeCompile = s => { s.uniforms.wind = wind;
    s.vertexShader = 'uniform float wind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float fw = wind + instanceMatrix[3].x*.3 + instanceMatrix[3].z*.2; float am = min(1., length(position.xz)*.5)*.05;
      transformed += vec3(sin(fw*1.3+position.y), sin(fw*1.9+position.x)*.5, cos(fw*1.1+position.z))*am;
      #endif`);
    // Hojas vistas por detrás: misma luz que por delante
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
}

class Geo { // acumula tarjetas de hoja con normales hacia afuera para una luz suave
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  card(o, yaw, pitch, len, wid, droop, seg = 3, tint = 1, roll = 0) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), b = this.p.length/3; let r = 0, y = 0, a = pitch;
    for (let s = 0; s <= seg; s++) {
      const x = o[0]+cy*r, z = o[2]+sy*r, Y = o[1]+y, w = wid/2;
      for (const k of [-1,1]) { this.p.push(x - sy*w*k*Math.cos(roll), Y + w*k*Math.sin(roll), z + cy*w*k*Math.cos(roll));
        const n = new THREE.Vector3(cy*.45, .85, sy*.45).normalize(); this.n.push(n.x,n.y,n.z); this.u.push(s/seg, k*.5+.5); const t = tint*(.72+.28*s/seg); this.c.push(t,t,t); }
      if (s < seg) { const q = b+s*2; this.i.push(q,q+1,q+2,q+1,q+3,q+2); }
      r += Math.cos(a)*len/seg; y += Math.sin(a)*len/seg; a -= droop/seg;
    }
  }
  done() { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position',this.p,3); f('normal',this.n,3); f('uv',this.u,2); f('color',this.c,3); g.setIndex(this.i); return g; }
}
const trunk = (h, r0, r1, bend = 0) => { const g = new THREE.CylinderGeometry(r1, r0, h, 9, 6, true); g.translate(0, h/2, 0); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i)/h; p.setX(i, p.getX(i)*(1+.5*Math.exp(-y*14)) + Math.sin(y*2)*bend); p.setZ(i, p.getZ(i)*(1+.5*Math.exp(-y*14))); }
  const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i)*2, u.getY(i)*h/4); g.computeVertexNormals(); return g; };
const Plants = (() => {
  const G = {}, make = f => { const g = new Geo(); f(g); return g.done(); };
  G.conifera = { leaf: make(g => { for (let i = 0; i < 84; i++) { const t = i/84, y = 5+t*17, l = (1-t)**.8*4.8+.7; g.card([0,y,0], i*2.4, .15-.35*(1-t), l, l*.62, .5, 2, .75+.35*t); } g.card([0,21.5,0],0,1.5,2,1,0,1); }), wood: trunk(22,.5,.06), mat:'rama' };
  G.araucaria = { leaf: make(g => { for (let r = 0; r < 5; r++) for (let i = 0; i < 13; i++) g.card([0,13.2+r*.95,0], i*Math.PI*2/13+r*.5, .1+r*.16, 5.2-r*.75, 1.7, -.35, 3, .7+r*.09, (i%2-.5)*.5); }), wood: trunk(17,.55,.2,.2), mat:'rama' };
  G.helecho_a = { leaf: make(g => { for (let i = 0; i < 17; i++) g.card([Math.sin(2)*.35,5,0], i*Math.PI*2/17+(i%2)*.1, .75-(i%3)*.22, 3.3, .95, 1.6, 5, .85+(i%3)*.12); }), wood: trunk(5,.24,.15,.35), mat:'fronda' };
  G.cicada = { leaf: make(g => { for (let i = 0; i < 19; i++) g.card([0,.75,0], i*Math.PI*2/19*2.0+(i%2)*.17, .95-(i%4)*.25, 1.9, .5, 1.2, 4, .8+(i%4)*.09); }), wood: trunk(.8,.32,.26), mat:'fronda' };
  G.helecho = { leaf: make(g => { for (let i = 0; i < 9; i++) g.card([0,.02,0], i*Math.PI*2/9+(i%2)*.2, .95-(i%3)*.2, 1.0, .34, 1.45, 3, .95+(i%3)*.13); }), mat:'fronda' };
  return G;
})();
function plant(scene, kind, list, shadow = true) { // list: [x,y,z,escala,giro]
  const k = Plants[kind], o = new THREE.Object3D(), out = [];
  for (const [g, m] of [[k.leaf, Mat[k.mat]], [k.wood, Mat.bark]]) { if (!g || !list.length) continue;
    const im = new THREE.InstancedMesh(g, m, list.length);
    list.forEach((l, i) => { o.position.set(l[0], l[1]-.05, l[2]); o.scale.setScalar(l[3]); o.rotation.y = l[4]; o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); out.push(im); }
  return out;
}

const SUN = new THREE.Vector3(.62,.62,.48).normalize();
function makeEnv(scene, size = 2048) {
  scene.fog = new THREE.Fog('#d9d3b4', 45, 330);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, fog:false, uniforms:{ sun:{ value:SUN }, t:wind },
    vertexShader:'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec3 d; uniform vec3 sun; uniform float t;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(vec3(.70,.65,.46),vec3(.30,.55,.62),smoothstep(0.,.28,y)); c=mix(c,vec3(.10,.30,.45),smoothstep(.2,.95,y));
        float s=max(dot(v,sun),0.); c+=vec3(1.,.75,.4)*(pow(s,900.)*4.+pow(s,12.)*.22);
        float k=smoothstep(.5,.78,fb(v.xz/(v.y+.13)*1.1+t*.006))*smoothstep(.03,.25,v.y); c=mix(c,vec3(.98,.93,.82),k*.75);
        gl_FragColor=vec4(c,1.); #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace('; #include <tone', ';\n#include <tone') }));
  sky.frustumCulled = false; scene.add(sky, new THREE.HemisphereLight('#cfe6e4', '#6d5a3a', 1.5));
  const sun = new THREE.DirectionalLight('#ffe2b0', 3.4), S = 26; sun.castShadow = true; sun.shadow.mapSize.set(size, size); sun.shadow.normalBias = .06; sun.shadow.bias = -.0004;
  Object.assign(sun.shadow.camera, { left:-S, right:S, top:S, bottom:-S, near:1, far:140 }); scene.add(sun, sun.target);
  // Cordillera y volcán al fondo
  const hill = (n, R, h, col) => { const p = [], seg = 160; for (let i = 0; i < seg; i++) { const f = j => { const a = j/seg*Math.PI*2; let y = h*(.35+Noise(Math.cos(a)*n+20,Math.sin(a)*n+20)); const v = Math.abs(((a-2.2+Math.PI*3)%(Math.PI*2))-Math.PI); if (R > 500) y += Math.max(0, 150-v*640)*(v < .035 ? .84 : 1); return [Math.cos(a)*R, y, Math.sin(a)*R]; }; const A = f(i), D = f(i+1); p.push(A[0],-30,A[2], ...A, ...D, A[0],-30,A[2], ...D, D[0],-30,D[2]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color:col, side:THREE.DoubleSide, fog:false })); m.frustumCulled = false; scene.add(m); return m; };
  const far = [hill(5, 620, 75, '#a3ab98'), hill(8, 420, 42, '#8d9a7c')];
  return { sun, focus(p) { sky.position.set(p.x,0,p.z); far.forEach(m => m.position.set(p.x*.8,0,p.z*.8)); const q = 1.5; sun.target.position.set(Math.round(p.x/q)*q, p.y, Math.round(p.z/q)*q); sun.position.copy(sun.target.position).addScaledVector(SUN, 60); } };
}

const LIMIT = 118;
const riverZ = x => -66 + Math.sin(x/38)*13;
function height(x, z) {
  const r = Math.hypot(x, z), a = smooth(38, 95, r);
  let h = (Noise(x*.028+4, z*.028)-.5)*(.5 + a*8) + Math.max(0, r-105)**1.35*.12;
  const d = Math.abs(z - riverZ(x)); return mix(h*.4-1.75, h, smooth(4, 19, d));
}
function makeWorld() {
  const scene = new THREE.Scene(), env = makeEnv(scene);
  const g = new THREE.PlaneGeometry(420, 420, 210, 210); g.rotateX(-Math.PI/2); const p = g.attributes.position, c = new Float32Array(p.count*3), K = new THREE.Color(), dry = new THREE.Color('#b89a63'), moss = new THREE.Color('#71803f'), mud = new THREE.Color('#5f4c33'), dark = new THREE.Color('#6d5a37');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = height(x,z); p.setY(i, y); const n = Noise(x*.07, z*.07+30);
    K.copy(dry).lerp(moss, smooth(.36,.6,n)*(.62+.36*smooth(20,60,Math.hypot(x,z)))).lerp(dark, smooth(.55,.8,Noise(x*.2+8,z*.2))*.6).lerp(mud, smooth(.3,-1,y)*smooth(26,12,Math.abs(z-riverZ(x)))); c.set([K.r,K.g,K.b], i*3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i)/7, p.getZ(i)/7);
  const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map:Tex.suelo, vertexColors:true, roughness:1 })); ground.receiveShadow = true; scene.add(ground);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(420, 70).rotateX(-Math.PI/2), new THREE.MeshStandardMaterial({ color:'#3f6f6a', roughness:.12, metalness:.35, transparent:true, opacity:.84 })); water.position.set(0,-.85,-66); scene.add(water);
  // Bosque alrededor de un claro
  const L = { conifera:[], araucaria:[], helecho_a:[], cicada:[], helecho:[] }, solid = [];
  const put = (k, n, r0, r1, s0, s1, rad) => { for (let i = 0, t = 0; i < n && t < n*12; t++) { const a = rnd()*Math.PI*2, r = Math.sqrt(mix(r0*r0, r1*r1, rnd())), x = Math.cos(a)*r, z = Math.sin(a)*r; if (Math.abs(z-riverZ(x)) < 13) continue; if (rad && solid.some(q => Math.hypot(q[0]-x,q[1]-z) < 3.4)) continue;
    const s = mix(s0,s1,rnd()); L[k].push([x, height(x,z), z, s, rnd()*7]); if (rad) solid.push([x, z, rad*s]); i++; } };
  put('conifera', 170, 56, 160, .7, 1.35, .7); put('araucaria', 46, 54, 140, .75, 1.2, .75); put('helecho_a', 60, 46, 115, .7, 1.25, .4); put('cicada', 75, 36, 110, .7, 1.5, .45); put('helecho', 620, 24, 100, .6, 1.7, 0); put('helecho', 60, 9, 34, .4, .9, 0);
  for (const k in L) plant(scene, k, L[k], k !== 'helecho');
  const rg = new THREE.IcosahedronGeometry(1,1), rp = rg.attributes.position; for (let i = 0; i < rp.count; i++) { const s = .8+Noise(rp.getX(i)*2+5, rp.getY(i)*2+rp.getZ(i)*3)*.45; rp.setXYZ(i, rp.getX(i)*s, rp.getY(i)*s*.7, rp.getZ(i)*s); } rg.computeVertexNormals();
  const rocks = new THREE.InstancedMesh(rg, Mat.rock, 70), o = new THREE.Object3D(); for (let i = 0; i < 70; i++) { const a = rnd()*7, r = 30+rnd()*80, x = Math.cos(a)*r, z = Math.sin(a)*r, s = .25+rnd()**3*2; o.position.set(x, height(x,z)+s*.15, z); o.scale.setScalar(s); o.rotation.set(rnd(),rnd()*7,0); o.updateMatrix(); rocks.setMatrixAt(i, o.matrix); if (s > .6) solid.push([x,z,s*.95]); }
  rocks.castShadow = rocks.receiveShadow = true; rocks.computeBoundingSphere(); scene.add(rocks);
  return { scene, env, ground, solid, rockGeo:rg };
}
