/* Grains: one cloud of particles that is always about to become something else.
   Only the big button at the top (and a tap on an object) smashes it into curved tracks, like a cloud chamber photo.
   Everywhere else it is calm: things drift apart into dust, and the next one gathers: an object in a .spec box,
   or the actual pixels of a screenshot in a .mat box. Raw WebGL2, no library.
   Grains.show(id, el, opts) is the whole interface; everything is placed by the box of el, so layout stays in CSS. */
window.Grains = (() => {
  const cv = document.getElementById('grains'), root = document.documentElement;
  const gl = cv.getContext('webgl2', { alpha: true, antialias: false, depth: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) { root.classList.add('nogl'); return null; }
  const small = Math.min(innerWidth, innerHeight) < 600, N = small ? 62000 : 120000, TAU = Math.PI * 2;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T15 = Math.tan(Math.PI / 12), HALF = 7 * T15; /* 30 degree lens, 7 back: half the screen height in world units */
  const PHI = .38, LEAN = -.13; /* how the accelerator ring lies */

  const VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec4 aP; layout(location=1) in vec4 aC;
  uniform mat4 uPV; uniform mat3 uRot; uniform vec2 uPos,uOrg,uHalf,uPtr; uniform vec3 uCa,uCb;
  uniform float uS,uB,uX,uT,uSpan,uPx,uCell,uMode,uAl,uScr,uCh,uSpin,uAsp,uPtrOn,uMask,uSoft;
  out vec4 vC; flat out float vSq;
  const float PI=3.14159265,TAU=6.2831853;
  uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
  vec3 rnd(uint a,uint b){return vec3(pcg(uvec3(a,b,91u))>>8u)/16777215.;}
  void main(){
    uint id=uint(gl_VertexID); vec3 h=rnd(id,7u),k=rnd(id,53u);

    /* a track: a charged particle in a magnetic field, losing speed, so it spirals in */
    uint tr=uint(pow(h.x,1.25)*96.); vec3 q=rnd(tr,301u),w=rnd(tr,907u);
    float kap=(w.x<.5?-1.:1.)*(q.y<.34?.12+q.z*.5:q.y<.78?1.1+q.z*2.6:5.+q.z*9.), lam=q.y<.34?.02:q.y<.78?.12+w.y*.3:.5+w.y*1.1, len=q.y<.34?2.6:q.y<.78?2.2+w.z*1.6:2.2+w.z*1.8;
    float s=pow(h.y,.75)*len*uX, m=exp(-lam*s); vec2 c=m*vec2(cos(kap*s),sin(kap*s))-vec2(1.,0.),d=vec2(-lam,kap);
    vec2 z=vec2(c.x*d.x+c.y*d.y,c.y*d.x-c.x*d.y)/dot(d,d); float th=q.x*TAU; z=mat2(cos(th),sin(th),-sin(th),cos(th))*z;
    vec3 t=vec3(uOrg+uSpan*z,0.)+(k-.5)*vec3(.014+.02*(1.-uX));
    if(h.z<.1){float r=sqrt(k.x)*2.4*uX;t=vec3(uOrg+uSpan*r*vec2(cos(k.y*TAU),sin(k.y*TAU)),0.);} /* loose spray */

    /* the thing itself */
    vec3 o=aP.xyz; float tag=aP.w,big=1.; vec4 col=aC; vec3 g;
    if(uScr>.5) g=vec3(uPos+aP.xy*uHalf,0.);
    else {
      bool world=false;
      if(uMode>.5&&uMode<1.5){ float v=.18+.82*abs(sin(uT*2.1+tag*.55)*sin(uT*1.27+tag*.23+1.)*cos(uT*.7-tag*.11)); v*=.35+.65*exp(-pow((tag-15.)/9.,2.)); o.y*=v; }
      else if(uMode>1.5&&uMode<2.5){ if(tag>0.){big=2.1;float bl=step(.35,fract(tag*7.3+uT*(.4+fract(tag*3.1)*1.7)));col.rgb*=.25+.95*bl;} }
      else if(uMode>2.5&&uMode<3.5){ if(tag>0.){float u=fract(uT*.16+tag);o.y+=u*1.15;o.x+=sin(u*6.+tag*30.)*.07;col.a*=sin(u*PI)*.35;big=1.5;} }
      else if(uMode>3.5&&uMode<4.5){ o+=.02*vec3(sin(uT*3.+k.x*60.),sin(uT*2.6+k.y*60.),sin(uT*3.3+k.z*60.)); col.a*=.55+.45*sin(uT*2.+k.x*50.); }
      else if(uMode>4.5&&tag!=0.){ /* the accelerator: magnets (tag<0) and two beams running opposite ways (tag>0) */
        world=true; float a=o.x,near=0.; vec2 e=vec2(o.y,o.z);
        for(int i=0;i<2;i++){float f=mod(a-(i<1?uSpin:-uSpin)+PI,TAU)-PI;near+=exp(-f*f*18.);}
        if(tag>0.){ float dir=tag<1.5?1.:-1.; float spread=mix(PI,.16,smoothstep(0.,.75,uCh)); a=dir*uSpin+(o.x/PI)*spread*1.+.02*sin(uT*5.+k.y*30.); e*=mix(1.,.55,uCh); big=mix(1.25,1.7,uCh); col.rgb=mix(dir>0.?vec3(1.,.8,.3):vec3(.2,.95,.66),vec3(1.),.25+.5*k.z*uCh); }
        else {big=1.3;col.rgb+=vec3(1.,.72,.25)*near*(.12+.75*uCh);}
        float R=1.+e.x; o=vec3(R*sin(a),e.y,R*cos(a));
        float cx=cos(${PHI}),sx=sin(${PHI}),cz=cos(${LEAN}),sz=sin(${LEAN}); o=vec3(o.x,o.y*cx-o.z*sx,o.y*sx+o.z*cx); o=vec3(o.x*cz-o.y*sz,o.x*sz+o.y*cz,o.z);
      }
      g=(world?o:uRot*o)*uS; g.xy+=uPos;
    }
    if(uSoft>0.){ /* calm: every grain hangs loosely near its own place */
      float a=k.y*TAU,e=k.z*2.-1.,r=uSoft*(.15+.85*h.x); t=g+r*vec3(cos(a)*sqrt(1.-e*e),sin(a)*sqrt(1.-e*e)+.35,e*(1.-uScr)); }
    float late=mix(k.x,uScr>.5?aP.x*.35+.5-aP.y*.15:clamp(aP.y*.5+.5,0.,1.),.55), b=clamp(uB*1.7-.7*late,0.,1.); b=b*b*(3.-2.*b);
    float mid=sin(b*PI); vec3 p=mix(t,g,b)+(uSoft>0.?0.:mid*.16)*uSpan*vec3(sin(k.y*40.+b*3.),cos(k.z*40.+b*3.),0.)*(.3+k.x);

    vec3 tc=q.z<.5?uCa:uCb; vC=uSoft>0.?vec4(col.rgb,col.a*smoothstep(0.,.75,b)*uAl):vec4(mix(tc,col.rgb,smoothstep(.15,.9,b)),mix(.9,col.a,b)*uAl);
    vec4 cl=uPV*vec4(p,1.);
    if(uPtrOn>.001&&uScr<.5){ vec2 n=cl.xy/cl.w-uPtr; n.x*=uAsp; float l=dot(n,n); vec2 push=normalize(n+1e-5)*exp(-l*60.)*.07*uPtrOn*b; push.x/=uAsp; cl.xy+=push*cl.w; }
    gl_Position=cl; vSq=uScr*step(.985,b);
    float ps=mix(uSoft>0.?uPx*.8:uPx*(.6+.9*k.x)*mix(1.5,1.,min(1.,uX+b)),uScr>.5?uCell*mix(1.15,1.5,b):uPx*uCell*big*(.6+.8*k.x),b);
    gl_PointSize=max(1.,ps*7./cl.w*(uMask>.5?3.2:1.));
    if(uMask>.5)gl_Position.z+=.012*cl.w;
    if(vC.a<.01||(uMask>.5&&uMode>2.5&&tag>0.))gl_Position=vec4(2.,2.,2.,1.);
  }`;
  const FS = `#version 300 es
  precision mediump float; in vec4 vC; flat in float vSq; uniform float uGlow; uniform highp float uMask; out vec4 o;
  void main(){ if(vSq>.5){o=vec4(vC.rgb*vC.a,vC.a);return;} vec2 c=gl_PointCoord*2.-1.; float r=dot(c,c); if(r>1.)discard; if(uMask>.5){o=vec4(0.);return;}
    float a=vC.a*(1.-smoothstep(.55,1.,r)); o=vec4(vC.rgb*(1.07-.2*c.y*(1.-uGlow))*a,a*(1.-uGlow)); }`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const U = new Proxy({}, { get: (o, k) => o[k] ?? (o[k] = gl.getUniformLocation(pr, k)) });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);

  /* ---------- shape makers: each fills N grains inside about ±1 ---------- */
  let seed = 9; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const gauss = () => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(TAU * R());
  const L = [-.42, .72, .55], lit = (x, y, z, lo = .5) => lo + (1.12 - lo) * Math.max(0, (x * L[0] + y * L[1] + z * L[2]) / Math.hypot(x, y, z));
  const cloud = (n = N) => { const p = new Float32Array(n * 4), c = new Uint8Array(n * 4); let i = 0;
    return { p, c, full: () => i >= n, add(x, y, z, r, g, b, a = 1, tag = 0) { if (i >= n) return; const o = i * 4; p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = tag; c[o] = Math.min(255, r); c[o + 1] = Math.min(255, g); c[o + 2] = Math.min(255, b); c[o + 3] = a * 255; i++; },
      /* random order, so drawing fewer still shows the whole shape */
      done() { for (let j = n - 1; j > 0; j--) { const k = Math.floor(R() * (j + 1)); for (let q = 0; q < 4; q++) { let t = p[j * 4 + q]; p[j * 4 + q] = p[k * 4 + q]; p[k * 4 + q] = t; t = c[j * 4 + q]; c[j * 4 + q] = c[k * 4 + q]; c[k * 4 + q] = t; } } return { p, c, n }; } }; };
  const scan = (im, w, h = Math.round(w * im.height / im.width)) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); return { w, h, d: x.getImageData(0, 0, w, h).data }; };
  const picture = src => src.getContext ? Promise.resolve(src) : new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });

  /* a cut-out picture, puffed up into relief */
  const relief = async (src, { w = 300, size = 1, depth = .3, y = 0, gain = 1, n: count, into } = {}) => {
    const { h, d } = scan(await picture(src), w), n = w * h, al = new Float32Array(n); for (let i = 0; i < n; i++) al[i] = d[i * 4 + 3] / 255;
    const bl = al.slice(), rad = Math.round(w * .05);
    for (let pass = 0; pass < 3; pass++) { const t = new Float32Array(n);
      for (let j = 0; j < h; j++) { let s = 0; for (let i = -rad; i < w; i++) { if (i + rad < w) s += bl[j * w + i + rad]; if (i - rad - 1 >= 0) s -= bl[j * w + i - rad - 1]; if (i >= 0) t[j * w + i] = s / (2 * rad + 1); } }
      for (let i = 0; i < w; i++) { let s = 0; for (let j = -rad; j < h; j++) { if (j + rad < h) s += t[(j + rad) * w + i]; if (j - rad - 1 >= 0) s -= t[(j - rad - 1) * w + i]; if (j >= 0) bl[j * w + i] = s / (2 * rad + 1); } } }
    const cum = new Float32Array(n); let sum = 0; for (let i = 0; i < n; i++) { sum += al[i] > .5 ? 1 : 0; cum[i] = sum; }
    const C = into || cloud(), m = Math.max(w, h); let left = count ?? 1e9;
    while (!C.full() && left-- > 0) { const t = R() * sum; let a = 0, b = n - 1; while (a < b) { const q = (a + b) >> 1; cum[q] < t ? a = q + 1 : b = q; }
      const px = a % w, py = (a / w) | 0, o = a * 4, lum = (d[o] + d[o + 1] + d[o + 2]) / 765;
      C.add(((px + R()) / m - w / m / 2) * 2 * size, (h / m / 2 - (py + R()) / m) * 2 * size + y, (Math.pow(Math.max(0, bl[a] * 1.8 - .8), .6) * depth + lum * .05) * size, d[o] * gain, d[o + 1] * gain, d[o + 2] * gain); }
    return into ? C : C.done(); };

  const make = {
    /* the front door: the badge inside its own particle accelerator */
    lab: async () => { const C = cloud(); await relief('img/nw-grain.webp', { w: 360, size: .47, depth: .02, y: .13, gain: 1.08, n: (N * .54) | 0, into: C });
      while (!C.full()) { if (R() < .3) { const r = Math.abs(gauss()) * .02, t = R() * TAU; C.add((R() * 2 - 1) * Math.PI, Math.cos(t) * r, Math.sin(t) * r + .02, 255, 210, 90, .95, R() < .5 ? 1 : 2); continue; }
        const seg = (R() * 40) | 0, coil = seg % 5 === 0, u = R(), a = (seg + (coil ? .2 : .1) + u * (coil ? .6 : .8)) / 40 * TAU, W = coil ? .085 : .052, H = coil ? .075 : .042, f = R(); let e, y, k, c;
        if (f < .4) { e = (R() * 2 - 1) * W; y = H; k = 1; } else if (f < .75) { e = W; y = (R() * 2 - 1) * H; k = .62; } else { e = -W; y = (R() * 2 - 1) * H; k = .42; }
        c = coil ? [226, 172, 52] : u < .07 || u > .93 ? [40, 46, 56] : Math.abs(e) < .012 && f < .4 ? [28, 32, 40] : [112, 124, 142]; C.add(a - Math.PI, e, y, c[0] * k, c[1] * k, c[2] * k, 1, -1); }
      return C.done(); },
    skull: () => relief('img/skull.webp', { w: 340, size: 1.06, depth: .42, y: .02 }),
    galaxy: async () => { /* a real photograph: Hubble's Whirlpool Galaxy, one grain per bit of light */
      const { w, h, d } = scan(await picture('img/m51.webp'), 512), n = w * h, cum = new Float32Array(n), cx = 200 * w / 512, cy = 175 * h / 355; let sum = 0;
      const lum = i => (d[i * 4] * .3 + d[i * 4 + 1] * .5 + d[i * 4 + 2] * .2) / 255, ring = i => Math.min(159, Math.hypot(i % w - cx, ((i / w) | 0) - cy) | 0), rs = new Float32Array(160), rn = new Float32Array(160).fill(1e-3);
      for (let i = 0; i < n; i++) { rs[ring(i)] += lum(i); rn[ring(i)]++; } /* average light at each distance, so the arms stand out */
      for (let i = 0; i < n; i++) { const l = lum(i), q = l / (rs[ring(i)] / rn[ring(i)]); sum += l < .1 || ring(i) > 157 ? 0 : (l - .08) * Math.pow(Math.min(q, 2.1), 1.9); cum[i] = sum; }
      const C = cloud(); while (!C.full()) { const t = R() * sum; let a = 0, b = n - 1; while (a < b) { const q = (a + b) >> 1; cum[q] < t ? a = q + 1 : b = q; }
        const x = (a % w + R() - cx) / 165, z = (((a / w) | 0) + R() - cy) / 165, r = Math.hypot(x, z), o = a * 4, mx = Math.max(d[o], d[o + 1], d[o + 2]), g = 60 + .62 * mx;
        C.add(x * 1.18, gauss() * (.018 + .12 * Math.exp(-r * r * 14)), z * 1.18, d[o] / mx * g * 1.12, d[o + 1] / mx * g, d[o + 2] / mx * g * 1.12, .9); }
      return C.done(); },
    dice: () => { const C = cloud(), faces = [[0, 1, 2, 1, 1], [0, 1, 2, -1, 6], [2, 1, 0, 1, 2], [2, 1, 0, -1, 5], [0, 2, 1, 1, 3], [0, 2, 1, -1, 4]];
      const pips = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
      const die = [[-.62, -.5, .3, .5, .5, 0, 0, [246, 238, 218]], [.62, -.52, .12, .48, -.35, 0, 0, [246, 238, 218]], [.04, .52, -.1, .5, .7, .55, .42, [196, 40, 34]]];
      while (!C.full()) { const D = die[(R() * 3) | 0], F = faces[(R() * 6) | 0], u = R() * 2 - 1, v = R() * 2 - 1, q = [0, 0, 0], nn = [0, 0, 0]; q[F[0]] = u; q[F[1]] = v; q[F[2]] = F[3];
        let ln = 0; const s4 = Math.pow(Math.pow(Math.abs(q[0]), 9) + Math.pow(Math.abs(q[1]), 9) + Math.pow(Math.abs(q[2]), 9), 1 / 9);
        for (let i = 0; i < 3; i++) { q[i] /= s4; nn[i] = Math.sign(q[i]) * Math.pow(Math.abs(q[i]), 8); ln += nn[i] ** 2; }
        const isPip = pips[F[4]].some(([a, b]) => (u - a * .5) ** 2 + (v - b * .5) ** 2 < .034);
        const rot = ([x, y, z]) => { let c = Math.cos(D[4]), s = Math.sin(D[4]); [x, z] = [x * c + z * s, -x * s + z * c]; c = Math.cos(D[5]); s = Math.sin(D[5]); [y, z] = [y * c - z * s, y * s + z * c]; c = Math.cos(D[6]); s = Math.sin(D[6]); [x, y] = [x * c - y * s, x * s + y * c]; return [x, y, z]; };
        const P = rot(q), M = rot(nn), k = lit(M[0], M[1], M[2], .42), red = D[7][1] < 100, col = isPip ? (red ? [250, 240, 220] : [40, 26, 20]) : D[7];
        C.add(D[0] + P[0] * D[3], D[1] + P[1] * D[3], D[2] + P[2] * D[3], col[0] * k, col[1] * k, col[2] * k); }
      return C.done(); },
    pizza: () => { const C = cloud(), pep = [], basil = [], S = 6, cut = 0;
      for (let i = 0; i < 13; i++) { const a = i * 2.399 + .3, r = .22 + .62 * Math.sqrt((i + .5) / 13); pep.push([Math.cos(a) * r, Math.sin(a) * r, .115]); }
      for (let i = 0; i < 9; i++) basil.push([Math.cos(i * 1.9 + 1) * (.2 + .6 * R()), Math.sin(i * 1.9 + 1) * (.2 + .6 * R()), R() * 3]);
      while (!C.full()) { const a = R() * TAU, pick = R(); let x, y, z, c, tag = 0, al = 1;
        if (pick < .3) { const t = R() * TAU, rr = 1.06 + .1 * Math.cos(t), burn = Math.sin(a * 9) * Math.sin(a * 23 + 1) > .45 ? .62 : 1; x = Math.cos(a) * rr; z = Math.sin(a) * rr; y = .03 + .1 * Math.sin(t) + .012 * Math.sin(a * 17); const k = lit(Math.cos(a) * Math.cos(t), Math.sin(t) + .2, Math.sin(a) * Math.cos(t), .5) * burn; c = [232 * k, 168 * k, 86 * k]; }
        else if (pick < .955) { const r = Math.sqrt(R()) * 1.0; x = Math.cos(a) * r; z = Math.sin(a) * r; const bub = Math.sin(x * 9 + 2) * Math.sin(z * 11) + .5 * Math.sin(x * 23) * Math.sin(z * 19); y = .035 + bub * .012; c = bub > .82 ? [205, 118, 40] : r > .95 ? [190, 40, 24] : [255, 206 + bub * 16, 96 + bub * 20];
          for (const p of pep) { const q = Math.hypot(x - p[0], z - p[1]); if (q < p[2]) { y = .066 + .02 * (q / p[2]); const k = q > p[2] * .84 ? .72 : 1 + .1 * Math.sin(x * 70) * Math.sin(z * 60); c = [176 * k, 34 * k, 26 * k]; } }
          for (const b of basil) { const dx = x - b[0], dz = z - b[1], u = dx * Math.cos(b[2]) + dz * Math.sin(b[2]), v = -dx * Math.sin(b[2]) + dz * Math.cos(b[2]); if ((u / .13) ** 2 + (v / .06) ** 2 < 1) { y = .085 + .03 * (1 - (v / .06) ** 2); c = Math.abs(v) < .008 ? [140, 190, 90] : [44, 120, 48]; } } }
        else { const r = Math.sqrt(R()) * .7; x = Math.cos(a) * r; z = Math.sin(a) * r; y = .1; c = [255, 248, 235]; tag = R() + .001; al = .8; }
        const sl = Math.floor(((Math.atan2(z, x) + TAU + .4) % TAU) / (TAU / S)); /* one slice lifts out, with cheese strings */
        if (sl === cut && !tag) { const m = TAU / S * .5 - .4, str = R() < .05 && pick > .3; const k = str ? R() : 1; x += Math.cos(m) * .34 * k; z += Math.sin(m) * .34 * k; y += .34 * k * (str ? k : 1); if (str) c = [255, 226, 140]; }
        C.add(x, y, z, c[0], c[1], c[2], al, tag); }
      return C.done(); },
    /* Rube Works: a marble comes down a slide, the dominoes are already going, and two gears turn above them */
    marble: () => { const C = cloud(), CR = [255, 243, 220], RE = [238, 74, 54], YE = [255, 204, 74], SK = [128, 196, 255], foot = -.62;
      const doms = [1.02, .86, .68, .48, .26, .08, 0, 0].map((lean, i) => ({ x: -.44 + i * .2, lean, col: [CR, RE, YE, SK][i % 4] }));
      const slide = a => [-1.1 + .44 * (1 - Math.cos(a)), .74 - 1.26 * Math.sin(a)], gears = [[.52, .3, -.06, .4, 12, .075, YE], [-.1, .52, -.06, .235, 8, .06, RE]];
      const B = .86, [sx, sy] = slide(B), nl = Math.hypot(1.26 * Math.cos(B), .44 * Math.sin(B)), mx = sx + 1.26 * Math.cos(B) / nl * .19, my = sy + .44 * Math.sin(B) / nl * .19;
      while (!C.full()) { const f = R(), u = R() * 2 - 1, v = R() * 2 - 1, w = R() * 2 - 1;
        if (f < .1) { const top = R() < .62, k = (top ? 1 : .62) * (.92 + .1 * Math.sin(u * 40 + Math.sin(w * 6) * 2)); C.add(u * 1.14, top ? foot - .005 : foot - .045 + v * .04, top ? w * .3 : .3, 190 * k, 122 * k, 64 * k); }
        else if (f < .47) { const D = doms[(R() * doms.length) | 0], a = .036, b = .215, c = .12, q = R(), s = Math.sin(D.lean), k = Math.cos(D.lean); let x, y, z, n; /* face, edge or top */
          if (q < .3) { x = u * a; y = v * b; z = c; n = [0, 0, 1]; } else if (q < .88) { const e = R() < .5 ? -1 : 1; x = e * a; y = v * b; z = w * c; n = [e, 0, 0]; } else { x = u * a; y = b; z = w * c; n = [0, 1, 0]; }
          const pip = q >= .3 && q < .88 && [[.5, .5], [-.5, .5], [0, -.5], [.5, 0], [-.5, 0]].some(([p, r]) => (w - p) ** 2 + ((v - r) * 1.8) ** 2 < .045), l = lit(n[0] * k + n[1] * s, n[1] * k - n[0] * s, n[2], .5), c1 = pip ? [40, 34, 60] : D.col; y += b;
          C.add(D.x + x * k + y * s, foot + y * k - x * s, z, c1[0] * l, c1[1] * l, c1[2] * l); }
        else if (f < .76) { const [gx, gy, gz, r, teeth, th, col] = gears[R() < .7 ? 0 : 1], a = R() * TAU, tooth = Math.cos(a * teeth) > .05, out = tooth ? r : r * .86;
          if (R() < .66) { const q = Math.sqrt(R()) * r; if (q > out || q < r * .13) continue; const h = ((a / TAU * 5) % 1) - .5; if (Math.hypot(q - r * .5, h * TAU / 5 * q) < r * .17) continue;
            const rim = q > r * .74 && q < r * .8 || q < r * .22 ? .72 : 1, l = (.84 + .22 * Math.cos(a - 2.1) * q / r) * rim; C.add(gx + Math.cos(a) * q, gy + Math.sin(a) * q, gz + th, col[0] * l, col[1] * l, col[2] * l); }
          else { const l = lit(Math.cos(a), Math.sin(a), .1, .4) * .8; C.add(gx + Math.cos(a) * out, gy + Math.sin(a) * out, gz + v * th, col[0] * l, col[1] * l, col[2] * l); } }
        else if (f < .87) { const a = R() * Math.PI / 2, [x, y] = slide(a), t = R() * TAU, tie = ((a * 9) % 1) < .16 && R() < .6; if (tie) { C.add(x, y - .02, w * .12, 236, 214, 170); continue; }
          const e = u < 0 ? -1 : 1, l = lit(Math.cos(t) * .6, Math.sin(t), .5, .45); C.add(x + Math.cos(t) * .026, y + Math.sin(t) * .026, e * .125 + Math.sin(t * 2) * .012, RE[0] * l, RE[1] * l, RE[2] * l); }
        else { const z = v, a = R() * TAU, r = Math.sqrt(1 - z * z), x = Math.cos(a) * r, y = Math.sin(a) * r, l = lit(x, y, z, .42), sw = Math.sin(x * 5 + Math.sin(y * 4 + z * 2) * 2.2), hot = x * -.42 + y * .62 + z * .66 > .955, c = hot ? [255, 255, 255] : sw > .35 ? SK : sw < -.5 ? YE : CR; C.add(mx + x * .16, my + y * .16, z * .16, c[0] * (hot ? 1 : l), c[1] * (hot ? 1 : l), c[2] * (hot ? 1 : l)); } }
      return C.done(); },
    /* 3D Sand: its own glass tank, with its own sands in layers, and more pouring in */
    sand: () => { const C = cloud(), S = [[46, 43, 46], [152, 58, 36], [243, 236, 222], [128, 134, 62], [146, 92, 142], [238, 170, 150], [250, 240, 220]], X = 1.02, Z = .62, lo = -.6, rim = .52, GL = [30, 62, 60];
      const heap = (x, z) => { const d = Math.hypot(x - .12, z); return Math.max(0, .5 - d * .82) - .035 * Math.exp(-d * d * 60); }, top = (x, z) => -.16 + .05 * Math.sin(x * 2.3 + z) + heap(x, z) + .008 * Math.sin(x * 34 + Math.sin(z * 7) * 1.6) * (heap(x, z) > .02 ? 0 : 1);
      const layer = (x, y, z) => { const q = (y - lo + .022 * Math.sin(x * 5 + z * 4) + .012 * Math.sin(x * 13)) / .078; return S[Math.max(0, Math.min(6, q | 0))]; }, edge = [];
      for (const a of [-X, X]) for (const b of [-Z, Z]) edge.push([a, lo, b, a, rim, b]); for (const y of [lo, rim]) { for (const b of [-Z, Z]) edge.push([-X, y, b, X, y, b]); for (const a of [-X, X]) edge.push([a, y, -Z, a, y, Z]); }
      while (!C.full()) { const f = R(), u = R() * 2 - 1, v = R() * 2 - 1, g = .9 + R() * .2;
        if (f < .5) { const x = u * X, z = v * Z, y = top(x, z), e = .012, nx = top(x - e, z) - top(x + e, z), nz = top(x, z - e) - top(x, z + e), l = lit(nx, 2 * e, nz, .42) * g, h = heap(x, z), c = h > .015 ? S[[1, 5, 4, 1, 5, 6][Math.min(5, (h / .085) | 0)]] : S[6]; C.add(x, y, z, c[0] * l, c[1] * l, c[2] * l); }
        else if (f < .86) { const side = R() < .42, e = u < 0 ? -1 : 1, x = side ? e * X : u * X, z = side ? v * Z : Z, y = lo + R() * (top(x, z) - lo), c = layer(x, y, z), l = (side ? .74 : .94) * g; C.add(x, y, z, c[0] * l, c[1] * l, c[2] * l); }
        else if (f < .955) { const q = edge[(R() * edge.length) | 0], t = R(), j = () => gauss() * .005; C.add(q[0] + (q[3] - q[0]) * t + j(), q[1] + (q[4] - q[1]) * t + j(), q[2] + (q[5] - q[2]) * t + j(), ...GL, .9); }
        else { const t = Math.sqrt(R()), y = 1.04 - t * .72, w = .012 + .02 * t, c = S[[1, 5, 1, 4][(R() * 4) | 0]]; C.add(.12 + gauss() * w, y, gauss() * w, c[0] * g, c[1] * g, c[2] * g); } }
      return C.done(); },
    racks: () => { const C = cloud(), n = 5; while (!C.full()) { const i = (R() * n) | 0, an = (i - (n - 1) / 2) * .27, W = .24, H = .92, D = .3, f = R(); let x, y, z, c, tag = 0; const u = R() * 2 - 1, v = R() * 2 - 1;
        if (f < .62) { x = u * W; y = v * H; z = D; const row = (v * .5 + .5) * 16, fr = row % 1, un = row | 0, kind = (un * 7 + i * 3) % 5;
          if (fr < .12 || Math.abs(u) > .93) c = [30, 34, 60]; else if (kind < 3) { const gr = Math.sin(u * 60) > 0; c = gr ? [86, 96, 150] : [52, 58, 100]; } else { const ho = Math.sin(u * 44) * Math.sin(row * 26) > .1; c = ho ? [34, 38, 70] : [110, 120, 178]; } }
        else if (f < .72) { const un = (R() * 16) | 0, sl = (R() * 5) | 0; x = (.86 - sl * .13) * W + (R() - .5) * .008; y = ((un + .55) / 16 * 2 - 1) * H + (R() - .5) * .01; z = D + .012; tag = ((un * 5 + sl + i * 83) % 97) / 97 + .003; const q = (un * 3 + sl + i) % 9; c = q === 0 ? [255, 176, 60] : q < 4 ? [96, 230, 255] : [110, 255, 170]; }
        else if (f < .9) { const s = R() < .5 ? -1 : 1; x = s * W; y = v * H; z = u * D; const k = .5 + .3 * u; c = [70 * k, 78 * k, 130 * k]; }
        else { x = u * W; z = v * D; y = H; c = [96, 106, 160]; }
        const ca = Math.cos(an), sa = Math.sin(an), zz = z - 2.1; C.add(x * ca + zz * -sa * -1 * -1, y - .06, x * sa + zz * ca + 2.05, c[0], c[1], c[2], 1, tag); }
      return C.done(); },
    orbital: () => { /* hydrogen 4d, m=0: grains land where the electron is likely to be */
      const C = cloud(); while (!C.full()) { if (R() < .012) { C.add(gauss() * .02, gauss() * .02, gauss() * .02, 24, 26, 40); continue; }
        const r = R() * 22, ct = R() * 2 - 1, rad = r * r * (6 - r) * Math.exp(-r / 2), Y = 3 * ct * ct - 1, w = (r * rad) ** 2 * Y * Y; if (R() * 3300 > w) continue;
        const ph = R() * TAU, st = Math.sqrt(1 - ct * ct), k = r / 14.5, pos = rad * Y > 0, t = R() * 34; pos ? C.add(k * st * Math.cos(ph), k * ct, k * st * Math.sin(ph), 224 + t * .6, 62 + t, 44, .85) : C.add(k * st * Math.cos(ph), k * ct, k * st * Math.sin(ph), 24, 76 + t, 178 + t, .85); }
      return C.done(); },
    room: async () => { /* furniture from FengShui itself, sampled to points; never the owner's home */
      const f = await (await fetch('img/room/grains.json')).json(), b = new DataView(Uint8Array.from(atob(f.d), c => c.charCodeAt(0)).buffer), n = f.n, C = cloud(); let i = 0;
      while (!C.full()) { const o = (i % n) * 9, j = i < n ? 0 : .012; i++; const y = b.getInt16(o + 2, true) / 32767, z = b.getInt16(o + 4, true) / 32767; /* the file has a .36 tilt baked in; stand it up straight */
        C.add(b.getInt16(o, true) / 32767 + (R() - .5) * j, y * .936 + z * .352 + (R() - .5) * j, z * .936 - y * .352 + (R() - .5) * j, b.getUint8(o + 6), b.getUint8(o + 7), b.getUint8(o + 8)); }
      return C.done(); },
    voice: () => { const C = cloud(), n = 31; while (!C.full()) { const i = (R() * n) | 0, a = R() * TAU, v = R() * 2 - 1, r = .03, t = i / (n - 1), k = lit(Math.cos(a), .2, Math.sin(a), .55), cap = Math.abs(v) > .96 ? Math.sqrt(1 - ((Math.abs(v) - .96) / .04) ** 2) : 1;
        const m = (a1, b1) => (a1 + (b1 - a1) * t) * k; C.add((t * 2 - 1) * 1.28 + Math.cos(a) * r * cap, v * .92, Math.sin(a) * r * cap, m(255, 150), m(150, 92), m(84, 255), 1, i + .001); }
      return C.done(); },
    /* Piano: two octaves of keys, with bars of light falling onto them */
    keys: () => { const C = cloud(), n = 14, W = 2.3 / n, x0 = -1.15, Y = -.46, V = [183, 155, 255], Go = [255, 201, 60], IV = [250, 242, 226], EB = [52, 40, 80];
      const blacks = []; for (let i = 0; i < n - 1; i++) if ([0, 1, 3, 4, 5].includes(i % 7)) blacks.push(x0 + (i + 1) * W);
      const lit1 = { 1: V, 4: Go, 8: V, 11: Go }, mid = i => x0 + (i + .5) * W;
      /* a solid box, sampled by the size of each face you can see */
      const boxes = [], box = (x, y, z, a, b, c, col, o = {}) => boxes.push({ x, y, z, a, b, c, col, ...o, area: (a * c + a * b + b * c * .6) * (o.dense || 1) });
      for (let i = 0; i < n; i++) box(mid(i), Y, .08, W / 2 - .007, .075, .42, lit1[i] || IV, { glow: !!lit1[i] });
      blacks.forEach((x, i) => box(x, Y + .14, -.11, W * .31, .085, .23, i === 4 ? V : EB, { black: i !== 4, dense: 3.2 }));
      /* the falling notes: which key, how high it still is, how long */
      [[1, 0, .46, V], [4, .16, .3, Go], [8, .04, .62, V], [11, 0, .24, Go], [6, .62, .34, Go], [2, .86, .4, V], [12, .5, .5, V], [9, 1.02, .28, Go], [4, .84, .3, Go], [0, .4, .26, Go]].forEach(([i, up, len, col]) => box(mid(i), Y + .085 + up + len / 2, .27, W * .4, len / 2, .035, col, { glow: 1, bar: 1, dense: up ? 1.1 : 1.4 }));
      const total = boxes.reduce((t, b) => t + b.area, 0);
      while (!C.full()) { let t = R() * total, k = 0; while (t > boxes[k].area && k < boxes.length - 1) t -= boxes[k++].area; const B = boxes[k], f = R() * (B.a * B.c + B.a * B.b + B.b * B.c * .6), u = R() * 2 - 1, v = R() * 2 - 1; let x = u, y, z, sh;
        if (f < B.a * B.c) { y = 1; z = v; sh = 1; } else if (f < B.a * B.c + B.a * B.b) { y = v; z = 1; sh = B.bar ? .92 : .66; } else { x = u < 0 ? -1 : 1; y = v; z = R() * 2 - 1; sh = .5; }
        let c = B.col; if (B.black && y === 1 && (Math.abs(x) > .7 || z > .82)) c = [170, 146, 222]; if (B.bar) sh *= .9 + .25 * Math.max(0, -y) ** 3;
        C.add(B.x + x * B.a, B.y + y * B.b, B.z + z * B.c, c[0] * sh, c[1] * sh, c[2] * sh); }
      return C.done(); },
    /* Drums: the kit from in front and a little above, cream shells, chrome, gold cymbals */
    kit: () => { const C = cloud(), SH = [244, 232, 206], CH = [196, 210, 232], HD = [255, 253, 248], DK = [44, 30, 40], AU = [255, 196, 62], floor = -.9, parts = [];
      const part = (area, at) => parts.push({ area, at });
      const lean = ([x, y, z], a) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
      /* a flat round thing or a hoop: radius from r0 to r1, at height h along its own axis */
      const disc = (c, a, r0, r1, h, col, weight = 1) => part(Math.PI * (r1 * r1 - r0 * r0) * weight, () => { const t = R() * TAU, r = Math.sqrt(r0 * r0 + R() * (r1 * r1 - r0 * r0)), p = lean([Math.cos(t) * r, h, Math.sin(t) * r], a), n = lean([0, 1, 0], a); return [c[0] + p[0], c[1] + p[1], c[2] + p[2], col, lit(n[0], n[1], n[2], .66)]; });
      const wall = (c, a, r, h0, h1, col, weight = 1) => part(TAU * r * (h1 - h0) * weight, () => { const t = R() * TAU, p = lean([Math.cos(t) * r, h0 + R() * (h1 - h0), Math.sin(t) * r], a), n = lean([Math.cos(t), 0, Math.sin(t)], a); return [c[0] + p[0], c[1] + p[1], c[2] + p[2], col, lit(n[0], n[1], n[2], .52)]; });
      const rod = (a, b, w, col = CH) => part(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * w * 9, () => { const k = R(); return [a[0] + (b[0] - a[0]) * k + gauss() * w * .4, a[1] + (b[1] - a[1]) * k + gauss() * w * .4, a[2] + (b[2] - a[2]) * k + gauss() * w * .4, col, .75 + .35 * R()]; });
      const drum = (c, r, h, a) => { wall(c, a, r, -h / 2, h / 2, SH, 1.1); for (const e of [-h / 2, h / 2]) wall(c, a, r * 1.04, e - .02, e + .02, CH, 2.2); disc(c, a, 0, r * .97, h / 2, HD); disc(c, a, r * .97, r * 1.05, h / 2 + .022, CH, 2);
        for (let i = 0; i < 8; i++) { const t = (i + .5) / 8 * TAU, at = e => { const p = lean([Math.cos(t) * r * 1.03, e, Math.sin(t) * r * 1.03], a); return [c[0] + p[0], c[1] + p[1], c[2] + p[2]]; }; rod(at(-h * .25), at(h * .25), .014); } };
      const plate = (c, r, a, h = 0) => { disc(c, a, r * .14, r, h, AU, 1.3); for (const q of [.45, .7, .98]) disc(c, a, r * q - .008, r * q + .008, h + .006, [255, 232, 150], 1.6); disc(c, a, 0, r * .14, h + .035, [255, 224, 130], 2); };
      const stand = (x, y, z) => { rod([x, y, z], [x, floor + .16, z], .02); for (const d of [[-.17, .06], [.17, .06], [0, -.18]]) rod([x, floor + .16, z], [x + d[0], floor, z + d[1]], .016); };
      /* the bass drum, its front head to you */
      const K = [0, -.44, .02], P2 = Math.PI / 2;
      wall(K, P2, .46, -.2, .2, SH, 1.1); for (const e of [-.2, .2]) wall(K, P2, .475, e - .025, e + .025, CH, 2.4); disc(K, P2, 0, .44, .2, DK); disc(K, P2, .3, .34, .206, SH, 2); disc(K, P2, 0, .09, .208, AU, 2.5); disc(K, P2, .44, .48, .23, CH, 2);
      for (const s of [-1, 1]) rod([s * .36, -.66, .2], [s * .62, floor, .34], .022);
      drum([-.27, .2, -.06], .22, .22, .5); drum([.27, .2, -.06], .24, .25, .5); rod([0, .02, -.08], [-.16, .12, -.08], .022); rod([0, .02, -.08], [.16, .12, -.08], .022);
      drum([-.66, -.2, .26], .25, .14, .36); stand(-.66, -.27, .26);
      drum([.73, -.36, .2], .29, .42, .26); for (const d of [[-.28, .06], [.28, .06], [0, -.3]]) rod([.73 + d[0], -.3, .2 + d[1]], [.73 + d[0] * 1.2, floor, .2 + d[1] * 1.2], .018);
      plate([-1.02, .14, .08], .25, .24); plate([-1.02, .14, .08], .25, .24, -.06); stand(-1.02, .12, .08); rod([-1.02, .14, .08], [-1.02, .3, .12], .014);
      plate([-.66, .66, -.18], .35, .46); stand(-.66, .65, -.2);
      plate([.86, .48, -.12], .4, .46); stand(.86, .47, -.14);
      const total = parts.reduce((t, p) => t + p.area, 0), cum = []; parts.reduce((t, p) => (cum.push(t + p.area / total), t + p.area / total), 0);
      while (!C.full()) { const t = R(); let k = 0; while (k < parts.length - 1 && cum[k] < t) k++; const [x, y, z, col, sh] = parts[k].at(); C.add(x, y + .06, z, col[0] * sh, col[1] * sh, col[2] * sh); }
      return C.done(); },
    kraken: () => relief('img/kraken.webp', { w: 340, size: 1.08, depth: .3 }),
    beast: () => relief('img/beast.webp', { w: 340, size: 1.12, depth: .28, gain: 1.04 }),
    pedal: () => relief('img/lab/quack.webp', { w: 360, size: 1.04, depth: .1 }),
  };
  /* an element tile, for projects without an object of their own: "tile:Rm:#1fc98a:10:Remedy" */
  const tile = async id => { const [, s, c, n, name] = id.split(':'), k = document.createElement('canvas'), x = k.getContext('2d'); k.width = 300; k.height = 330;
    await document.fonts.load('800 150px Lexend').catch(() => {}); x.fillStyle = c; x.beginPath(); x.roundRect(4, 4, 292, 322, 26); x.fill(); x.fillStyle = '#0c0e11'; x.beginPath(); x.roundRect(20, 20, 260, 290, 14); x.fill();
    x.fillStyle = c; x.font = '800 146px Lexend, sans-serif'; x.textAlign = 'center'; x.fillText(s, 150, 216); x.fillStyle = '#f1f1ec'; x.font = '700 38px Lexend, sans-serif'; x.textAlign = 'left'; x.fillText(n, 38, 70); x.textAlign = 'center'; let f = 36; do x.font = `600 ${f--}px Lexend, sans-serif`; while (x.measureText(name).width > 236); x.fillText(name, 150, 280);
    return relief(k, { w: 300, size: .92, depth: .05, gain: 1.05 }); };
  /* a screenshot: a flat grid, one grain per patch of the picture */
  const screen = async id => { const im = await picture(id.slice(7)), n = count, w = Math.round(Math.sqrt(n * im.width / im.height)), h = Math.floor(n / w), { d } = scan(im, w, h), p = new Float32Array(n * 4), c = new Uint8Array(n * 4);
    for (let i = 0; i < w * h; i++) { p[i * 4] = ((i % w) + .5) / w * 2 - 1; p[i * 4 + 1] = 1 - (((i / w) | 0) + .5) / h * 2; c[i * 4] = d[i * 4]; c[i * 4 + 1] = d[i * 4 + 1]; c[i * 4 + 2] = d[i * 4 + 2]; c[i * 4 + 3] = 255; }
    return { p, c, n, cols: w }; };

  /* how each one stands: motion mode, grain size, glow, size, turning */
  const set = {
    lab: { m: 5, solid: 1, px: 1.1, s: 1, rot: t => [-.03, Math.sin(t * .5) * .34, 0] },
    skull: { m: 0, px: 1.2, s: .9, rot: t => [Math.sin(t * 3.1) * .035, Math.sin(t * .7) * .42, Math.sin(t * 1.55) * .03] },
    galaxy: { m: 0, px: .95, glow: .85, s: .9, rot: t => [1.02, t * .1, .12] },
    dice: { m: 0, solid: 1, px: 2.3, s: .8, rot: t => [.12, .35 + Math.sin(t * .5) * .3, 0] },
    pizza: { m: 3, solid: 1, px: 1.6, s: .82, rot: t => [.78, t * .16, 0] },
    racks: { m: 2, solid: 1, px: 1.45, s: .76, rot: t => [.1, Math.sin(t * .35) * .5, 0] },
    orbital: { m: 4, px: .9, s: .84, rot: t => [.22, t * .22, .3] },
    marble: { m: 0, solid: 1, px: 2.35, s: .86, rot: t => [.2, Math.sin(t * .4) * .45, 0] },
    sand: { m: 0, solid: 1, px: 1.9, s: .9, rot: t => [.5, .5 + Math.sin(t * .35) * .4, 0] },
    room: { m: 0, solid: 1, px: 1.8, s: .98, rot: t => [.4, .1 + Math.sin(t * .4) * .55, 0] },
    voice: { m: 1, px: 1.5, glow: .4, s: .8, rot: t => [.05, Math.sin(t * .4) * .3, 0] },
    tile: { m: 0, px: 1.25, s: .92, rot: t => [-.04, Math.sin(t * .8) * .5, 0] },
    keys: { m: 0, solid: 1, px: 2.4, s: 1.08, rot: t => [.64, -.22 + Math.sin(t * .45) * .16, 0] },
    kit: { m: 0, solid: 1, px: 2.8, s: .9, rot: t => [.34, Math.sin(t * .45) * .3, 0] },
    kraken: { m: 0, px: 1.2, s: .94, rot: t => [Math.sin(t * 1.7) * .03, Math.sin(t * .6) * .42, Math.sin(t * 1.1) * .04] },
    beast: { m: 0, px: 1.2, s: .95, rot: t => [0, Math.sin(t * .7) * .4, Math.sin(t * 1.4) * .03] },
    pedal: { m: 0, px: 1.3, s: .86, rot: t => [-.06, Math.sin(t * .55) * .45, Math.sin(t * .9) * .03 - .05] },
    screen: { m: 0, px: 1, s: 1, rot: () => [0, 0, 0] },
  };
  const kind = id => id.split(':')[0], vao = {}, ready = {};
  let count = N;
  const load = id => vao[id] ?? (vao[id] = (async () => { const k = kind(id), { p, c, n, cols } = await (k === 'tile' ? tile(id) : k === 'screen' ? screen(id) : make[id]()), v = gl.createVertexArray(), B = [gl.createBuffer(), gl.createBuffer()]; gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, B[0]); gl.bufferData(gl.ARRAY_BUFFER, p, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, B[1]); gl.bufferData(gl.ARRAY_BUFFER, c, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0);
    gl.bindVertexArray(null); ready[id] = { v, n, cols, free() { gl.deleteVertexArray(v); B.forEach(b => gl.deleteBuffer(b)); } }; })().catch(e => { delete vao[id]; console.warn('grains', id, e); throw e; }));
  const drop = id => { ready[id]?.free(); delete ready[id]; delete vao[id]; };

  /* ---------- state ---------- */
  let W, H, asp, dpr, wu; /* wu: world units per css pixel */
  const size = () => { dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75); W = root.clientWidth; H = cv.clientHeight || innerHeight; asp = W / H; wu = 2 * HALF / H; cv.width = W * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height); };
  addEventListener('resize', size); size();
  const box = el => { const r = el.getBoundingClientRect(); return { x: (r.left + r.width / 2 - W / 2) * wu, y: (H / 2 - r.top - r.height / 2) * wu, w: r.width, h: r.height, on: r.bottom > -40 && r.top < H + 40 }; };
  const st = { cur: null, next: null, t: 0, b: 0, x: 0, al: 1, fade: 0, org: [0, 0], from: null, spd: null, charge: 0, chargeTo: 0, spin: 0, yaw: 0, yawV: 0, zoom: 1, ptr: [9, 9], on: 0, onTo: 0 };
  const PACE = { object: { soft: .3, out: .5, move: 0, burst: 0, form: 1.5 }, screen: { soft: .1, out: .35, move: 0, burst: 0, form: 1.1 }, tap: { out: .32, move: 0, burst: .5, form: 1.15, span: .45 }, quick: { out: .22, move: 0, burst: .4, form: .8 }, crash: { out: .14, move: 0, burst: .95, form: 1.2 } };
  let clock = 0, last = 0, slow = 0, raf = 0;
  const ease = t => t * t * (3 - 2 * t), cl = t => Math.max(0, Math.min(1, t));

  const show = (id, el, o = {}) => {
    const c = st.next || st.cur; if (c && c.id === id && c.el === el && !o.again) return; const n = { id, el, ca: [1, .82, .36], cb: [1, 1, 1], glow: 0, ...o };
    load(id).catch(() => { if (st.next === n) { st.next = null; } n.done?.(); });
    if (still) { load(id).then(() => { st.cur = n; st.next = null; st.b = st.x = st.al = 1; st.fade = 0; n.done?.(); wake(); }).catch(() => {}); return; }
    st.from = st.cur && st.al > .05 && st.b > .02 ? { ...box(st.cur.el) } : null; st.fade = 0; if (!st.from) { st.al = 1; st.b = 0; st.x = 0; } st.b0 = st.b;
    st.next = n; st.t = 0; st.swapped = false; st.p = PACE[o.pace || (kind(id) === 'screen' ? 'screen' : 'object')]; if (!st.from && st.p.soft) st.x = 1; wake(); };
  const hide = () => { if (st.cur || st.next) { st.next = null; st.fade = 1; } };

  const step = dt => { clock += dt;
    st.charge += (st.chargeTo - st.charge) * (1 - Math.exp(-dt * (st.chargeTo > st.charge ? 2.6 : 5))); st.spin = (st.spin + dt * (.55 + 13 * st.charge ** 2)) % (TAU * 64); st.on += (st.onTo - st.on) * (1 - Math.exp(-dt * 7));
    st.yaw += st.yawV * dt; st.yawV *= Math.exp(-dt * 2.2); if (!st.held) st.yaw += (Math.round(st.yaw / TAU) * TAU - st.yaw) * (1 - Math.exp(-dt * .9)); st.zoom += (1 - st.zoom) * (1 - Math.exp(-dt * 2.4));
    if (st.fade) { st.al = Math.max(0, st.al - dt * 4.5); if (!st.al) { st.cur = null; st.fade = 0; st.b = 0; } }
    const n = st.next; if (!n) return;
    st.t += dt; const p = st.p, out = st.from || n.org ? p.out : 0, to = box(n.el), A = st.from || to, lead = out + (st.from && !n.org ? p.move : 0);
    if (!st.swapped) { if (out) st.b = st.b0 * (1 - ease(cl(st.t / out))); if (!p.soft) st.x = Math.max(0, st.x - dt * 6);
      const k = ease(cl((st.t - out * .5) / Math.max(.01, lead - out * .5))), o = n.org ? n.org() : null; st.org = o || [A.x + (to.x - A.x) * k, A.y + (to.y - A.y) * k];
      if (st.t >= lead && ready[n.id]) { if (st.cur && kind(st.cur.id) === 'screen' && st.cur.id !== n.id) drop(st.cur.id); st.cur = n; st.swapped = true; st.t = 0; st.b = 0; st.x = 0; n.boom?.(st.org); st.yaw = st.yawV = 0; } }
    else { st.x = p.soft ? 1 : 1 - (1 - cl(st.t / p.burst)) ** 3; st.b = cl((st.t - p.burst * .62) / p.form); if (!n.org) st.org = [to.x, to.y]; if (st.b >= 1) { st.next = null; n.done?.(); } }
  };
  const rot3 = ([x, y, z]) => { const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z); return new Float32Array([c * e, a * f + b * d * e, b * f - a * d * e, -c * f, a * e - b * d * f, b * e + a * d * f, d, -b * c, a * c]); };
  let blank = true;
  const draw = () => { const c = st.cur || st.next, v = c && (ready[c.id] || (st.next && ready[st.next.id])), B = c && box(c.el);
    if (!v || (!B.on && !st.next) || st.al < .01) { if (!blank) { gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); blank = true; } return false; }
    blank = false; gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const k = kind(c.id), s = set[k], scr = k === 'screen', n = st.next || c, m = Math.min(B.w, B.h) / 2, f = 1 / T15, zn = 1, zf = 20;
    gl.bindVertexArray(v.v); gl.uniformMatrix4fv(U.uPV, false, new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (zf + zn) / (zn - zf), -1, 0, 0, -7 * (zf + zn) / (zn - zf) + 2 * zf * zn / (zn - zf), 7]));
    const r = s.rot(clock); r[1] += st.yaw; gl.uniformMatrix3fv(U.uRot, false, rot3(r));
    const wide = k === 'lab' ? Math.min(B.w * .46, B.h * .8) : m; /* the ring may use the full width */
    gl.uniform2f(U.uPos, B.x, B.y); gl.uniform2f(U.uOrg, st.org[0], st.org[1]); gl.uniform2f(U.uHalf, B.w / 2 * wu, B.h / 2 * wu); gl.uniform1f(U.uS, wide * wu * s.s * st.zoom); gl.uniform1f(U.uB, st.b); gl.uniform1f(U.uX, st.x); gl.uniform1f(U.uT, clock);
    gl.uniform1f(U.uSpan, HALF * Math.min(1.1, .45 + asp * .5) * .8 * (st.next && st.p?.span || 1)); gl.uniform1f(U.uSoft, st.next && st.p?.soft ? st.p.soft * (scr ? Math.min(B.w, B.h) / 2 * wu * 1.6 : m * wu * 1.5) : 0); gl.uniform1f(U.uPx, dpr * 1.7 * Math.sqrt(N / count)); gl.uniform1f(U.uCell, scr ? B.w / v.cols * dpr : (1.05 + wide / 330) / 1.7 * (s.px || 1) * (k === 'lab' ? .9 : 1)); gl.uniform1f(U.uMode, s.m); gl.uniform1f(U.uAl, st.al); gl.uniform1f(U.uScr, scr ? 1 : 0); gl.uniform1f(U.uCh, st.charge); gl.uniform1f(U.uSpin, st.spin % TAU); gl.uniform1f(U.uAsp, asp);
    gl.uniform2f(U.uPtr, ...st.ptr); gl.uniform1f(U.uPtrOn, st.on); gl.uniform3f(U.uCa, ...n.ca); gl.uniform3f(U.uCb, ...n.cb); gl.uniform1f(U.uGlow, (s.glow || 0) * st.b + (st.p?.soft ? 0 : n.glow * (1 - st.b))); gl.uniform1f(U.uMask, 0);
    const q = scr ? v.n : Math.min(count, v.n);
    if (s.solid && st.b > .6) { /* big invisible grains first, so the far side stays hidden */
      gl.enable(gl.DEPTH_TEST); gl.colorMask(false, false, false, false); gl.uniform1f(U.uMask, 1); gl.drawArrays(gl.POINTS, 0, (q * .55) | 0); gl.colorMask(true, true, true, true); gl.depthMask(false); gl.uniform1f(U.uMask, 0); gl.drawArrays(gl.POINTS, 0, q); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); }
    else gl.drawArrays(gl.POINTS, 0, q);
    return true; };
  /* the loop rests whenever there is nothing to draw */
  const loop = now => { raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; step(dt); const busy = draw();
    if (busy && dt > .03) { if (++slow > 40 && count > N * .4) { count = (count * .8) | 0; slow = 0; } } else slow = Math.max(0, slow - .5);
    if (!busy && !st.next && !st.fade) stop(); };
  const wake = () => { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } }, stop = () => { cancelAnimationFrame(raf); raf = 0; };
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : wake()); addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); root.classList.add('nogl'); });
  addEventListener('pointermove', e => { st.ptr = [e.clientX / W * 2 - 1, 1 - e.clientY / H * 2]; st.onTo = 1; }, { passive: true });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) addEventListener(ev, () => { st.onTo = 0; }, { passive: true });

  return { st, set, load, show, hide, still, N, drop, wake, stop, kind,
    get busy() { return !!st.next; }, get current() { return st.next || st.cur; },
    charge(v) { st.chargeTo = v; wake(); },
    /* where the two beams meet: the front of the ring, in world units */
    front(el) { const B = box(el), k = Math.min(B.w * .46, B.h * .8) * wu * set.lab.s; return [B.x + Math.sin(PHI) * Math.sin(LEAN) * k, B.y - Math.sin(PHI) * Math.cos(LEAN) * k]; },
    toPx: ([x, y]) => [x / wu + W / 2, H / 2 - y / wu],
    turn(d) { st.yaw += d; }, fling(v) { st.yawV = v; },
    /* for looking at a still without waiting for a slow machine */
    debug(id, el, o = {}) { stop(); return load(id).then(() => { st.cur = { id, el, ca: [1, .82, .36], cb: [1, 1, 1], glow: 0, ...o }; st.next = null; st.b = o.b ?? 1; st.x = o.x ?? 1; st.al = 1; st.fade = 0; st.charge = o.charge ?? 0; if (o.pace) { st.p = PACE[o.pace]; st.next = st.cur; } clock = o.t ?? 2; st.spin = o.spin ?? 1; const B = box(el); st.org = o.at || [B.x, B.y]; count = N; return new Promise(r => requestAnimationFrame(() => { draw(); requestAnimationFrame(() => { draw(); r(); }); })); }); } };
})();
