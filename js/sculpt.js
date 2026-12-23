// Esculpe mallas orgánicas: une formas simples (conos redondeados) en una sola
// superficie suave y calcula a qué hueso pertenece cada vértice.
const Sculpt = (() => {
  // Forma: {a:[x,y,z], b:[x,y,z], r1, r2, sx (ancho relativo), k (suavidad), bone, col, cut:{y,up}}
  function prep(p) {
    const b = p.b || p.a;
    p.ab = [b[0] - p.a[0], b[1] - p.a[1], b[2] - p.a[2]];
    p.l2 = p.ab[0] ** 2 + p.ab[1] ** 2 + p.ab[2] ** 2 || 1e-9;
    p.r2 = p.r2 ?? p.r1; p.sx = p.sx ?? 1; p.k = p.k ?? 0.1; p.m = Math.min(1, p.sx);
    return p;
  }
  function dist(p, x, y, z) {
    const qx = x - p.a[0], qy = y - p.a[1], qz = z - p.a[2];
    let t = (qx * p.ab[0] + qy * p.ab[1] + qz * p.ab[2]) / p.l2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const dx = (qx - p.ab[0] * t) / p.sx, dy = qy - p.ab[1] * t, dz = qz - p.ab[2] * t;
    let d = (Math.sqrt(dx * dx + dy * dy + dz * dz) - (p.r1 + (p.r2 - p.r1) * t)) * p.m;
    if (p.cut) { const c = (p.cut.y - y) * p.cut.up; if (c > d) d = c; }
    return d;
  }
  function field(prims) {
    return (x, y, z) => {
      let d = 1e3;
      for (let i = 0; i < prims.length; i++) {
        const p = prims[i], e = dist(p, x, y, z), h = p.k - Math.abs(d - e);
        d = Math.min(d, e) - (h > 0 ? h * h / (4 * p.k) : 0);
      }
      return d;
    };
  }
  // Devuelve BufferGeometry con normales, color, posición de reposo y pesos de huesos.
  function build({ prims, lo, hi, step, color, soft = 0.1 }) {
    prims.forEach(prep);
    const f = field(prims), n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / step) + 1);
    const [nx, ny, nz] = n, g = new Float32Array(nx * ny * nz), B = 6;
    const id = (i, j, k) => i + nx * (j + ny * k), half = B * step * 0.5, lim = half * 2.6;
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
      const c = f(lo[0] + i * step + half, lo[1] + j * step + half, lo[2] + k * step + half), far = Math.abs(c) > lim;
      for (let w = k; w < Math.min(k + B, nz); w++) for (let v = j; v < Math.min(j + B, ny); v++) for (let u = i; u < Math.min(i + B, nx); u++)
        g[id(u, v, w)] = far ? c : f(lo[0] + u * step, lo[1] + v * step, lo[2] + w * step);
    }
    const cell = new Int32Array(g.length).fill(-1), pos = [];
    const C = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
    const E = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const o = id(i, j, k), s0 = g[o] < 0;
      if ((g[o+1] < 0) === s0 && (g[o+nx] < 0) === s0 && (g[o+nx+1] < 0) === s0 && (g[o+nx*ny] < 0) === s0 &&
          (g[o+nx*ny+1] < 0) === s0 && (g[o+nx*ny+nx] < 0) === s0 && (g[o+nx*ny+nx+1] < 0) === s0) continue;
      let x = 0, y = 0, z = 0, m = 0;
      for (const [p, q] of E) {
        const A = C[p], D = C[q], u = g[id(i+A[0], j+A[1], k+A[2])], v = g[id(i+D[0], j+D[1], k+D[2])];
        if ((u < 0) === (v < 0)) continue;
        const t = u / (u - v);
        x += A[0] + (D[0]-A[0])*t; y += A[1] + (D[1]-A[1])*t; z += A[2] + (D[2]-A[2])*t; m++;
      }
      cell[o] = pos.length / 3;
      pos.push(lo[0] + (i + x/m)*step, lo[1] + (j + y/m)*step, lo[2] + (k + z/m)*step);
    }
    const idx = [], quad = (a, b, c, d, flip) => flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
    const sx = 1, sy = nx, sz = nx * ny;
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const o = id(i, j, k), s = g[o] < 0;
      if (s !== (g[o+sx] < 0)) quad(cell[o-sy-sz], cell[o-sz], cell[o], cell[o-sy], !s);
      if (s !== (g[o+sy] < 0)) quad(cell[o-sx-sz], cell[o-sx], cell[o], cell[o-sz], !s);
      if (s !== (g[o+sz] < 0)) quad(cell[o-sx-sy], cell[o-sy], cell[o], cell[o-sx], !s);
    }
    const N = pos.length / 3, nor = new Float32Array(N*3), col = new Float32Array(N*3);
    const si = new Uint16Array(N*4), sw = new Float32Array(N*4), nb = 1 + Math.max(...prims.map(p => p.bone)), e = step * 0.8;
    const bd = new Float32Array(nb), c = new THREE.Color();
    for (let v = 0; v < N; v++) {
      const x = pos[v*3], y = pos[v*3+1], z = pos[v*3+2];
      let gx = f(x+e,y,z) - f(x-e,y,z), gy = f(x,y+e,z) - f(x,y-e,z), gz = f(x,y,z+e) - f(x,y,z-e);
      const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      nor.set([gx, gy, gz], v*3);
      bd.fill(1e3); let best = null, bv = 1e3;
      for (const p of prims) { const d = dist(p, x, y, z); if (d < bd[p.bone]) bd[p.bone] = d; if (d < bv) { bv = d; best = p; } }
      color(c, best, x, y, z, gx, gy, gz); col.set([c.r, c.g, c.b], v*3);
      const w = [...bd].map((d, i) => [Math.exp(-(d - bv) / soft), i]).sort((a, b) => b[0] - a[0]).slice(0, 4);
      const sum = w.reduce((s, q) => s + q[0], 0);
      w.forEach((q, i) => { si[v*4+i] = q[1]; sw[v*4+i] = q[0] / sum; });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('rest', new THREE.Float32BufferAttribute(pos.slice(), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    geo.setIndex(idx);
    return geo;
  }
  // Crea el esqueleto a partir de [{p:[x,y,z] absoluto, parent}] sin rotaciones de reposo.
  function rig(geo, mat, defs) {
    const root = new THREE.Group(), bones = defs.map(() => new THREE.Bone());
    defs.forEach((d, i) => {
      const o = d.parent == null ? [0, 0, 0] : defs[d.parent].p;
      bones[i].position.set(d.p[0]-o[0], d.p[1]-o[1], d.p[2]-o[2]);
      bones[i].rest = bones[i].position.clone();
      (d.parent == null ? root : bones[d.parent]).add(bones[i]);
    });
    const mesh = new THREE.SkinnedMesh(geo, mat);
    mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh); root.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
    return { root, mesh, bones };
  }
  return { build, rig, field, prep };
})();
