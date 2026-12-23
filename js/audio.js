// Todo el sonido se sintetiza: no hay archivos de audio.
const Sfx = (() => {
  let ac, out, noise, on = true, drum = null, amb;
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t+a); g.gain.exponentialRampToValueAtTime(.0001, t+a+d); };
  const osc = (type, f0, f1, v, d, a = .008, t = ac.currentTime, dst = out) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+a+d); env(g,t,a,v,d); o.connect(g).connect(dst); o.start(t); o.stop(t+a+d+.05); return o; };
  const hiss = (type, f, q, v, d, a = .01, t = ac.currentTime, dst = out) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; env(g,t,a,v,d); s.connect(b).connect(g).connect(dst); s.start(t, Math.random()*1.5); s.stop(t+a+d+.05); return b; };
  const safe = f => (...a) => { if (ac && on) try { f(...a); } catch (e) {} };
  return {
    start() { if (ac) { ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      ac.resume(); const c = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = on ? .9 : 0; out.connect(c).connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate*2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2-1;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(); amb = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 420; amb.gain.value = .035; s.connect(f).connect(amb).connect(out); s.start();
      setInterval(() => { if (!on || drum || document.hidden || Math.random() < .45) return; const f = 2300+Math.random()*1600, n = 2+Math.random()*4|0; for (let i = 0; i < n; i++) osc('sine', f, f*(.8+Math.random()*.4), .014, .07, .02, ac.currentTime+i*.13); }, 2100); },
    mute(m) { on = !m; if (out) out.gain.value = on ? .9 : 0; }, get on() { return on; },
    step: safe(v => { osc('sine', 62, 27, .9*v, .38); hiss('lowpass', 170, 1, .55*v, .22); }),
    roar: safe((v = 1) => { const t = ac.currentTime, ws = ac.createWaveShaper(), k = new Float32Array(257), lp = ac.createBiquadFilter(), g = ac.createGain(); for (let i = 0; i < 257; i++) k[i] = Math.tanh((i/128-1)*3.2); ws.curve = k; lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(280,t); lp.frequency.linearRampToValueAtTime(1300,t+.5); lp.frequency.exponentialRampToValueAtTime(180,t+2.3); g.gain.value = .5*v; ws.connect(lp).connect(g).connect(out);
      for (const f of [58,87,117]) { const o = osc('sawtooth', f*1.25, f*.62, .3, 2.1, .22, t, ws), l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 23+f*.05; lg.gain.value = f*.22; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t+2.5); } hiss('bandpass', 520, .7, .4, 1.9, .25, t, ws); }),
    snort: safe(v => hiss('bandpass', 260, 1.2, .3*v, .5, .12)),
    jump: safe(() => osc('triangle', 260, 560, .16, .16)), slide: safe(() => hiss('bandpass', 900, .8, .16, .35)),
    pick: safe(n => osc('triangle', 620*(1+(n%6)*.12), 930*(1+(n%6)*.12), .15, .14)), hit: safe(() => { osc('square', 160, 50, .25, .25); hiss('lowpass', 700, 1, .4, .2); }),
    good: safe(() => [523,659,784,1047].forEach((f, i) => osc('triangle', f, f, .16, .22, .01, ac.currentTime+i*.09))), bad: safe(() => [220,165].forEach((f, i) => osc('sawtooth', f, f*.94, .12, .25, .01, ac.currentTime+i*.17))),
    chase(run) { if (drum) { clearInterval(drum); drum = null; } if (!run || !ac) return; let i = 0; drum = setInterval(() => { if (!on || document.hidden) return; const b = i++%16; if ([0,3,6,8,11,14].includes(b)) osc('sine', b%8 ? 120 : 92, 45, .4, .2); if (b%4 === 2) hiss('highpass', 5200, 1, .045, .05); if (b === 0 || b === 10) osc('sawtooth', [55,55,65,49][(i>>4)%4], [55,55,65,49][(i>>4)%4], .09, .35); }, 135); },
  };
})();
