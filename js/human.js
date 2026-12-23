// Explorador: se esculpe a 1,70 m y se escala a la altura que elige el jugador.
function makeHuman() {
  const H = { hips:0, chest:1, head:2, armU:3, armF:5, legU:7, legL:9 }, P = [];
  const up = (a, b, r1, r2, bone, col, o) => P.push({ a, b, r1, r2, bone, col, k:.02, ...o });
  up([0,.98,0],[0,.9,0], .125,.125, H.hips,'short',{ sx:1.25, k:.03 });
  up([0,1.08,0],[0,1.34,.0], .115,.13, H.chest,'polera',{ sx:1.35, k:.04 });
  up([0,1.42,0],[0,1.5,.01], .052,.05, H.chest,'piel');
  up([0,1.575,.01],[0,1.60,.01], .102,.108, H.head,'piel',{ sx:.92 });
  up([0,1.555,.115],[0,1.56,.12], .016,.016, H.head,'piel');
  up([0,1.60,-.035],[0,1.5,-.05], .108,.07, H.head,'pelo',{ sx:.96 });
  up([0,1.32,-.17],[0,1.13,-.17], .1,.115, H.chest,'mochila',{ sx:1.15 });
  up([0,1.4,-.17],[0,1.4,-.17], .06,.06, H.chest,'rollo',{ sx:2.6 });
  for (const s of [-1,1]) { const i = s < 0 ? 0 : 1;
    up([s*.1,1.4,.05],[s*.11,1.18,.115], .024,.024, H.chest,'mochila',{ sx:1.3, k:.008 });
    up([s*.17,1.38,0],[s*.215,1.2,0], .058,.056, H.armU+i,'polera');
    up([s*.215,1.2,0],[s*.23,1.1,0], .042,.038, H.armU+i,'piel');
    up([s*.23,1.1,0],[s*.235,.88,.02], .038,.03, H.armF+i,'piel'); up([s*.235,.84,.025],[s*.232,.79,.035], .038,.03, H.armF+i,'piel');
    up([s*.085,.88,0],[s*.095,.58,.0], .092,.082, H.legU+i,'short');
    up([s*.095,.58,0],[s*.095,.48,.0], .058,.054, H.legU+i,'piel');
    up([s*.095,.48,0],[s*.095,.26,-.01], .055,.05, H.legL+i,'piel'); up([s*.095,.27,-.01],[s*.095,.08,-.01], .056,.055, H.legL+i,'bota');
    up([s*.095,.055,-.015],[s*.1,.05,.12], .057,.05, H.legL+i,'bota');
  }
  const C = { short:'#8a6d43', polera:'#ff5a2b', piel:'#c98a62', pelo:'#2b1a12', mochila:'#1f6f78', rollo:'#ffd23f', bota:'#4a2f1d' }, K = {};
  for (const k in C) K[k] = new THREE.Color(C[k]);
  const geo = Sculpt.build({ prims:P, lo:[-.34,-.03,-.34], hi:[.34,1.76,.26], step:.0145, soft:.02, color:(c, p) => c.copy(K[p.col]) });
  const defs = [{ p:[0,.94,0] },{ p:[0,1.04,0], parent:0 },{ p:[0,1.48,0], parent:1 }];
  [-1,1].forEach((s, i) => { defs[H.armU+i] = { p:[s*.17,1.38,0], parent:1 }; defs[H.armF+i] = { p:[s*.23,1.1,0], parent:H.armU+i };
    defs[H.legU+i] = { p:[s*.09,.9,0], parent:0 }; defs[H.legL+i] = { p:[s*.095,.5,0], parent:H.legU+i }; });
  const { root, mesh, bones } = Sculpt.rig(geo, new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.85 }), defs);
  const hatM = new THREE.MeshStandardMaterial({ color:'#d9b36c', roughness:.95, side:THREE.DoubleSide }), hat = new THREE.Group();
  const V = (x, y) => new THREE.Vector2(x, y);
  hat.add(new THREE.Mesh(new THREE.LatheGeometry([V(.235,-.012),V(.2,-.014),V(.13,.0),V(.122,.03),V(.112,.085),V(.07,.108),V(0,.1)], 28), hatM));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.121,.13,.028,28,1,true), new THREE.MeshStandardMaterial({ color:'#1f6f78' })); band.position.y = .017; hat.add(band);
  hat.position.set(0,.155,.005); hat.rotation.x = -.08; hat.traverse(o => o.castShadow = true); bones[H.head].add(hat);
  const eye = new THREE.MeshStandardMaterial({ color:'#120c08', roughness:.2 });
  for (const s of [-1,1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.0135,10,8), eye); e.scale.y = 1.35; e.position.set(s*.036,.105,.108); bones[H.head].add(e); }
  // s: {phase, amp (0..1), run (0..1), jump, slide, t, stumble}
  function pose({ phase = 0, amp = 0, run = 0, jump = 0, slide = 0, t = 0, stumble = 0, up = 0 }) {
    const w = phase*Math.PI*2, b = bones, l = (x, y, k) => x+(y-x)*k, br = Math.sin(t*2);
    const lw = (i, x, y, z) => b[i].rotation.set(x, y, z);
    b[0].position.y = b[0].rest.y + Math.abs(Math.sin(w))*(.03+run*.05)*amp - amp*run*.03 - slide*.68; b[0].rotation.set(l(run*amp*.2, -1.2, slide) + stumble*.5, 0, Math.sin(w)*.03*amp);
    lw(1, l(br*.01 + run*amp*.1, .55, slide), Math.sin(w)*.12*amp, 0); lw(2, -run*amp*.2 + slide*.5 - up*.45, 0, 0);
    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1, c = Math.sin(w + i*Math.PI), q = Math.cos(w + i*Math.PI);
      let lu = -c*(.5+run*.45)*amp, ll = Math.max(0, q)*(.75+run*1.0)*amp + .05;
      lu = l(lu, i ? -1.25 : .5, jump); ll = l(ll, i ? 1.1 : 1.0, jump); lu = l(lu, i ? -.45 : -.2, slide); ll = l(ll, i ? .1 : .7, slide);
      lw(H.legU+i, lu, 0, 0); lw(H.legL+i, ll, 0, 0);
      let au = c*(.45+run*.65)*amp, af = -(.18 + run*1.35*amp); au = l(au, -.9*sd-.8, jump); au = l(au, .8, slide) - stumble*1.4;
      lw(H.armU+i, au, 0, sd*(.06 + jump*.7 + slide*.5 + stumble*.5)); lw(H.armF+i, af, 0, 0);
    }
  }
  pose({});
  return { root, mesh, bones, pose };
}
