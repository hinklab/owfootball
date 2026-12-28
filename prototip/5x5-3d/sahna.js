/* OWFootball 5x5 3D: sahna. Maydon, mahalla, osmon, chiroqlar, tomoshabinlar, belgilar va porlash.
   Hamma narsa kodda yasaladi, tashqi fayl yo'q. O'yin o'qlari: x maydon bo'ylab, y eniga, z balandlik.
   Sahna o'qlari: X = y, Y = z, Z = -x. */
(function () {
  'use strict';
  const T = window.THREE, { L, W, GW, GH, clamp } = window.Sim, PI = Math.PI, TAU = PI * 2;
  const mix = (a, b, k) => a + (b - a) * k, ss = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const seeded = (a) => () => ((a = (a * 16807) % 2147483647) / 2147483647);
  const V = (x, y, z) => new T.Vector3(y, z || 0, -x); // o'yindan sahnaga
  const SUN = new T.Vector3(0.42, 0.075, -1).normalize(), KEY = new T.Vector3(-0.62, 1.25, 0.72).normalize();

  /* ---------- Rasmlar ---------- */

  function fbm(size, seed, cells, oct) {
    const out = new Float32Array(size * size); let amp = 1, sum = 0;
    for (let o = 0; o < oct; o++, cells *= 2, amp *= 0.5) {
      const rnd = seeded(seed + o * 131), G = Float32Array.from({ length: cells * cells }, rnd); sum += amp;
      for (let y = 0; y < size; y++) { const fy = (y / size) * cells, y0 = fy | 0, ty = ss(fy - y0), a = (y0 % cells) * cells, b = ((y0 + 1) % cells) * cells; for (let x = 0; x < size; x++) { const fx = (x / size) * cells, x0 = fx | 0, tx = ss(fx - x0), c = x0 % cells, d = (x0 + 1) % cells, p = mix(G[a + c], G[a + d], tx), q = mix(G[b + c], G[b + d], tx); out[y * size + x] += mix(p, q, ty) * amp; } }
    }
    for (let i = 0; i < out.length; i++) out[i] = clamp((out[i] / sum - 0.5) * 1.8 + 0.5, 0, 1);
    return out;
  }
  function noiseTex() {
    const s = 256, a = fbm(s, 11, 6, 5), b = fbm(s, 23, 32, 3), c = fbm(s, 47, 12, 4), d = new Uint8Array(s * s * 4);
    for (let i = 0; i < s * s; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = 255; }
    const t = new T.DataTexture(d, s, s); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  function canvasTex(w, h, draw, o = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); if (!o.data) t.colorSpace = T.SRGBColorSpace; if (o.rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
  }

  /* ---------- Yig'uvchi: bir materialdagi hamma narsa bitta chizish buyrug'i ---------- */

  // bir nuqtadagi uchlarning normali o'rtachalanadi, sirt qirrali ko'rinmaydi
  function silliq(g) { g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e3)).join(); for (let i = 0; i < p.count; i++) { const k = key(i), a = m.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); m.set(k, a); } for (let i = 0; i < p.count; i++) { const a = m.get(key(i)), l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } }

  class Yig {
    constructor() { this.m = new Map(); }
    add(mat, g, x, y, z, ry = 0, s) {
      g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.clearGroups();
      g.applyMatrix4(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), s || new T.Vector3(1, 1, 1)));
      if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return this;
    }
    // quti: x,y markazi, z tagi; lx maydon bo'ylab, ly eniga; uv metrda
    box(mat, x, y, z, lx, ly, lz, k = 0.5) {
      const g = new T.BoxGeometry(ly, lz, lx), u = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
      for (let i = 0; i < u.count; i++) { const a = Math.abs(n.getX(i)) > 0.5 ? [p.getZ(i), p.getY(i) + lz / 2] : Math.abs(n.getY(i)) > 0.5 ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i) + lz / 2]; u.setXY(i, a[0] * k + x * 0.37, a[1] * k); }
      return this.add(mat, g, x, y, z + lz / 2);
    }
    pipe(mat, a, b, r, n = 8) { const p = V(...a), q = V(...b), d = q.clone().sub(p), g = new T.CylinderGeometry(r, r, d.length(), n); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())); g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); return this.add(mat, g, 0, 0, 0); }
    build(scene, cast = true) { const o = []; for (const [mat, gs] of this.m) { const me = new T.Mesh(T.mergeGeometries(gs), mat); me.castShadow = cast; me.receiveShadow = cast; me.matrixAutoUpdate = false; scene.add(me); o.push(me); } return o; }
  }

  /* ---------- Osmon ---------- */

  const SKY = `vec3 sky(vec3 v,sampler2D n,float t,vec3 sun){float y=max(v.y,0.);float s=max(dot(normalize(vec3(v.x,0.,v.z)),normalize(vec3(sun.x,0.,sun.z))),0.);
    vec3 c=mix(vec3(.105,.085,.135),vec3(.008,.022,.062),pow(y,.42));
    c+=vec3(1.0,.36,.095)*exp(-y*10.)*(.10+.90*pow(s,2.6));c+=vec3(.26,.085,.095)*exp(-y*4.6)*(.16+.84*s*s);c+=vec3(1.9,.85,.28)*pow(max(dot(v,sun),0.),26.)*.55;
    vec2 q=v.xz/(v.y+.16);float cl=texture2D(n,q*vec2(.055,.13)+t*.0006).r*.6+texture2D(n,q*vec2(.15,.34)-t*.001).b*.4;cl=smoothstep(.5,.78,cl)*smoothstep(.015,.14,v.y)*smoothstep(1.,.35,v.y);
    vec3 cc=mix(vec3(.040,.046,.085),vec3(1.05,.36,.16),exp(-y*5.)*(.12+.88*s*s));c=mix(c,cc,cl*.62);
    if(uKr>.5){vec3 k=uKr<1.5?mix(vec3(.060,.080,.155),vec3(.007,.016,.050),pow(y,.45)):mix(vec3(.020,.026,.046),vec3(.004,.007,.018),pow(y,.5));k+=(uKr<1.5?vec3(.40,.19,.085):vec3(.05,.055,.075))*exp(-y*12.);c=mix(k,k*1.5+vec3(.012,.012,.018),cl*.7);} // shahar: ko'k kech, respublika: tun
    vec3 g=v*170.,id=floor(g);float r=fract(sin(dot(id,vec3(12.98,78.23,37.71)))*43758.5);c+=vec3(.8,.9,1.2)*smoothstep(.32,0.,length(fract(g)-.5))*step(.9965,r)*(.6+.4*sin(t*2.+r*900.))*smoothstep(.22,.6,v.y)*(1.-cl);return c;}`;
  function buildSky(scene, noise, kor) {
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { n: { value: noise }, t: { value: 0 }, sun: { value: SUN }, uKr: kor || { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: 'varying vec3 d;uniform sampler2D n;uniform float t,uKr;uniform vec3 sun;' + SKY + 'void main(){gl_FragColor=vec4(sky(normalize(d),n,t,sun),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const s = new T.Mesh(new T.SphereGeometry(300, 40, 24), m); s.frustumCulled = false; s.renderOrder = 5; scene.add(s); return m;
  }
  function buildEnv(r, noise) {
    const s = new T.Scene(), sk = buildSky(s, noise); sk.depthWrite = true; s.children[0].material.vertexShader = 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'; s.children[0].scale.setScalar(0.2);
    const lamp = (x, y, z, k, w, h, c) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    for (const [x, z] of [[-18, 16], [18, 16], [-18, -16], [18, -16]]) lamp(x, 11, z, 26, 4, 2.6, 0xfff0dc);
    const gr = new T.Mesh(new T.CircleGeometry(55, 32), new T.MeshBasicMaterial({ color: 0x1d3a1e })); gr.rotation.x = -PI / 2; gr.position.y = -1.4; s.add(gr);
    const p = new T.PMREMGenerator(r), t = p.fromScene(s, 0.02, 0.1, 200).texture; p.dispose(); return t;
  }

  /* ---------- Maydon ---------- */

  // turf(o'yindagi nuqta, piksel eni): o't rangi va chiziqlar. Chiziqlar formula bilan chiziladi, shuning uchun yaqindan ham tiniq
  const TURF = `uniform sampler2D uN;uniform float uKr;
    float ln(float d,float w){return 1.-smoothstep(.05-w,.05+w,d);}
    vec4 turf(vec2 g,float w){vec2 a=abs(g);float n=texture2D(uN,g*.043).r,m=texture2D(uN,g*.21+.3).b,f=texture2D(uN,g*.9).g;
      vec3 c=mix(vec3(.030,.092,.024),vec3(.070,.158,.032),n*.6+m*.4);
      float sp=(g.x+${L.toFixed(1)})/4.+(m-.5)*.10+(f-.5)*.05,st=smoothstep(-.035,.035,abs(fract(sp*.5)-.5)-.25);if(uKr>1.5){float s2=smoothstep(-.03,.03,abs(fract((g.y+2.)/8.+(m-.5)*.02)-.5)-.25);st=mix(st,1.-st,s2);c*=vec3(.80,1.10,1.02);}c*=mix(vec3(.66,.77,.80),vec3(1.26,1.19,1.04),st); // o'rim yo'llari: o't ikki tomonga yotgan
      c=mix(c,c*vec3(1.35,1.12,.72),smoothstep(.58,.86,texture2D(uN,g*.085+.61).g*.45+n*.55)*(uKr<.5?.55:uKr<1.5?.22:.04));c*=.82+.36*f;
      float wr=max(smoothstep(4.6,.6,length((a-vec2(${(L - 1.2).toFixed(1)},0.))*vec2(1.,.85))),smoothstep(3.2,.2,length(g))*.55);wr=max(wr,smoothstep(1.3,0.,${W.toFixed(1)}-a.y)*.42);wr*=smoothstep(.36,.72,m*.6+f*.4+wr*.28);wr*=uKr<.5?1.:uKr<1.5?.30:.0;c=mix(c,vec3(.118,.092,.050)*(.7+.6*f),wr*.72);
      float l=0.;if(a.y<${W.toFixed(1)})l=max(l,ln(a.x,w));l=max(l,ln(abs(length(g)-3.2),w));l=max(l,1.-smoothstep(.16-w,.16+w,length(g)));
      float bx=${(L - 6).toFixed(1)};if(a.y<6.05)l=max(l,ln(abs(a.x-bx),w));if(a.x>bx-.05)l=max(l,ln(abs(a.y-6.),w));if(a.y<${GW.toFixed(1)})l=max(l,ln(abs(a.x-${(L - 0.02).toFixed(2)}),w));l=max(l,1.-smoothstep(.13-w,.13+w,length(a-vec2(bx+1.,0.))));
      l*=uKr<.5?.62+.38*smoothstep(.12,.5,f*.6+m*.4):.92;c=mix(c,vec3(.80,.80,.74),l*.9);return vec4(c,l);}`;
  function pitch(scene, noise, U) {
    const s = 1024, rnd = seeded(5), H = new Float32Array(s * s), hc = document.createElement('canvas'); hc.width = hc.height = s; const g = hc.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#1c1c1c'; g.fillRect(0, 0, s, s); g.lineCap = 'round'; // o't tolalari balandligi: normal xarita shundan
    const NT = 30000; for (let i = 0; i < NT; i++) { // pastdagi tolalar qorong'i, ustidagilari yorug': o't qalinligi ko'rinadi
      const x = rnd() * s, y = rnd() * s, a = rnd() * TAU, l = 9 + rnd() * 17, h = i / NT, v = 34 + 150 * h * h + rnd() * 62, cx = Math.cos(a), sy = Math.sin(a), bd = (rnd() - 0.5) * 7; g.strokeStyle = `rgb(${v | 0},${v | 0},${v | 0})`; g.lineWidth = 1.5 + rnd() * 1.3;
      for (const ox of [0, x > s - 28 ? -s : x < 28 ? s : 0]) { for (const oy of [0, y > s - 28 ? -s : y < 28 ? s : 0]) { if ((ox || oy) || (ox === 0 && oy === 0)) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + cx * l * 0.5 - sy * bd, y + oy + sy * l * 0.5 + cx * bd, x + ox + cx * l, y + oy + sy * l); g.stroke(); } if (!oy && !(y > s - 28 || y < 28)) break; } if (!ox && !(x > s - 28 || x < 28)) break; } }
    const D = g.getImageData(0, 0, s, s).data; for (let i = 0; i < s * s; i++) H[i] = D[i * 4] / 255;
    const nd = new Uint8Array(s * s * 4), w = s - 1; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const dx = (H[y * s + ((x + 1) & w)] - H[y * s + ((x - 1) & w)]) * 1.5, dy = (H[((y + 1) & w) * s + x] - H[((y - 1) & w) * s + x]) * 1.5, l = 1 / Math.hypot(dx, dy, 1), i = (y * s + x) * 4; nd[i] = (-dx * l * 0.5 + 0.5) * 255; nd[i + 1] = (-dy * l * 0.5 + 0.5) * 255; nd[i + 2] = (l * 0.5 + 0.5) * 255; nd[i + 3] = H[y * s + x] * 255; }
    const nt = new T.DataTexture(nd, s, s); nt.wrapS = nt.wrapT = T.RepeatWrapping; nt.magFilter = T.LinearFilter; nt.minFilter = T.LinearMipmapLinearFilter; nt.generateMipmaps = true; nt.anisotropy = 8; nt.needsUpdate = true;
    const m = new T.MeshStandardMaterial({ normalMap: nt, roughness: 0.92, envMapIntensity: 0.35, normalScale: new T.Vector2(0.8, 0.8) }), geo = new T.PlaneGeometry(2 * W + 0.4, 2 * L + 3.2); geo.rotateX(-PI / 2); const uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 2.3, -p.getZ(i) / 2.3);
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { uN: { value: noise }, uB: U.b, uKr: U.kor }); sh.vertexShader = 'varying vec2 vG;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=vec2(-position.z,position.x);'); sh.fragmentShader = 'varying vec2 vG;uniform vec3 uB;\n' + TURF + '\n' + sh.fragmentShader.replace('#include <map_fragment>', `vec4 tf=turf(vG,length(fwidth(vG))*.55);vec2 gu=vNormalMapUv;float uz=smoothstep(3.,13.,vViewPosition.z),bs=uB.x*smoothstep(1.5,7.,vViewPosition.z);float ga=texture2D(normalMap,gu,bs).a,gb=texture2D(normalMap,vec2(gu.x*.53-gu.y*.31,gu.x*.31+gu.y*.53)+.37,bs).a,gh=ga*.55+gb*.45;gh=mix(gh,.40,uz*uB.y);
      vec3 gv=inverseTransformDirection(normalize(vViewPosition),viewMatrix);float gz=pow(1.-clamp(gv.y,0.,1.),3.);
      diffuseColor.rgb=tf.rgb*mix(vec3(.20,.26,.24),vec3(1.95,1.80,1.42),smoothstep(.10,.80,gh))*mix(1.,1.28,gz);`).replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv )', 'texture2D(normalMap,vNormalMapUv,bs)').replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale*(1.-uB.z*uz);')).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.93,.62,tf.a);'); };
    const me = new T.Mesh(geo, m); me.receiveShadow = true; scene.add(me);

    // kamera atrofidagi haqiqiy o't tolalari: bo'lak kamera bilan suriladi, har tola o'z joyida qoladi
    const N = 28000, PX = 27, PZ = 14, b = new T.InstancedBufferGeometry(), bp = [], bh = []; for (let k = 0; k < 4; k++) { const a = k * 2.4 + 0.4, r = 0.016 + k * 0.012, cx = Math.cos(a) * r, cz = Math.sin(a) * r, tx = cx + Math.cos(a + 0.5) * 0.024, tz = cz + Math.sin(a + 0.5) * 0.024, wx = Math.cos(a + 1.6) * 0.0062, wz = Math.sin(a + 1.6) * 0.0062; bp.push(cx - wx, 0, cz - wz, cx + wx, 0, cz + wz, tx, [1, 0.72, 0.9, 0.58][k], tz); bh.push(0, 0, 1); }
    b.setAttribute('position', new T.Float32BufferAttribute(bp, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(new Array(12).fill([0, 1, 0]).flat(), 3)); const io = new Float32Array(N * 4); for (let i = 0; i < N; i++) { io[i * 4] = rnd() * PX; io[i * 4 + 1] = rnd() * PZ; io[i * 4 + 2] = rnd(); io[i * 4 + 3] = rnd() * TAU; }
    b.setAttribute('io', new T.InstancedBufferAttribute(io, 4)); b.instanceCount = N;
    const bm = new T.MeshLambertMaterial({ side: T.DoubleSide });
    bm.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uN: { value: noise }, uKr: U.kor, uF: U.focus, uTm: U.t, uKn: U.kn });
      sh.vertexShader = 'attribute vec4 io;uniform vec2 uF;uniform float uTm,uKn;centroid varying vec3 vC;\n' + TURF + '\n' + sh.vertexShader.replace('#include <begin_vertex>', `vec2 P=vec2(${PX}.,${PZ}.),c=mod(io.xy-uF+P*.5,P)-P*.5+uF;vec2 e=abs(c-uF)/(P*.5);float fdE=smoothstep(1.,.72,max(e.x,e.y)),hh=(.026+.030*io.z)*fdE*step(.22,fdE)*step(abs(c.x),${(W - 0.05).toFixed(2)})*step(abs(c.y),${(L - 0.02).toFixed(2)});
        vec4 tf=turf(vec2(-c.y,c.x),.02);hh*=1.-.35*tf.a;float ca=cos(io.w),sa=sin(io.w);vec3 transformed=vec3(position.x*ca-position.z*sa,position.y*hh,position.x*sa+position.z*ca);transformed.x+=position.y*.006*sin(uTm*1.7+c.x*.6+c.y*.4);transformed.xz*=step(.001,hh);transformed+=vec3(c.x,0.,c.y);vC=tf.rgb*mix(vec3(1.),mix(vec3(.55,.60,.56),vec3(1.95,1.78,1.36),position.y)*(.80+.42*fract(io.z*7.3)),fdE*mix(1.,uKn,smoothstep(3.,11.,distance(cameraPosition,vec3(c.x,0.,c.y)))));`);
      sh.fragmentShader = 'centroid varying vec3 vC;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb=clamp(vC,vec3(.01),vec3(.95));').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
    };
    const bl = new T.Mesh(b, bm); bl.frustumCulled = false; bl.receiveShadow = true; scene.add(bl); return { blades: bl };
  }

  /* ---------- Bortlar, to'r devor, darvoza ---------- */

  const ADS = [['ANOR CHOYXONASI', '#8d1830', '#ffd98a'], ['MAHALLA KUBOGI', '#123f63', '#f3ead9'], ['OWFOOTBALL', '#c41f38', '#fff4dc'], ["NON VA NAVVOT", '#d9962a', '#2a1c1c'], ['CHORSU SPORT', '#0f5f5c', '#f3ead9']];
  const ADS1 = [['SHAHAR KUBOGI', '#17386b', '#f2f5fa'], ['TRAMVAY NON', '#c9402e', '#fff2df'], ['OWFOOTBALL', '#0f7a74', '#eafaf6'], ['IPAK YO\'LI BUTSI', '#ece6d8', '#5a2a7a'], ['SOYBO\'YI SUVI', '#2f7fc4', '#f4faff']];
  const ADS2 = [['RESPUBLIKA LIGASI', '#0b1024', '#ffd05a'], ['OWFOOTBALL', '#0b1024', '#ff5a6e'], ['SHERDIL ENERGIYA', '#0b1024', '#ffb14a'], ['OLTIN VODIY BANK', '#0b1024', '#7fe6d0'], ['CHAQMOQ TELEKOM', '#0b1024', '#6fd3ff']];
  function arena(scene, U) {
    let rnd = seeded(31); const Y = new Yig();
    const adChiz = (g, A) => A.forEach(([t, bg, fg], i) => {
      const y = i * 256; g.fillStyle = bg; g.fillRect(0, y, 1024, 256); g.fillStyle = 'rgba(255,255,255,.07)'; for (let k = 0; k < 14; k++) { g.beginPath(); g.moveTo(k * 90 - 60, y + 256); g.lineTo(k * 90, y); g.lineTo(k * 90 + 30, y); g.lineTo(k * 90 - 30, y + 256); g.fill(); }
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 104px Bahnschrift, "Arial Narrow", sans-serif'; g.fillText(t, 512, y + 134, 930); g.fillStyle = 'rgba(0,0,0,.16)'; for (let k = 0; k < 40; k++) g.fillRect(rnd() * 1024, y + 180 + rnd() * 76, 20 + rnd() * 90, 2 + rnd() * 4); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y + 236, 1024, 20); g.fillRect(1018, y, 6, 256);
    }), adT = canvasTex(1024, 256 * ADS.length, (g) => adChiz(g, ADS));
    const ad = (tr) => new T.MeshStandardMaterial({ map: adT, roughness: 0.42, transparent: !!tr, envMapIntensity: 0.8, emissive: 0x000000, emissiveMap: adT }), adM = ad(), steel = new T.MeshStandardMaterial({ color: 0x7f8896, roughness: 0.42, metalness: 0.75 }), gold = new T.MeshStandardMaterial({ color: 0xe0a53c, roughness: 0.4, metalness: 0.35 }), wood = new T.MeshStandardMaterial({ color: 0x5a4232, roughness: 0.85 });
    let an = 0; // har bir bort: reklama yuzasi maydonga qaragan
    const boards = (to, mat, x0, y0, x1, y1) => { const len = Math.hypot(x1 - x0, y1 - y0), g = new T.PlaneGeometry(len, 1.06), k = an++ % ADS.length, uv = g.attributes.uv, f = clamp(len / 4, 0, 1), o = (1 - f) / 2; for (let i = 0; i < 4; i++) uv.setXY(i, o + uv.getX(i) * f, 1 - (k + 1 - uv.getY(i)) / ADS.length); const a = V(x0, y0), b = V(x1, y1), d = b.clone().sub(a); g.rotateY(Math.atan2(-d.z, d.x)); to.add(mat, g, (x0 + x1) / 2, (y0 + y1) / 2, 0.55); };
    const end = (to, mats, s) => { // darvoza ortidagi devor
      for (const q of [-1, 1]) for (const [a, b] of [[GW + 0.02, 6], [6, 10], [10, W]]) s > 0 ? boards(to, mats.ad, s * L, q > 0 ? a : -b, s * L, q > 0 ? b : -a) : boards(to, mats.ad, s * L, q > 0 ? b : -a, s * L, q > 0 ? a : -b);
      for (const q of [-1, 1]) { to.box(mats.gold, s * (L + 0.03), q * (W + GW) / 2, 1.06, 0.09, W - GW, 0.07); to.box(mats.wood, s * (L + 0.06), q * (W + GW) / 2, 0, 0.06, W - GW, 1.06); for (let y = GW + 0.05; y <= W + 0.1; y += (W - GW) / 3) to.pipe(mats.steel, [s * (L + 0.1), q * y, 0], [s * (L + 0.1), q * y, 3.9], 0.035); }
      for (const z of [2.45, 3.85]) to.pipe(mats.steel, [s * (L + 0.1), -W, z], [s * (L + 0.1), W, z], 0.022);
    };
    for (let i = 0; i < 11; i++) { const x = -L + i * 4; boards(Y, adM, x, -W, x + 4, -W); boards(Y, adM, x + 4, W, x, W); for (const s of [-1, 1]) Y.pipe(steel, [x, s * (W + 0.1), 0], [x, s * (W + 0.1), 3.9], 0.035); }
    for (const s of [-1, 1]) { Y.box(gold, 0, s * (W + 0.03), 1.06, 2 * L, 0.09, 0.07); Y.box(wood, 0, s * (W + 0.06), 0, 2 * L, 0.06, 1.06); for (const z of [2.45, 3.85]) Y.pipe(steel, [-L, s * (W + 0.1), z], [L, s * (W + 0.1), z], 0.022); }
    end(Y, { ad: adM, gold, wood, steel }, 1); Y.build(scene);
    // to'r devor
    const link = canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#c9ced6'; g.lineWidth = 3.4; for (const o of [-64, 0, 64]) { g.beginPath(); g.moveTo(o, 0); g.lineTo(o + 64, 64); g.moveTo(o + 64, 0); g.lineTo(o, 64); g.stroke(); } }, { rep: true });
    const linkM = (op) => new T.MeshStandardMaterial({ map: link, transparent: true, opacity: op, side: 2, depthWrite: false, roughness: 0.5, metalness: 0.4 }), LM = linkM(0.75);
    const net = (x0, y0, x1, y1, z0, z1, mat) => { const len = Math.hypot(x1 - x0, y1 - y0), g = new T.PlaneGeometry(len, z1 - z0), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getX(i) * len) / 0.13, (uv.getY(i) * (z1 - z0)) / 0.13); const a = V(x0, y0), b = V(x1, y1), d = b.clone().sub(a), m = new T.Mesh(g, mat); m.rotation.y = Math.atan2(-d.z, d.x); m.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); m.renderOrder = 6; scene.add(m); return m; };
    for (const s of [-1, 1]) net(-L, s * (W + 0.1), L, s * (W + 0.1), 1.1, 3.85, LM); net(L + 0.1, -W, L + 0.1, W, 2.4, 3.85, LM); for (const q of [-1, 1]) net(L + 0.1, q * GW, L + 0.1, q * W, 1.1, 2.45, LM);
    // kamera oldidagi devor: shaffof
    const nm = { ad: ad(1), gold: gold.clone(), wood: wood.clone(), steel: steel.clone() }, NY = new Yig(); for (const k in nm) { nm[k].transparent = true; nm[k].depthWrite = false; } end(NY, nm, -1); const near = NY.build(scene, false); near.forEach((m) => { m.renderOrder = 7; });
    const nl = linkM(0.1); net(-L - 0.1, -W, -L - 0.1, W, 2.4, 3.85, nl);
    // darvozalar
    const white = new T.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.28, metalness: 0.1 }), GY = new Yig(), rn = 0.055;
    for (const s of [-1, 1]) { for (const q of [-1, 1]) { GY.pipe(white, [s * L, q * (GW + rn), 0], [s * L, q * (GW + rn), GH + rn], rn, 18); GY.pipe(white, [s * L, q * (GW + rn), GH + rn], [s * (L + 1.3), q * (GW + rn), 1.5], 0.022); GY.pipe(white, [s * (L + 1.3), q * (GW + rn), 1.5], [s * (L + 1.3), q * (GW + rn), 0], 0.022); GY.pipe(white, [s * L, q * (GW + rn), 0.02], [s * (L + 1.3), q * (GW + rn), 0.02], 0.022); } GY.pipe(white, [s * L, -GW - 2 * rn, GH + rn], [s * L, GW + 2 * rn, GH + rn], rn, 18); GY.pipe(white, [s * (L + 1.3), -GW, 1.5], [s * (L + 1.3), GW, 1.5], 0.022); GY.pipe(white, [s * (L + 1.3), -GW, 0.02], [s * (L + 1.3), GW, 0.02], 0.022); }
    GY.build(scene);
    const mesh = canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(0, 0, 64, 64); }, { rep: true }), nets = [];
    for (const s of [-1, 1]) {
      const prof = [[0, GH], [1.3, 1.5], [1.34, 0.75], [1.3, 0]], pos = [], uv = [], idx = [], nu = 28, len = [0, 1.39, 2.14, 2.89], pt = (d) => { for (let k = 1; k < 4; k++) if (d <= len[k] || k === 3) { const f = (d - len[k - 1]) / (len[k] - len[k - 1]); return [mix(prof[k - 1][0], prof[k][0], f), mix(prof[k - 1][1], prof[k][1], f)]; } }, nv = 20;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const d = (j / nv) * 2.89, [x, z] = pt(d), y = -GW + (i / nu) * 2 * GW, p = V(s * (L + x), y, z); pos.push(p.x, p.y, p.z); uv.push(y / 0.11, d / 0.11); if (j && i) { const a = j * (nu + 1) + i; idx.push(a, a - 1, a - nu - 1, a - 1, a - nu - 2, a - nu - 1); } }
      for (const q of [-1, 1]) { const o = pos.length / 3, n = 8; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = (i / n) * 1.3, z = (j / n) * mix(GH, 1.5, i / n), p = V(s * (L + x), q * GW, z); pos.push(p.x, p.y, p.z); uv.push(x / 0.11, z / 0.11); if (j && i) { const a = o + j * (n + 1) + i; idx.push(a, a - 1, a - n - 1, a - 1, a - n - 2, a - n - 1); } } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const hit = { value: new T.Vector4(0, 0, 0, 0) }, dir = { value: new T.Vector3() }, m = new T.MeshStandardMaterial({ map: mesh, transparent: true, side: 2, depthWrite: false, roughness: 0.8, opacity: s > 0 ? 0.62 : 0.34, emissive: 0xffffff, emissiveMap: mesh, emissiveIntensity: 0.05 });
      m.onBeforeCompile = (sh) => { sh.uniforms.uH = hit; sh.uniforms.uD = dir; sh.vertexShader = 'uniform vec4 uH;uniform vec3 uD;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{float q=distance(position,uH.xyz);transformed+=uD*uH.w*exp(-q*q*1.6);}'); };
      const me = new T.Mesh(g, m); me.renderOrder = s > 0 ? 5 : 8; me.frustumCulled = false; scene.add(me); nets.push({ s, hit, dir, t: 9 });
    }
    const kor = (n) => { // liga ko'rinishi: reklama, bort va to'siq rangi. Respublikada bortlar yorug' ekran
      rnd = seeded(31 + n * 7); adChiz(adT.image.getContext('2d'), [ADS, ADS1, ADS2][n]); adT.needsUpdate = true;
      for (const m of [adM, nm.ad]) m.emissive.setScalar(n === 2 ? 0.9 : 0); for (const m of [gold, nm.gold]) m.color.set([0xe0a53c, 0xc9d0da, 0x2a3144][n]); for (const m of [wood, nm.wood]) m.color.set([0x5a4232, 0x4a5260, 0x1d2230][n]);
    };
    return { nets, kor, nearSet: (on) => { for (const k in nm) { nm[k].opacity = on ? (k === 'ad' ? 0.2 : 0.16) : 1; } nl.opacity = on ? 0.06 : 0.75; } };
  }

  /* ---------- Mahalla: uylar, teraklar, tog'lar, chiroqlar ---------- */

  function city(scene, noise, U) {
    let bayroqlar = null; const G0 = new T.Group(), GT = new T.Group(), GP = new T.Group(); scene.add(G0, GT, GP); // G0: mahalla uylari, GT: daraxt va tog'lar (mahalla va shahar), GP: projektor ustunlari
    const rnd = seeded(77), Y = new Yig(), R = (a, b) => a + rnd() * (b - a), S = (o) => { const { roughness, metalness, envMapIntensity, ...q } = o, m = new T.MeshLambertMaterial(q); // projektorlar faqat maydonga qaragan: uylarga alacakaranlik va chiroqlar shu'lasi tushadi
      m.onBeforeCompile = (sh) => { sh.vertexShader = 'varying vec3 vSh;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSh=position;'); sh.fragmentShader = 'varying vec3 vSh;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'float dq=length(vSh.xz*vec2(1.,.72));float yq=smoothstep(52.,17.,dq);outgoingLight*=mix(vec3(.26,.27,.36),vec3(.78,.74,.68),yq)*(.55+.45*smoothstep(0.,1.6,vSh.y));outgoingLight+=diffuseColor.rgb*vec3(1.,.50,.20)*.34*exp(-max(0.,vSh.y-.2)*.42)*smoothstep(64.,26.,dq);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'shahar'; return m; };
    const plaster = (a, b) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '40,22,20' : '255,236,205'},${0.03 + rnd() * 0.05})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 70, 6 + rnd() * 34, rnd() * 3, 0, 7); g.fill(); } const q = g.createLinearGradient(0, h, 0, h * 0.62); q.addColorStop(0, b); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,20,18,.35)'; for (let i = 0; i < 9; i++) { g.lineWidth = 0.6 + rnd(); g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 7; k++) g.lineTo((x += (rnd() - 0.5) * 40), (y += rnd() * 26)); g.stroke(); } }, { rep: true });
    const walls = [S({ map: plaster('#b98d6c', 'rgba(60,30,24,.55)') }), S({ map: plaster('#cbb193', 'rgba(70,40,30,.5)') }), S({ map: plaster('#9f7258', 'rgba(50,24,20,.55)') })], clay = S({ map: plaster('#8d6549', 'rgba(40,20,16,.6)') });
    const slate = S({ map: canvasTex(256, 256, (g) => { for (let x = 0; x < 256; x += 16) { const q = g.createLinearGradient(x, 0, x + 16, 0); q.addColorStop(0, '#4c4a52'); q.addColorStop(0.5, '#8b8a92'); q.addColorStop(1, '#4c4a52'); g.fillStyle = q; g.fillRect(x, 0, 16, 256); } g.fillStyle = 'rgba(20,14,20,.4)'; for (let y = 0; y < 256; y += 64) g.fillRect(0, y, 256, 4); }, { rep: true }), roughness: 0.75 });
    const wood = S({ color: 0x4a2f22 }), turq = S({ color: 0x1f8f8a, roughness: 0.5 }), dark = S({ color: 0x1b1a22, roughness: 0.4 }), lit = new T.MeshBasicMaterial({ color: new T.Color(1.9, 0.98, 0.36) }), lit2 = new T.MeshBasicMaterial({ color: new T.Color(1.05, 0.98, 0.78) }), steel = S({ color: 0x59606c, metalness: 0.6, roughness: 0.5 });
    // yerlar
    const gt = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#5d4a40'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = rnd(); g.fillStyle = v < 0.5 ? `rgba(30,20,20,${0.05 + rnd() * 0.12})` : `rgba(200,170,140,${0.03 + rnd() * 0.08})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 1 + rnd() * 9, 1 + rnd() * 5, rnd() * 3, 0, 7); g.fill(); } }, { rep: true });
    const gm = S({ map: gt }), gp = new T.PlaneGeometry(420, 420); gp.rotateX(-PI / 2); { const u = gp.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * 60, u.getY(i) * 60); } const gme = new T.Mesh(gp, gm); gme.position.set(0, -0.03, -40); G0.add(gme);
    // uy: x0 maydonga qaragan devori
    const win = (x, y, z, w, h, side) => { const on = rnd() < 0.62; if (side) { Y.box(on ? (rnd() < 0.8 ? lit : lit2) : dark, x, y, z, w, 0.06, h); Y.box(wood, x, y - side * 0.05, z - 0.08, w + 0.24, 0.06, 0.08); Y.box(wood, x, y - side * 0.05, z, 0.05, 0.06, h); } else { Y.box(on ? (rnd() < 0.8 ? lit : lit2) : dark, x, y, z, 0.06, w, h); Y.box(wood, x - 0.05, y, z - 0.08, 0.1, w + 0.24, 0.08); Y.box(wood, x - 0.05, y, z + h, 0.1, w + 0.24, 0.08); for (const q of [-0.5, 0, 0.5]) Y.box(wood, x - 0.05, y + q * w, z, 0.06, 0.06, h); Y.box(wood, x - 0.05, y, z + h * 0.62, 0.06, w, 0.05); } };
    const gable = (x, y, z, lx, ly, h) => { const g = new T.BufferGeometry(), a = ly / 2 + 0.45, b = lx / 2 + 0.45, P = [[-b, -a, 0], [-b, a, 0], [0, a, h], [0, -a, h], [b, -a, 0], [b, a, 0]].map((p) => V(p[0], p[1], p[2])), quad = (i, j, k, l) => [i, j, k, i, k, l], id = [...quad(0, 1, 2, 3), ...quad(5, 4, 3, 2)], tri = [0, 3, 4, 1, 5, 2], pos = [], uv = []; for (const i of [...id, ...tri]) { pos.push(P[i].x, P[i].y, P[i].z); uv.push(P[i].x * 0.6, P[i].z * 0.4); } g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); Y.add(slate, g, x, y, z); };
    slate.side = 2;
    const house = (x, y, lx, ly, h, side) => {
      const w = walls[(rnd() * 3) | 0]; Y.box(w, x + lx / 2, y, 0, lx, ly, h, 0.22); Y.box(clay, x + lx / 2, y, 0, lx + 0.12, ly + 0.12, 0.5, 0.22);
      const two = h > 5; for (let f = 0; f < (two ? 2 : 1); f++) for (let q = -ly / 2 + 1.5; q < ly / 2 - 1; q += R(2.2, 3)) win(x - 0.02, y + q, 1.1 + f * 2.8, 1.1, 1.35);
      if (side) for (let q = 1.6; q < lx - 1; q += 2.8) win(x + q, y - side * (ly / 2 + 0.02), 1.1, 1.1, 1.3, side);
      if (rnd() < 0.62) gable(x + lx / 2, y, h, lx, ly, R(1.2, 2)); else { Y.box(w, x + lx / 2, y, h, lx + 0.3, ly + 0.3, 0.28, 0.22); if (rnd() < 0.6) { Y.pipe(steel, [x + 1.5, y + 1, h], [x + 1.5, y + 1, h + 2.2], 0.03); const d = new T.SphereGeometry(0.55, 14, 6, 0, TAU, 0, 0.9); d.rotateX(-0.9); Y.add(steel, d, x + 1.5, y + 1, h + 0.7); } }
      if (rnd() < 0.5) Y.box(clay, x + lx * 0.6, y + ly * 0.22, h, 0.5, 0.5, 2.1, 0.22);
    };
    for (let y = -78; y < 78;) { const ly = R(8, 15); house(R(36, 41), y + ly / 2, R(7, 11), ly, rnd() < 0.35 ? R(5.6, 6.6) : R(3, 3.9)); y += ly + R(0.6, 3.4); }
    for (let y = -90; y < 90;) { const ly = R(10, 18); house(R(56, 66), y + ly / 2, 10, ly, R(4, 9)); y += ly + R(1, 5); }
    for (const s of [-1, 1]) for (let x = -14; x < 34;) { const lx = R(8, 13); house(x, s * R(31, 35), lx, R(8, 11), R(3, 4.4), s); x += lx + R(1, 3.4); }
    // paxsa devor va zangori darvozalar
    for (let y = -46; y < 46; y += 11.5) { const gate = Math.abs(y + 23) < 1 || Math.abs(y - 11.5) < 1; if (gate) { Y.box(clay, 32, y + 1.6, 0, 0.45, 3.2, 2.5, 0.22); Y.box(clay, 32, y + 9.6, 0, 0.45, 3.8, 2.5, 0.22); Y.box(turq, 32, y + 5.45, 0, 0.14, 4.5, 2.9, 0.22); for (let k = 0; k < 4; k++) Y.box(wood, 31.9, y + 3.8 + k * 1.1, 0.25, 0.08, 0.1, 2.3); Y.box(slate, 32, y + 5.45, 2.95, 1.3, 5.4, 0.12); } else { Y.box(clay, 32, y + 5.75, 0, 0.45, 11.5, 2.3, 0.22); Y.box(slate, 32, y + 5.75, 2.3, 0.75, 11.5, 0.1); } }
    for (const s of [-1, 1]) for (let x = -20; x < 32; x += 13) { Y.box(clay, x + 6.5, s * 25, 0, 13, 0.45, 2.3, 0.22); Y.box(slate, x + 6.5, s * 25, 2.3, 13, 0.75, 0.1); }
    // choyxona ayvoni: maydon burchagida
    { const x = 28.5, y = 16.5; Y.box(wood, x, y, 0, 5, 8, 0.45); Y.box(slate, x, y, 3.1, 6, 9.2, 0.14); Y.box(wood, x, y, 2.9, 5.6, 8.8, 0.2); for (const a of [-2.3, 2.3]) for (const b of [-3.8, -1.27, 1.27, 3.8]) Y.pipe(wood, [x + a, y + b, 0.4], [x + a, y + b, 3], 0.09, 10); Y.box(clay, x + 2.45, y, 0, 0.1, 8, 3); for (let k = 0; k < 4; k++) { Y.box(lit, x + 2.36, y - 2.7 + k * 1.8, 1.25, 0.05, 1.1, 1.05); Y.box(wood, x + 2.33, y - 2.7 + k * 1.8, 1.25, 0.05, 0.05, 1.05); Y.box(wood, x + 2.33, y - 2.7 + k * 1.8, 1.85, 0.05, 1.1, 0.05); } Y.box(turq, x, y - 1.6, 0.45, 2, 1.6, 0.4); Y.box(turq, x, y + 1.8, 0.45, 2, 1.6, 0.4); }
    // minora va gumbaz: uzoqda
    { const x = 118, y = -44, tile = S({ color: 0x1fa09a, roughness: 0.35 }), br = S({ map: plaster('#a77f5f', 'rgba(60,34,26,.4)') }); Y.box(br, x + 8, y, 0, 18, 26, 13, 0.12); Y.box(br, x - 1.6, y, 0, 2, 13, 19, 0.12); Y.box(dark, x - 2.7, y, 0, 0.3, 6.4, 13); const dr = new T.CylinderGeometry(6.6, 6.8, 6, 28); Y.add(br, dr, x + 8, y, 16); const pts = []; for (let i = 0; i <= 20; i++) { const a = (i / 20) * PI * 0.5; pts.push(new T.Vector2(Math.cos(a) ** 0.82 * 7.2 * (1 + 0.1 * Math.sin(a * 2)), Math.sin(a) * 9.5)); } Y.add(tile, new T.LatheGeometry(pts, 32), x + 8, y, 19); for (const q of [-1, 1]) { Y.add(br, new T.CylinderGeometry(1.1, 1.75, 30, 18), x - 1.6, y + q * 10, 15); Y.add(tile, new T.CylinderGeometry(1.7, 1.2, 1.4, 18), x - 1.6, y + q * 10, 30.4); Y.add(tile, new T.SphereGeometry(1.15, 16, 10), x - 1.6, y + q * 10, 32); Y.add(lit, new T.CylinderGeometry(1.24, 1.24, 0.7, 18), x - 1.6, y + q * 10, 29); } }
    // skameykalar (tribuna)
    Y.build(G0, false); const SY = new Yig(), plank = S({ color: 0x7c5a3e, roughness: 0.8 }), seats = [];
    const stand = (x, y, len, rows, ang) => { const c = Math.cos(ang), s = Math.sin(ang); for (let k = 0; k < rows; k++) { const off = k * 0.85, z = 0.45 + k * 0.42, px = x + c * off, py = y + s * off, along = Math.abs(c) > 0.5; SY.box(plank, px, py, z - 0.05, along ? 0.36 : len, along ? len : 0.36, 0.05); SY.box(plank, px - c * 0.42, py - s * 0.42, z - 0.46, along ? 0.4 : len, along ? len : 0.4, 0.05); for (let q = -len / 2 + 0.3; q <= len / 2; q += 2.4) SY.pipe(steel, along ? [px, py + q, 0] : [px + q, py, 0], along ? [px, py + q, z] : [px + q, py, z], 0.03, 6); for (let q = -len / 2 + 0.35; q < len / 2 - 0.2; q += 0.62) if (rnd() < 0.8) seats.push([along ? px : px + q + R(-0.08, 0.08), along ? py + q + R(-0.08, 0.08) : py, z, ang]); } };
    stand(L + 3.4, -8.3, 10, 4, 0); stand(L + 3.4, 6.2, 9, 4, 0); for (const s of [-1, 1]) { stand(-9, s * (W + 1.5), 9, 2, (s * PI) / 2); stand(4, s * (W + 1.5), 10, 2, (s * PI) / 2); stand(16, s * (W + 1.5), 8, 2, (s * PI) / 2); }
    SY.build(scene, false);

    // tomoshabinlar
    const joy = U.joy, cm = (o, ust, H) => { const m = new T.MeshLambertMaterial(o); m.customProgramCacheKey = () => 'olomon' + (ust ? 1 : H ? 'b' + H.y.toFixed(3) + H.z.toFixed(3) : 0); m.onBeforeCompile = (sh) => { sh.uniforms.uJ = joy; sh.uniforms.uTm = U.t; sh.fragmentShader = 'varying vec3 vK;varying float vH;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (ust ? 'float a1=fract(vH*7.31),a2=fract(vH*13.7);vec3 k0=diffuseColor.rgb;if(a1<.13)diffuseColor.rgb=mix(k0,vec3(.72,.70,.64),step(.5,fract(vK.y*13.)));else if(a1<.42)diffuseColor.rgb=mix(k0*.35,k0,step(vK.t0,.0));else if(a1<.60)diffuseColor.rgb=mix(k0,k0*.3+.02,smoothstep(.016,.010,abs(vK.x)));if(a2>.62){float sf=smoothstep(.0,.02,vK.y-.575)*step(abs(vK.x),.17);diffuseColor.rgb=mix(diffuseColor.rgb,mix(a2>.82?vec3(.80,.46,.02):vec3(.62,.02,.05),a2>.82?vec3(.02,.05,.16):vec3(.8,.8,.78),step(.5,fract(vK.x*16.))),sf);}'.replace('step(vK.t0,.0)', 'step(.36,vK.y)') : H ? `{vec3 q=vK-vec3(0.,${H.y.toFixed(4)},${H.z.toFixed(4)});if(length(q)<.17&&q.z<-.02){float ax=abs(q.x);float kz=smoothstep(.012,.006,length(vec2(ax-.032,(q.y-.0)*1.5)));float qo=smoothstep(.0065,.003,abs(q.y-.022+ax*.08))*smoothstep(.012,.016,ax)*smoothstep(.056,.048,ax);float og=smoothstep(.006,.002,abs(q.y+.072))*smoothstep(.026,.020,ax);diffuseColor.rgb*=1.-.86*max(kz,max(qo*.8,og*.62));diffuseColor.rgb*=1.-.30*smoothstep(.03,.012,length(vec2(ax-.032,(q.y-.008)*1.1)));if(fract(vH*5.7)<.42)diffuseColor.rgb*=1.-.68*smoothstep(-.045,-.062,q.y-ax*.35)*(1.-og);}}` : '') + 'diffuseColor.rgb*=.42+.58*smoothstep(-.35,.55,vK.y);'); sh.vertexShader = 'varying vec3 vK;varying float vH;uniform float uJ,uTm;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=position;vH=fract(sin(instanceMatrix[3].x*3.17+instanceMatrix[3].z*7.93)*917.3);{float h=fract(sin(instanceMatrix[3].x*12.9+instanceMatrix[3].z*78.2)*4375.);float up=smoothstep(.0,.5,position.y);transformed.y+=uJ*abs(sin(uTm*(5.+2.*h)+h*20.))*.24;transformed.x+=up*(.008*sin(uTm*(.8+h)+h*30.)+uJ*.04*sin(uTm*7.+h*9.));}'); }; return m; };
    const CL = [0xb3243c, 0xe7dfd0, 0x24548f, 0x2f3340, 0xd49a34, 0x5e6b78, 0x7c2f33, 0x1c7f7b, 0x3f4b3a, 0xc9c2b4], TR = [0x23252e, 0x2f3542, 0x4a4038, 0x1f2a3d, 0x5a5348], SK = [0xd3a07a, 0xb97f58, 0xe0b492, 0x94603f], HR = [0x1b1512, 0x2c1c13, 0x14100f, 0x8d8a86, 0x3b3f4c, 0x14100f];
    const kinds = ['egik', 'otir', 'tik', 'otir'], hairs = [0, 4, 0, 3], M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(), col = new T.Color(), joylar = [], eskilar = [];
    kinds.forEach((kd, i) => {
      const my = seats.filter((_, k) => k % kinds.length === i && (kd !== 'tik' || k % 8 < 4)), G = window.Tana.crowdGeo(kd, hairs[i]), sets = [[G.ust, CL], [G.past, TR], [G.teri, SK], [G.soch, HR]];
      const pick = my.map(() => [rnd(), rnd(), rnd(), rnd()]); my.forEach(([x, y, z, a], n) => joylar.push([V(x, y, z), -a + PI + (pick[n][2] - 0.5) * 0.5, 0.93 + pick[n][3] * 0.12, pick[n][0]]));
      sets.forEach(([g, pal], j) => { const im = new T.InstancedMesh(g, cm({}, j === 0, j === 2 ? G.bosh : null), my.length); im.frustumCulled = false; my.forEach(([x, y, z, a], n) => { const sc = 0.93 + pick[n][3] * 0.12; one.setScalar(sc); q.setFromEuler(e.set(0, -a + PI + (pick[n][2] - 0.5) * 0.5, 0)); M.compose(V(x, y, z - (kd === 'tik' ? 0.45 : 0)), q, one); im.setMatrixAt(n, M); im.setColorAt(n, col.set(pal[(pick[n][j % 4] * pal.length) | 0])); }); scene.add(im); eskilar.push(im); });
    });
    if (window.Muxlis) window.Muxlis.qur(scene, { joy, t: U.t }, joylar, eskilar); // muxlis.js faqat sinov sahifasida bor
    { // telefon chaqnashlari va jamoa bayroqlari
      const fp = [], fh = []; seats.forEach(([x, y, z], i) => { if (i % 3) return; fp.push(y, z + 0.75, -x); fh.push(rnd()); }); const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setAttribute('h', new T.Float32BufferAttribute(fh, 1));
      const fo = new T.Points(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTm: U.t, uJ: joy, H: U.vh }, vertexShader: 'attribute float h;uniform float uTm,uJ,H;varying float k;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;float q=uTm*2.2+h*37.,s=fract(sin(floor(q)*12.9+h*781.)*4375.5);k=step(mix(.9965,.86,uJ),s)*smoothstep(.0,.08,fract(q))*smoothstep(.34,.10,fract(q));gl_PointSize=k*H*1.1/-m.z;}', fragmentShader: 'varying float k;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(5.,5.2,5.8)*pow(max(0.,1.-r),4.)*k,1.);}' })); fo.frustumCulled = false; fo.renderOrder = 6; scene.add(fo);
      const BY = [[L + 6.2, -13.8, 0], [L + 6.2, -3.1, 1], [L + 6.2, 11.4, 0], [L + 6.2, 1.9, 0], [-4.2, W + 2.9, 1], [10, W + 2.9, 0], [-4.2, -W - 2.9, 0], [10, -W - 2.9, 1], [20.6, W + 2.9, 1], [20.6, -W - 2.9, 0]], bg = new T.PlaneGeometry(1.55, 1, 12, 4); bg.translate(0.775, 0, 0); const FY = new Yig();
      const ft = canvasTex(512, 160, (g) => { g.fillStyle = '#12294f'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#f4b400'; g.fillRect(0, 56, 256, 48); g.beginPath(); g.arc(128, 80, 44, 0, 7); g.fillStyle = '#12294f'; g.fill(); g.fillStyle = '#f4b400'; g.font = '700 44px Bahnschrift, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OW', 128, 84); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#e9ebf0' : '#b81d35'; g.fillRect(256, i * 40, 256, 40); } });
      bayroqlar = (r, b) => { // r: raqib, b: siz (null: Anorzor)
        const g = ft.image.getContext('2d'); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? r.shirt : r.zar; g.fillRect(256, i * 40, 256, 40); }
        g.fillStyle = b ? b.shirt : '#12294f'; g.fillRect(0, 0, 256, 160); g.fillStyle = b ? b.zar : '#f4b400'; g.fillRect(0, 56, 256, 48); if (!b) { g.beginPath(); g.arc(128, 80, 44, 0, 7); g.fillStyle = '#12294f'; g.fill(); g.fillStyle = '#f4b400'; g.font = '700 44px Bahnschrift, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OW', 128, 84); } ft.needsUpdate = true; };
      BY.forEach(([x, y, k], i) => { const uv = bg.clone(), u = uv.attributes.uv; for (let j = 0; j < u.count; j++) u.setX(j, (u.getX(j) + k) / 2); const m = new T.MeshLambertMaterial({ map: ft, side: 2 }); m.onBeforeCompile = (sh) => { sh.uniforms.uTm = U.t; sh.uniforms.uJ = joy; sh.uniforms.uK = { value: i * 1.7 }; sh.vertexShader = 'uniform float uTm,uJ,uK;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat w=position.x/1.55,ph=uTm*(3.4+uJ*3.)+uK-position.x*4.2;transformed.z+=sin(ph)*.20*w;transformed.y+=sin(ph*.7+1.)*.07*w-.16*w*w;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(-cos(uTm*(3.4+uJ*3.)+uK-position.x*4.2)*.84*position.x/1.55,0.,1.));'); }; m.customProgramCacheKey = () => 'bayroq'; const me = new T.Mesh(uv, m); me.position.copy(V(x, y, 3.75)); me.rotation.y = 0.25 * Math.sin(i * 2.3); me.frustumCulled = false; scene.add(me); FY.pipe(steel, [x, y, 0], [x, y, 4.3], 0.022, 6); }); FY.build(scene, false);
    }

    // teraklar
    const leaf = new T.MeshBasicMaterial({ color: 0x101c0f }); // ichki qorong'i hajm, barglar uning ustida
    const bargT = canvasTex(256, 256, (g) => { const r3 = seeded(41); g.clearRect(0, 0, 256, 256); for (let i = 0; i < 150; i++) { const a = r3() * TAU, d = Math.sqrt(r3()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, l = 11 + r3() * 10, w = l * (0.42 + r3() * 0.2), v = 90 + (i / 150) * 120 + r3() * 45; g.save(); g.translate(x, y); g.rotate(r3() * TAU); const q = g.createLinearGradient(0, -w, 0, w); q.addColorStop(0, `rgb(${v},${v},${v})`); q.addColorStop(0.5, `rgb(${v * 0.9},${v * 0.9},${v * 0.9})`); q.addColorStop(0.52, `rgb(${v * 0.66},${v * 0.66},${v * 0.66})`); q.addColorStop(1, `rgb(${v * 0.74},${v * 0.74},${v * 0.74})`); g.fillStyle = q; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.2, -w * 1.3, l, 0); g.quadraticCurveTo(-l * 0.2, w * 1.3, -l, 0); g.fill(); g.restore(); } }, { data: true });
    const tg = new T.IcosahedronGeometry(1, 4), tp = tg.attributes.position, r1 = seeded(9), lump = Array.from({ length: 26 }, () => new T.Vector3(r1() - 0.5, r1() * 2 - 1, r1() - 0.5).normalize()), tv = new T.Vector3(); for (let i = 0; i < tp.count; i++) { tv.fromBufferAttribute(tp, i); let k = 0.82; for (const l of lump) k += 0.2 * Math.max(0, tv.dot(l) - 0.86) / 0.14; const up = (tv.y + 1) / 2, rad = Math.sin(PI * Math.pow(up, 0.62)) * 0.5 + 0.12; k *= 0.95 + 0.1 * Math.abs(Math.sin(Math.round(tv.x * 90) * 12.9 + Math.round(tv.y * 90) * 78.2 + Math.round(tv.z * 90) * 37.7) * 43.7 % 1); tp.setXYZ(i, tv.x * k * (0.55 + rad), tv.y * (0.9 + 0.1 * k), tv.z * k * (0.55 + rad)); } silliq(tg);
    const trees = []; for (let i = 0; i < 34; i++) trees.push([R(47, 54), -84 + i * 5 + R(-1, 1), R(11, 17), 0.115]); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) trees.push([-12 + i * 6 + R(-1, 1), s * R(27, 29), R(7, 12), 0.13]); for (const [x, y] of [[27.5, -17], [29, 3], [28.5, -21], [30, 24]]) trees.push([x, y, R(4.5, 6), 0.36]);
    const ti = new T.InstancedMesh(tg, leaf, trees.length), TY = new Yig(); trees.forEach(([x, y, h, w], i) => { M.compose(V(x, y, h * 0.56), q.setFromEuler(e.set(0, rnd() * 6, 0)), one.set(h * w * (w > 0.3 ? 0.72 : 0.84), h * (w > 0.3 ? 0.39 : 0.45), h * w * (w > 0.3 ? 0.72 : 0.84))); ti.setMatrixAt(i, M); ti.setColorAt(i, col.setRGB(1, 1, 1)); TY.add(wood, new T.CylinderGeometry(0.09, 0.17, h * 0.3, 8), x, y, h * 0.15); }); ti.frustumCulled = false; GT.add(ti); TY.build(GT, false);
    { // barg to'dalari: kameraga qaragan kartalar, yorug'ligi toj yuzasining yo'nalishidan
      const at1 = [], at2 = [], at3 = [], r4 = seeded(63); trees.forEach(([x, y, h, w], ti2) => {
        const tup = w > 0.3, n = tup ? 330 : 124, yR = h * 0.47, hue = r4(); for (let i = 0; i < n; i++) { const u = r4() * 2 - 1, a = r4() * TAU, up = (u + 1) / 2, rad = tup ? Math.sqrt(1 - u * u) : (Math.sin(PI * Math.pow(up, 0.62)) * 0.5 + 0.12) * 1.05 + 0.32 * Math.sqrt(1 - u * u), k = 0.74 + 0.34 * r4(), rr = rad * k * h * w * (tup ? 1.0 : 1.12);
          const nx = Math.cos(a) * Math.sqrt(1 - u * u * 0.6), nz = Math.sin(a) * Math.sqrt(1 - u * u * 0.6), ny = u * (tup ? 0.9 : 0.55) + 0.12, nl = Math.hypot(nx, ny, nz); at1.push(y + Math.cos(a) * rr, h * 0.56 + u * yR * (0.94 + 0.1 * r4()), -x + Math.sin(a) * rr, (tup ? 0.62 : 0.80) * (0.75 + 0.6 * r4()) * (h > 9 ? 1.15 : 0.9)); at2.push(nx / nl, ny / nl, nz / nl, r4() * TAU); at3.push((k - 0.74) / 0.34, hue, up); } });
      const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('p1', new T.InstancedBufferAttribute(new Float32Array(at1), 4)); g.setAttribute('p2', new T.InstancedBufferAttribute(new Float32Array(at2), 4)); g.setAttribute('p3', new T.InstancedBufferAttribute(new Float32Array(at3), 3));
      const bm = new T.ShaderMaterial({ alphaToCoverage: true, uniforms: { b: { value: bargT }, uTm: U.t, sun: { value: SUN }, fogC: { value: scene.fog.color }, fogD: { value: scene.fog.density } },
        vertexShader: `attribute vec4 p1,p2;attribute vec3 p3;uniform float uTm;uniform vec3 sun;varying vec2 v;varying vec3 c;varying float f;
          void main(){v=position.xy*.5+.5;vec3 q=p1.xyz;float s=sin(uTm*.8+q.x*.5+q.z*.3)*.5+sin(uTm*1.9+q.y*1.3+q.x)*.25;q.x+=s*.012*q.y;float a=p2.w+s*.10,ca=cos(a),sa=sin(a);vec4 m=viewMatrix*vec4(q,1.);m.xy+=mat2(ca,sa,-sa,ca)*position.xy*p1.w;m.z+=.3;gl_Position=projectionMatrix*m;f=-m.z;
            vec3 n=p2.xyz,g=mix(vec3(.040,.082,.022),vec3(.074,.098,.026),p3.y);vec3 toF=normalize(vec3(-q.x,6.,-q.z));float d=length(q.xz);
            vec3 l=vec3(.40,.50,.78)*(.34+.42*n.y)+vec3(1.,.93,.80)*max(0.,dot(n,toF))*2.1*smoothstep(74.,20.,d)*mix(1.,.45,smoothstep(2.,12.,q.y))+vec3(1.5,.62,.24)*pow(max(0.,dot(n,sun)*.6+.4),2.)*1.5*smoothstep(.1,.9,p3.z);
            c=g*l*mix(.32,1.12,p3.x);}`,
        fragmentShader: `varying vec2 v;varying vec3 c;varying float f;uniform sampler2D b;uniform vec3 fogC;uniform float fogD;
          void main(){vec4 t=texture2D(b,v);float a=smoothstep(.36,.36+max(fwidth(t.a),.08),t.a);if(a<.05)discard;float l=t.r/max(t.a,.2);vec3 o=c*(.30+1.75*l*l);float e=1.-exp(-fogD*fogD*f*f);gl_FragColor=vec4(mix(o,fogC,e),a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          }` });
      const me = new T.Mesh(g, bm); me.frustumCulled = false; me.renderOrder = 1; GT.add(me);
    }

    // tog'lar: ikki qavat
    for (const [dist, h0, h1, c0, c1, sd] of [[250, 24, 44, '#2b2c44', '#5a4150', 3], [205, 10, 22, '#1c2036', '#33304a', 8]]) { const r2 = seeded(sd), n = 90, pos = [], cl = [], idx = [], a = new T.Color(c0), b = new T.Color(c1), ph = [r2() * 9, r2() * 9, r2() * 9]; for (let i = 0; i <= n; i++) { const an = mix(-1.35, 1.35, i / n), rg = 0.5 + 0.5 * Math.sin(an * 7 + ph[0]) * Math.sin(an * 3.1 + ph[1]), h = h0 + (h1 - h0) * rg + (r2() - 0.5) * 5 + 4 * Math.sin(an * 23 + ph[2]); const p = V(Math.cos(an) * dist, Math.sin(an) * dist, h), q2 = V(Math.cos(an) * dist, Math.sin(an) * dist, -4); pos.push(p.x, p.y, p.z, q2.x, q2.y, q2.z); cl.push(a.r, a.g, a.b, b.r, b.g, b.b); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cl, 3)); g.setIndex(idx); const me = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: 2, fog: false })); me.frustumCulled = false; GT.add(me); }

    // projektorlar
    const glow = canvasTex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.15, 'rgba(255,246,228,.55)'); q.addColorStop(0.45, 'rgba(255,220,170,.12)'); q.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), PY = new Yig(), lampM = new T.MeshBasicMaterial({ color: new T.Color(9, 8.2, 7), fog: false }), box = S({ color: 0x2b2f3a, metalness: 0.5 });
    const cone = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 v;varying vec3 n,e;void main(){v=uv;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec2 v;varying vec3 n,e;void main(){float f=pow(clamp(abs(dot(normalize(n),normalize(e))),0.,1.),1.6);gl_FragColor=vec4(vec3(1.,.86,.66)*f*pow(clamp(v.y,0.,1.),2.2)*.16,1.);}' });
    for (const [x, y] of [[-13, -17.6], [-13, 17.6], [15, -17.6], [15, 17.6]]) {
      PY.add(steel, new T.CylinderGeometry(0.09, 0.16, 10.5, 12), x, y, 5.25); const a = V(x, y, 10.6), t = V(x * 0.45, y * 0.12, 0), h = new T.Group(); h.position.copy(a); h.lookAt(t);
      const bx = new T.Mesh(new T.BoxGeometry(2.5, 1.35, 0.16), box); h.add(bx); for (let i = 0; i < 6; i++) { const l = new T.Mesh(new T.CircleGeometry(0.29, 20), lampM); l.position.set(((i % 3) - 1) * 0.78, ((i / 3 | 0) - 0.5) * 0.64, 0.1); h.add(l); } GP.add(h);
      const sp = new T.Sprite(new T.SpriteMaterial({ map: glow, color: new T.Color(1.5, 1.35, 1.15), blending: T.AdditiveBlending, depthWrite: false, fog: false })); sp.scale.setScalar(5.5); sp.position.copy(a).add(t.clone().sub(a).normalize().multiplyScalar(0.4)); GP.add(sp);
      if (x < 0) continue; const len = 12, cg = new T.CylinderGeometry(1, 5.6, len, 28, 1, true); cg.translate(0, -len / 2, 0); const cn = new T.Mesh(cg, cone); cn.position.copy(a); cn.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), t.clone().sub(a).normalize()); cn.renderOrder = 9; GP.add(cn);
    }
    PY.build(GP, false);
    // chiroq iplari: to'r devor tepasida
    const bulbs = [], wire = []; const string = (x0, y0, x1, y1, z, sag) => { const len = Math.hypot(x1 - x0, y1 - y0), n = Math.round(len / 0.55); let pv = null; for (let i = 0; i <= n; i++) { const k = i / n, p = V(mix(x0, x1, k), mix(y0, y1, k), z - sag * 4 * k * (1 - k)); if (pv) wire.push(pv.x, pv.y, pv.z, p.x, p.y, p.z); pv = p; if (i && i < n) bulbs.push(p.clone().setY(p.y - 0.06)); } };
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) string(-L + i * 4, s * (W + 0.1), -L + i * 4 + 4, s * (W + 0.1), 3.95, 0.35); for (let k = 0; k < 7; k++) string(L + 0.1, -W + k * 4, L + 0.1, -W + k * 4 + 4, 3.95, 0.35); string(26, 12.6, L, W, 3.6, 0.4); string(26, 12.6, 26, 20.4, 3, 0.2);
    const bi = new T.InstancedMesh(new T.SphereGeometry(0.048, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff }), bulbs.length); bulbs.forEach((p, i) => { bi.setMatrixAt(i, M.makeTranslation(p.x, p.y, p.z)); bi.setColorAt(i, col.setRGB(5.2, 2.7, 0.95).multiplyScalar(0.75 + rnd() * 0.5)); }); bi.frustumCulled = false; G0.add(bi);
    const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wire, 3)); G0.add(new T.LineSegments(wg, new T.LineBasicMaterial({ color: 0x14131a })));
    // Boshqa ikki ko'rinish birinchi kerak bo'lganda yasaladi
    let G1 = null, G2 = null; const kor = (n) => { if (n === 1 && !G1) scene.add((G1 = shaharYasa(S, U, glow))); if (n === 2 && !G2) scene.add((G2 = stadionYasa(U, glow))); G0.visible = n === 0; GT.visible = n < 2; GP.visible = n < 2; if (G1) G1.visible = n === 1; if (G2) G2.visible = n === 2; };
    return { seats: seats.length, bayroqlar, kor };
  }

  /* ---------- To'p ---------- */

  function ballMesh(scene) {
    const G = (1 + Math.sqrt(5)) / 2, ico = [], dod = [], n = (a) => new T.Vector3(...a).normalize();
    for (const a of [-1, 1]) for (const c of [-G, G]) ico.push(n([0, a, c]), n([a, c, 0]), n([c, 0, a])); for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const c of [-1, 1]) dod.push(n([a, b, c])); dod.push(n([0, a / G, b * G]), n([a / G, b * G, 0]), n([a * G, 0, b / G])); }
    const m = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.25 });
    m.onBeforeCompile = (s) => { s.uniforms.uI = { value: ico }; s.uniforms.uO = { value: dod }; s.vertexShader = 'varying vec3 vB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;'); s.fragmentShader = 'varying vec3 vB;uniform vec3 uI[12],uO[20];\n' + s.fragmentShader.replace('#include <map_fragment>', `vec3 bp=normalize(vB);float a=-1.;for(int i=0;i<12;i++)a=max(a,dot(bp,uI[i]));float b1=-1.,b2=-1.;for(int i=0;i<20;i++){float d=dot(bp,uO[i]);if(d>b1){b2=b1;b1=d;}else if(d>b2)b2=d;}
      float w=fwidth(a)+.002,pent=smoothstep(.0,.03+w,a*1.0-b1*.985-.006),seam=1.-smoothstep(.004,.012+w,abs(b1-b2));float rim=1.-smoothstep(.0,.014+w,abs(a-b1*.985-.006));vec3 bc=mix(vec3(.86,.86,.84),vec3(.028,.032,.055),pent);bc*=1.-.55*max(seam*(1.-pent),rim*.8);diffuseColor.rgb=bc;`); };
    const me = new T.Mesh(new T.IcosahedronGeometry(0.11, 5), m); me.castShadow = true; me.matrixAutoUpdate = false; scene.add(me); return me;
  }

  /* ---------- Oyoq ostidagi soya va qolgan uch projektorning yumshoq soyalari ---------- */

  class Soya {
    constructor(scene, n = 90) {
      const g = this.g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
      this.a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage); this.b = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage); g.setAttribute('a', this.a); g.setAttribute('b', this.b); this.n = 0; this.max = n;
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, vertexShader: 'attribute vec4 a,b;varying vec3 v;void main(){vec2 d=b.xy,q=vec2(-d.y,d.x);bool uz=b.z<0.;float w=abs(b.z);vec2 p=a.xy+(uz?d*(position.x*.5+.5)*a.z:d*position.x*a.z)+q*position.z*w;v=vec3(position.x,position.z,uz?-b.w:b.w);gl_Position=projectionMatrix*viewMatrix*vec4(p.x,.04,p.y,1.);}',
        fragmentShader: 'varying vec3 v;void main(){float k;if(v.z<0.){float u=clamp(v.x*.5+.5,0.,1.),w=mix(.42,1.,u);k=(1.-smoothstep(.15,1.,abs(v.y)/w))*smoothstep(0.,.05,u)*pow(1.-u,1.15)*-v.z;}else{float r=length(v.xy);k=pow(clamp(1.-r,0.,1.),1.4)*v.z;}gl_FragColor=vec4(.006,.014,.012,k);}' });
      this.me = new T.Mesh(g, m); this.me.frustumCulled = false; this.me.renderOrder = 1; scene.add(this.me);
    }
    begin() { this.n = 0; }
    dog(x, y, r, k, r2) { if (this.n >= this.max || k < 0.01) return; const i = this.n++; this.a.setXYZW(i, y, -x, r, 0); this.b.setXYZW(i, 1, 0, r2 || r, k); }
    // projektordan teskari tomonga cho'zilgan yumshoq soya
    uz(x, y, h, w, k) { for (const [lx, ly] of LAMP) { if (this.n >= this.max) return; const dx = x - lx, dy = y - ly, d = Math.hypot(dx, dy) || 1, i = this.n++; this.a.setXYZW(i, y, -x, clamp((h * d) / (10.6 - h), 0.5, 5.2), 0); this.b.setXYZW(i, dy / d, -dx / d, -w, k * clamp(1.25 - d / 48, 0.4, 1)); } }
    end() { this.g.instanceCount = this.n; this.a.needsUpdate = this.b.needsUpdate = true; }
  }
  const LAMP = [[-13, 17.6], [15, -17.6], [15, 17.6]]; // to'rtinchisi haqiqiy soya beradi

  /* ---------- Yerdagi belgilar, iz va zarralar ---------- */

  const parse = (() => { const cache = {}, c = new T.Color(); return (s) => cache[s] || (cache[s] = (() => { let a = 1, m = /rgba?\(([^)]+)\)/.exec(s); if (m) { const v = m[1].split(',').map(Number); a = v[3] === undefined ? 1 : v[3]; c.setRGB(v[0] / 255, v[1] / 255, v[2] / 255, T.SRGBColorSpace); } else c.set(s); return [c.r, c.g, c.b, a]; })()); })();
  class Chizma { // har kadr qaytadan to'ldiriladigan uchburchaklar
    constructor(scene, n, order, o) { this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.n = 0; this.max = n; const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('color', new T.BufferAttribute(this.c, 4).setUsage(T.DynamicDrawUsage)); this.me = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: 2, fog: false, ...o })); this.me.frustumCulled = false; this.me.renderOrder = order; scene.add(this.me); }
    v(x, y, z, c, a) { if (this.n >= this.max) return; const i = this.n++; this.p[i * 3] = y; this.p[i * 3 + 1] = z; this.p[i * 3 + 2] = -x; this.c[i * 4] = c[0]; this.c[i * 4 + 1] = c[1]; this.c[i * 4 + 2] = c[2]; this.c[i * 4 + 3] = a === undefined ? c[3] : a; }
    begin() { this.n = 0; } end() { this.g.setDrawRange(0, this.n); for (const k of ['position', 'color']) { const a = this.g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } }
  }
  class Zarra { // o't va chang parchalari
    constructor(scene, n = 160) { this.n = n; this.i = 0; this.q = Array.from({ length: n }, () => ({ t: 9, p: [0, 0, 0], v: [0, 0, 0], l: 1, s: 0, g: 9 })); const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('k', new T.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3)); this.u = { h: { value: 800 } }; const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'attribute vec2 k;attribute vec3 color;uniform float h;varying vec4 c;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=h*k.x/-m.z;c=vec4(color,k.y);}', fragmentShader: 'varying vec4 c;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.2,r));}' }); const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 8; scene.add(o); }
    add(x, y, z, n, sp, col, o = {}) { const c = new T.Color(col); for (let j = 0; j < n; j++) { const q = this.q[this.i], a = Math.random() * TAU, v = sp * (0.3 + Math.random()); q.t = 0; q.p = [y, z, -x]; q.v = [Math.cos(a) * v * 0.6 + (o.vy || 0), (0.5 + Math.random()) * v * (o.up || 1), Math.sin(a) * v * 0.6 - (o.vx || 0)]; q.l = (o.l || 0.5) * (0.6 + Math.random() * 0.7); q.s = (o.s || 0.022) * (0.6 + Math.random() * 0.8); q.g = o.g === undefined ? 9 : o.g; q.a = o.a || 1; q.gr = o.gr || 0; const k = 0.7 + Math.random() * 0.6; this.g.attributes.color.setXYZ(this.i, c.r * k, c.g * k, c.b * k); this.i = (this.i + 1) % this.n; } this.g.attributes.color.needsUpdate = true; }
    step(dt) { const P = this.g.attributes.position, K = this.g.attributes.k; this.q.forEach((q, i) => { q.t += dt; const k = 1 - q.t / q.l; if (k <= 0) { K.setXY(i, 0, 0); return; } q.v[1] -= q.g * dt; for (let j = 0; j < 3; j++) q.p[j] += q.v[j] * dt; if (q.p[1] < 0.02) { q.p[1] = 0.02; q.v[0] *= 0.6; q.v[2] *= 0.6; q.v[1] = 0; } P.setXYZ(i, q.p[0], q.p[1], q.p[2]); K.setXY(i, q.s * (1 + q.gr * (1 - k)), Math.min(1, k * 2) * q.a); }); P.needsUpdate = K.needsUpdate = true; }
  }

  /* ---------- Porlash va rang: "Mashg'ulot zonasi"dagi render.js asosida ---------- */

  const PVS = 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
  const pmat = (fs, u, o) => new T.ShaderMaterial({ vertexShader: PVS, fragmentShader: 'varying vec2 vUv;uniform sampler2D t;uniform vec2 px;' + fs, uniforms: { t: { value: null }, px: { value: new T.Vector2() }, ...u }, depthTest: false, depthWrite: false, toneMapped: false, ...o });
  class Post {
    constructor(r) {
      this.r = r; this.on = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'); this.w = this.h = 0; const o = { type: T.HalfFloatType, generateMipmaps: false, ...(r.extensions.has('EXT_color_buffer_float') ? { format: T.RGBFormat, type: T.UnsignedInt101111Type } : {}) }; this.main = new T.WebGLRenderTarget(2, 2, { ...o, samples: 4 }); this.mips = Array.from({ length: 5 }, () => new T.WebGLRenderTarget(2, 2, { ...o, depthBuffer: false }));
      this.first = pmat('vec3 s(vec2 o){vec3 c=clamp(texture2D(t,vUv+o*px).rgb,0.,14.);float l=max(c.r,max(c.g,c.b));float k=smoothstep(1.25,2.5,l);return c*k/(1.+l*.12);}void main(){gl_FragColor=vec4((s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.25,1.);}');
      this.down = pmat('void main(){vec3 c=texture2D(t,vUv).rgb*4.;c+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/8.,1.);}');
      this.up = pmat('void main(){vec3 c=texture2D(t,vUv+vec2(-2.*px.x,0.)).rgb+texture2D(t,vUv+vec2(2.*px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,2.*px.y)).rgb+texture2D(t,vUv+vec2(0.,-2.*px.y)).rgb;c+=2.*(texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb);gl_FragColor=vec4(c/12.*.9,1.);}', {}, { blending: T.AdditiveBlending, transparent: true });
      this.final = pmat(`uniform sampler2D b;uniform float bloom,tiniq,arzon;vec3 tn(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
        // arzon silliqlash (FXAA usuli): qirra topilsa, uning yo'nalishi bo'ylab qo'shni nuqtalar aralashtiriladi
        float yo(vec3 c){return sqrt(dot(c,vec3(.3,.6,.1)));}vec3 ol(vec2 u){return tn(max(texture2D(t,u).rgb,0.));}
        vec3 silliq(vec2 u){vec3 m=texture2D(t,u).rgb;vec2 p=px*2.;float a=yo(ol(u-p)),b=yo(ol(u+vec2(p.x,-p.y))),c=yo(ol(u+vec2(-p.x,p.y))),d=yo(ol(u+p)),e=yo(tn(m)),lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<max(.03,hi*.10))return m;
          vec2 r=vec2(c+d-a-b,a+c-b-d);r=clamp(r/(min(abs(r.x),abs(r.y))+max((a+b+c+d)*.03125,.0078)),-8.,8.)*p;vec3 A=.5*(ol(u-r/6.)+ol(u+r/6.)),B=A*.5+.25*(ol(u-r*.5)+ol(u+r*.5));float l=yo(B);if(l<lo||l>hi)B=A;return B/max(1.-max(B.r,max(B.g,B.b)),.004);}
        void main(){vec3 c=arzon>.5?silliq(vUv):texture2D(t,vUv).rgb;vec2 o=px*2.;vec3 k=tn(c),n=tn(texture2D(t,vUv+vec2(o.x,0.)).rgb)+tn(texture2D(t,vUv-vec2(o.x,0.)).rgb)+tn(texture2D(t,vUv+vec2(0.,o.y)).rgb)+tn(texture2D(t,vUv-vec2(0.,o.y)).rgb);
        float e=dot(k-n*.25,vec3(.3,.6,.1));c*=1.+clamp(e*tiniq/(dot(k,vec3(.3,.6,.1))+.08),-.12,.12); // mayda tafsilotni tiniqlashtirish
        c+=texture2D(b,vUv).rgb*bloom;vec2 q=vUv-.5;c*=1.-.30*smoothstep(.2,.62,dot(q,q)*1.5);gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        vec3 d=gl_FragColor.rgb;float l=dot(d,vec3(.2126,.7152,.0722));d=mix(vec3(l),d,1.10);d+=mix(vec3(-.002,.001,.009),vec3(.010,.004,-.010),smoothstep(0.,.55,l));d=clamp(d,0.,1.);d=mix(d,d*d*(3.-2.*d),.20);gl_FragColor.rgb=d;
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;}`, { b: { value: null }, bloom: { value: 0.42 }, tiniq: { value: 0.6 }, arzon: { value: 0 } }, { toneMapped: true });
      this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.quad = new T.Mesh(g, this.first); this.quad.frustumCulled = false; this.scene = new T.Scene(); this.scene.add(this.quad);
    }
    size(w, h) { w = Math.max(2, w | 0); h = Math.max(2, h | 0); if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.main.setSize(w, h); this.mips.forEach((m, i) => { const k = 2 << i; m.setSize(Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k))); }); }
    pass(m, src, dst) { m.uniforms.t.value = src.texture; m.uniforms.px.value.set(0.5 / src.width, 0.5 / src.height); this.quad.material = m; this.r.setRenderTarget(dst); this.r.render(this.scene, this.cam); }
    render(scene, camera) {
      const r = this.r; if (!this.tayyor) { this.tayyor = true; r.setRenderTarget(this.on ? this.main : null); r.compile(scene, camera); } // shaderlar bir yo'la, parallel tayyorlanadi
      if (!this.on) { r.setRenderTarget(null); r.render(scene, camera); return; }
      const auto = r.autoClear; r.setRenderTarget(this.main); r.render(scene, camera); const M = this.mips, sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.autoClear = false;
      this.pass(this.first, this.main, M[0]); for (let i = 1; i < M.length; i++) this.pass(this.down, M[i - 1], M[i]); for (let i = M.length - 1; i > 0; i--) this.pass(this.up, M[i], M[i - 1]); this.final.uniforms.b.value = M[0].texture; this.pass(this.final, this.main, null); r.autoClear = auto; r.shadowMap.autoUpdate = sh;
    }
  }

  /* ---------- Shahar ligasi: baland uylar ---------- */
  function shaharYasa(S, U, glow) {
    const G = new T.Group(), rnd = seeded(211), R = (a, b) => a + rnd() * (b - a), Y = new Yig();
    // bitta devor rasmi: 8 deraza eni, 8 qavat. Yongan derazalar alohida rasmda (emissive)
    const devor = (rang, seed) => { const q = seeded(seed), on = []; for (let i = 0; i < 64; i++) on.push(q() < 0.46 ? (q() < 0.75 ? '#ffc879' : '#dfe9ff') : ''); const chiz = (yoruq) => canvasTex(512, 512, (g) => { g.fillStyle = yoruq ? '#000' : rang; g.fillRect(0, 0, 512, 512); if (!yoruq) { g.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < 8; y++) g.fillRect(0, y * 64 + 58, 512, 6); } for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const o = on[y * 8 + x], X = x * 64 + 14, Z = y * 64 + 12; if (yoruq) { if (!o) continue; g.fillStyle = o; g.globalAlpha = 0.55 + 0.45 * ((x * 7 + y * 3) % 5) / 5; g.fillRect(X, Z, 36, 36); g.globalAlpha = 1; } else { g.fillStyle = o ? '#6b5636' : '#1c2230'; g.fillRect(X, Z, 36, 36); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(X + 17, Z, 2, 36); if ((x + y) % 3 === 0) { g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(X - 6, Z + 30, 48, 14); } } } }, { rep: true }); return S({ map: chiz(false), emissive: 0xffffff, emissiveMap: chiz(true), emissiveIntensity: 0.9 }); };
    const M = [devor('#8b8f9a', 3), devor('#a3917d', 5), devor('#76808f', 9)], tom = S({ color: 0x343b49 }), qizil = new T.MeshBasicMaterial({ color: new T.Color(4, 0.5, 0.35) }), steel = S({ color: 0x5b6472 }), beton = S({ color: 0x7b828e }), kok = S({ color: 0x1c5a9c }), lampa = new T.MeshBasicMaterial({ color: new T.Color(4.6, 3.9, 2.9) });
    const uy = (x, y, lx, ly, qavat) => { const h = qavat * 3; Y.box(M[(rnd() * 3) | 0], x, y, 0, lx, ly, h, 1 / 24); Y.box(tom, x, y, h, lx + 0.5, ly + 0.5, 0.7); Y.box(tom, x, y + ly * 0.2, h + 0.7, 3, 3, 2.4); if (qavat > 13) { Y.pipe(steel, [x, y, h], [x, y, h + 7], 0.09, 6); Y.add(qizil, new T.SphereGeometry(0.28, 8, 6), x, y, h + 7.1); } };
    for (let y = -92; y < 92;) { const ly = R(16, 28); uy(R(64, 74), y + ly / 2, R(12, 15), ly, Math.round(R(7, 12))); y += ly + R(5, 12); }
    for (let y = -130; y < 130;) { const ly = R(14, 22); uy(R(104, 122), y + ly / 2, 14, ly, Math.round(R(12, 21))); y += ly + R(6, 16); }
    for (const s of [-1, 1]) for (let x = -18; x < 48;) { const lx = R(18, 26); uy(x + lx / 2, s * R(47, 54), lx, 13, Math.round(R(6, 11))); x += lx + R(5, 10); }
    // teleminora: uzoqda
    { const x = 150, y = 38; Y.add(beton, new T.CylinderGeometry(1.2, 4.4, 46, 16), x, y, 23); Y.add(kok, new T.CylinderGeometry(5.2, 3.2, 5, 20), x, y, 48); Y.add(lampa, new T.CylinderGeometry(5.25, 5.25, 0.5, 20), x, y, 49); Y.add(steel, new T.CylinderGeometry(0.3, 1, 28, 8), x, y, 64); for (const z of [58, 68, 78]) Y.add(qizil, new T.SphereGeometry(0.6, 8, 6), x, y, z); }
    // sport maydonchasi devori va yo'lak chiroqlari
    for (const [x, y, lx, ly] of [[33, 0, 0.3, 58], [6, 28, 54, 0.3], [6, -28, 54, 0.3]]) { Y.box(beton, x, y, 0, lx, ly, 1.1); Y.box(kok, x, y, 1.1, lx, ly, 1.2); Y.box(beton, x, y, 2.3, lx + 0.12, ly + 0.12, 0.12); }
    const chiroq = (x, y) => { Y.pipe(steel, [x, y, 0], [x, y, 5.6], 0.07, 8); Y.box(steel, x, y, 5.6, 0.5, 1.3, 0.1); Y.box(lampa, x, y, 5.52, 0.34, 1.0, 0.08); const sp = new T.Sprite(new T.SpriteMaterial({ map: glow, color: new T.Color(0.9, 0.72, 0.48), blending: T.AdditiveBlending, depthWrite: false, fog: false })); sp.scale.setScalar(2.6); sp.position.copy(V(x, y, 5.4)); G.add(sp); };
    for (let y = -24; y <= 24; y += 12) chiroq(36, y); for (const s of [-1, 1]) for (let x = -8; x <= 28; x += 12) chiroq(x, s * 30);
    const asf = S({ map: canvasTex(512, 512, (g) => { const q = seeded(71); g.fillStyle = '#7b828f'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 5000; i++) { g.fillStyle = q() < 0.5 ? 'rgba(0,0,0,.16)' : 'rgba(220,226,238,.07)'; g.fillRect(q() * 512, q() * 512, 1 + q() * 3, 1 + q() * 3); } g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); } }, { rep: true }) }), gp = new T.PlaneGeometry(420, 420); gp.rotateX(-PI / 2); { const u = gp.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * 100, u.getY(i) * 100); } const gm = new T.Mesh(gp, asf); gm.position.set(0, -0.03, -40); G.add(gm);
    Y.build(G, false); return G;
  }

  /* ---------- Respublika ligasi: stadion ---------- */
  function stadionYasa(U, glow) {
    const G = new T.Group(), AX = 33, AY = 20, RR = 9; // tribuna oldi: yumaloq burchakli to'rtburchak
    const yol = []; { const N = 9; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= N; i++) { const a = (a0 + i / N) * PI / 2; yol.push([sx * (AX - RR), sy * (AY - RR), Math.cos(a), Math.sin(a)]); } yol.push(yol[0]); }
    // profil: [tashqariga masofa, balandlik] nuqtalari orasidagi lenta. uv: u yo'l bo'yicha metr, v kesim bo'yicha metr
    // bir nechta kesim bitta to'rga yig'iladi (bitta chizish)
    const lenta = (profs, mat, ku, kv, v0) => {
      const pos = [], uv = [], idx = [];
      profs.forEach((prof, pi) => { let s = pi * 3.7; const b0 = pos.length / 3, w = prof.length;
        yol.forEach(([cx, cy, c, n], i) => { if (i) { const q = yol[i - 1], r = RR + (prof[0][0] + prof[w - 1][0]) / 2; s += Math.hypot(cx + c * r - q[0] - q[2] * r, cy + n * r - q[1] - q[3] * r); } let v = v0 ? v0(pi) : 0;
          prof.forEach(([d, h], j) => { if (j) v += Math.hypot(d - prof[j - 1][0], h - prof[j - 1][1]) * kv; const p = V(cx + c * (RR + d), cy + n * (RR + d), h); pos.push(p.x, p.y, p.z); uv.push(s * ku, v); if (i && j) { const a = b0 + i * w + j; idx.push(a, a - 1, a - w, a - 1, a - w - 1, a - w); } }); }); });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; G.add(m); return m;
    };
    // tomoshabinlar: har qator tik turgan bitta lenta. Rasm 25,6 metr, 4 xil qator, har biri 1 metr balandlikda; bo'sh joy shaffof
    const odam = canvasTex(2048, 512, (g) => {
      const q = seeded(17), KI = ['#c02a42', '#d8d3c8', '#2a62a8', '#454f64', '#d9a03a', '#7d8b9c', '#8c3a3e', '#22908b', '#b9b2a4', '#2c3140', '#e0702c', '#5a3f8c'], TE = ['#dba981', '#c48a62', '#e8bf9e', '#a06d4a'], SO = ['#17120f', '#17120f', '#2a1d15', '#5b4a3a', '#8d8d90'];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 51; c++) {
        const x = c * 40 + 24, y = r * 128, X = x + (q() - 0.5) * 6; if (c % 17 === 8 || q() < 0.08) continue; // yo'lak va bo'sh joylar
        const u = 6 + q() * 12, k = KI[(q() * KI.length) | 0], t = TE[(q() * 4) | 0], z = q(); g.save(); g.beginPath(); g.rect(x - 20, y + 1, 40, 126); g.clip();
        g.fillStyle = '#1e2433'; g.fillRect(X - 14, y + 96 + u * 0.4, 28, 40); // tizza
        g.fillStyle = k; g.beginPath(); g.moveTo(X - 17, y + 108); g.quadraticCurveTo(X - 18, y + 52 + u, X - 7, y + 46 + u); g.lineTo(X + 7, y + 46 + u); g.quadraticCurveTo(X + 18, y + 52 + u, X + 17, y + 108); g.fill();
        if (z < 0.3) { g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 3; i++) g.fillRect(X - 15, y + 60 + u + i * 13, 30, 5); } g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(X - 17, y + 90 + u * 0.4, 34, 12);
        g.fillStyle = t; g.fillRect(X - 4, y + 38 + u, 8, 10); g.beginPath(); g.ellipse(X, y + 28 + u, 9.5, 12.5, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(X - 9, y + 98 + u * 0.3, 5, 5, 0, 0, 7); g.ellipse(X + 9, y + 98 + u * 0.3, 5, 5, 0, 0, 7); g.fill();
        g.fillStyle = SO[(q() * 5) | 0]; g.beginPath(); g.ellipse(X, y + 21 + u, 10.5, 8, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(20,12,10,.5)'; g.fillRect(X - 6, y + 28 + u, 4, 2.5); g.fillRect(X + 2, y + 28 + u, 4, 2.5); g.restore();
      }
    }, { rep: true });
    const TM = new T.MeshBasicMaterial({ map: odam, side: 2, alphaTest: 0.4 }); TM.onBeforeCompile = (sh) => { sh.uniforms.uTm = U.t; sh.uniforms.uJ = U.joy; sh.fragmentShader = 'uniform float uTm,uJ;float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5);}\n' + sh.fragmentShader.replace('#include <map_fragment>', `vec2 kt=vec2(vMapUv.x*51.2-.1,vMapUv.y*4.),id=floor(kt);float hh=h1(id),jm=uJ*abs(sin(uTm*(5.+3.*hh)+hh*20.))*.22*step(.3,hh),yq=fract(kt.y)-jm;vec4 tx=textureGrad(map,vec2(vMapUv.x,(id.y+max(yq,.004))*.25),dFdx(vMapUv),dFdy(vMapUv));
      float fl=step(mix(.9994,.986,uJ),h1(id+floor(uTm*3.+hh*9.)))*step(length((fract(kt)-vec2(.5,.6))*vec2(1.,2.4)),.2);diffuseColor=vec4(mix(vec3(dot(tx.rgb,vec3(.3,.6,.1))),tx.rgb,.8)*(.23+.2*uJ)*(.5+.5*smoothstep(0.,.55,yq))+vec3(3.2,3.4,3.8)*fl,max(tx.a,fl));`); }; TM.customProgramCacheKey = () => 'stadion';
    const oriq = new T.MeshLambertMaterial({ map: canvasTex(64, 128, (g) => { g.fillStyle = '#1c2740'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#1b2f58'; g.fillRect(3, 14, 26, 70); g.fillRect(35, 14, 26, 70); g.fillStyle = '#0d1220'; g.fillRect(0, 0, 64, 8); }, { rep: true }), side: 2 });
    const beton = new T.MeshLambertMaterial({ color: 0x2a3146, side: 2 }), qora = new T.MeshLambertMaterial({ color: 0x141926, side: 2 }), chiroq = new T.MeshBasicMaterial({ color: new T.Color(6.4, 6.5, 6.9), side: 2, fog: false });
    const led = canvasTex(2048, 64, (g) => { g.fillStyle = '#070b18'; g.fillRect(0, 0, 2048, 64); g.font = '700 46px Bahnschrift, "Arial Narrow", sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; [['RESPUBLIKA LIGASI', '#ffd05a'], ['OWFOOTBALL', '#ff5a6e'], ['OLDINGA!', '#6fd3ff'], ['RESPUBLIKA KUBOGI', '#7fe6d0']].forEach(([t, c], i) => { g.fillStyle = c; g.fillText(t, 256 + i * 512, 34); }); }, { rep: true }), ledM = new T.MeshBasicMaterial({ map: led, side: 2 }); ledM.color.setScalar(1.7);
    // qatorlar: chuqurligi 0,85 metr, balandligi 0,5 va 0,66 metr
    const qator = (d0, h0, n, dh) => Array.from({ length: n }, (_, i) => [d0 + i * 0.85, h0 + i * dh]), A = qator(0.4, 1.5, 13, 0.5), B = qator(12.6, 9.8, 13, 0.7);
    lenta([[[0, 0], [0, 1.5]], [[24, 19.4], [24, 23.5]], [[11.4, 8], [12.4, 8.6]]], beton, 0.25, 0.25); for (const [Q, dh] of [[A, 0.5], [B, 0.7]]) lenta([[Q[0], [Q[0][0] + Q.length * 0.85, Q[0][1] + Q.length * dh]]], oriq, 1, 1 / Math.hypot(0.85, dh));
    lenta(A.concat(B).map(([d, h]) => [[d, h + 0.02], [d + 0.06, h + 1.02]]), TM, 1 / 25.6, 0.25, (i) => ((i * 7 + (i >> 2)) % 4) / 4 + 0.0001);
    lenta([[[12.4, 8.5], [12.4, 9.8]]], ledM, 1 / 40, 1 / 1.3); lenta([[[24, 23.5], [25, 24.4], [6, 21.4], [6, 22]]], qora, 0.1, 0.1); lenta([[[6.6, 21.4], [7.7, 21.56]]], chiroq, 1, 1);
    for (const [x, y] of [[-20, -26], [0, -26], [20, -26], [-20, 26], [0, 26], [20, 26], [39, -10], [39, 10]]) { const sp = new T.Sprite(new T.SpriteMaterial({ map: glow, color: new T.Color(1.15, 1.2, 1.35), blending: T.AdditiveBlending, depthWrite: false, fog: false })); sp.scale.set(9, 5, 1); sp.position.copy(V(x, y, 21)); G.add(sp); }
    const gp = new T.PlaneGeometry(120, 120); gp.rotateX(-PI / 2); const gm = new T.Mesh(gp, new T.MeshLambertMaterial({ color: 0x232c47 })); gm.position.set(0, -0.03, 0); G.add(gm); return G;
  }

  /* ---------- Hammasi ---------- */

  window.Sahna = function (canvas) {
    const r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.2; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(54, 1, 0.3, 700), noise = noiseTex(), post = new Post(r);
    const U = { kes: { value: 0 }, kor: { value: 0 }, b: { value: new T.Vector3(1.1, 0.2, 0.7) }, kn: { value: 0.3 }, vh: { value: 800 }, t: { value: 0 }, focus: { value: new T.Vector2() }, joy: { value: 0 }, rim: { value: new T.Color(1.25, 0.56, 0.26) }, sun: { value: SUN }, key: { value: KEY } };
    const sky = buildSky(scene, noise, U.kor); scene.fog = new T.FogExp2(0x34304a, 0.0062); scene.environment = buildEnv(r, noise); scene.environmentIntensity = 0.55;
    const key = new T.DirectionalLight(0xfff3e4, 3.7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); const SB = 19; Object.assign(key.shadow.camera, { left: -SB, right: SB, top: SB, bottom: -SB, near: 1, far: 70 }); key.shadow.bias = -0.0007; key.shadow.normalBias = 0.034; key.shadow.radius = 2.2;
    const sun = new T.DirectionalLight(0xff9a55, 1.35); sun.position.copy(SUN).multiplyScalar(50); scene.add(key, key.target, sun, new T.HemisphereLight(0x9db4e6, 0x3f4a30, 0.85));
    const field = pitch(scene, noise, U), ar = arena(scene, U), ct = city(scene, noise, U), odam = window.Tana.odamlar(scene, noise, U, camera), ball = ballMesh(scene);
    // Soch va barglarning yarim shaffof cheti 4x silliqlashga tayanadi. Arzon silliqlashda (U.kes 1) ular nuqta-nuqta kesiladi, aks holda cheti qalin bo'lib qoladi
    { const bor = new Set(); scene.traverse((o) => { const m = o.material; if (!m || !m.alphaToCoverage || bor.has(m)) return; bor.add(m); const f = m.onBeforeCompile, k = m.customProgramCacheKey() + '|kes'; m.customProgramCacheKey = () => k;
      m.onBeforeCompile = (sh, q) => { f.call(m, sh, q); sh.uniforms.uKes = U.kes; sh.fragmentShader = 'uniform float uKes;\n' + sh.fragmentShader.replace(/}\s*$/, 'if(uKes>.5&&gl_FragColor.a<.30+.40*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}'); }; }); }
    const marks = new Chizma(scene, 9000, 2), fx = new Chizma(scene, 600, 8, { blending: T.AdditiveBlending }), dust = new Zarra(scene), soya = new Soya(scene);
    let VW = 2, VH = 2, pr = 1, level = 0, seen = 0, joyT = 0; const K = { slow: 0, ort: 0.0134, eski: 0, sin: 0, yax: 0, sx: 0, kut: 6, tos: 0, bekor: 10, past: 0, eng: 0, bosh: 0 };
    const qx = new T.Vector3(), qy = new T.Vector3(), tg = new T.Vector3();
    const size = () => { r.setPixelRatio(pr); r.setSize(VW, VH, false); post.size(VW * pr, VH * pr); dust.u.h.value = VH * pr; U.vh.value = VH * pr; };
    const BL = field.blades.geometry.instanceCount;
    // 0: to'liq sifat, 4x silliqlash. Kompyuter ulgurmasa: 1 arzon silliqlash va siyrak o't, 2 va 3 aniqlik ham kamayadi
    function setLevel(n) { level = clamp(n, 0, 3); field.blades.geometry.instanceCount = [BL, BL * 0.45, 0, 0][level] | 0; field.blades.visible = level < 2; const q = level ? 0 : 4; if (post.main.samples !== q) { post.main.samples = q; post.main.dispose(); } U.kes.value = post.final.uniforms.arzon.value = level ? 1 : 0; pr = Math.min(base, [base, base, 0.85, 0.7][level]); size(); }
    let base = 1, korN = 0;
    // topilgan pog'ona eslab qolinadi: keyingi safar o'yin sekin boshlanmaydi
    const eslab = () => { try { localStorage.setItem('owf5x5g', String(level)); } catch (e) { /* xotira yo'q */ } };
    try { const n = +localStorage.getItem('owf5x5g'); if (n > 0) setLevel(n); } catch (e) { /* xotira yo'q */ }
    // Liga ko'rinishi: 0 mahalla maydoni (shom), 1 shahar (ko'k kech, baland uylar), 2 respublika (tungi stadion)
    function kor(n) {
      if (n === korN) return; korN = n; U.kor.value = n; ar.kor(n); ct.kor(n); scene.fog.color.set([0x34304a, 0x1d2540, 0x0d111d][n]); U.rim.value.setRGB(...[[1.25, 0.56, 0.26], [0.62, 0.74, 1.10], [0.95, 1.0, 1.12]][n]); sun.color.set([0xff9a55, 0x86a2e0, 0xdfe8ff][n]); sun.intensity = [1.35, 0.95, 1.15][n];
      if (post.tayyor) { r.setRenderTarget(post.on ? post.main : null); r.compile(scene, camera); r.setRenderTarget(null); }
    }
    return {
      r, scene, post, camera, U, odam, marks, fx, dust, soya, setLevel, get level() { return level; }, seats: ct.seats,
      resize(w, h, ratio) { VW = w; VH = h; base = ratio; pr = Math.min(base, [base, base, 0.85, 0.7][level]); size(); },
      // Kadr sekinlashsa grafika yetarli tezlikkacha pasayadi. Eng pastida ham foydasi bo'lmasa (kompyuter boshqa ish bilan band) boshlang'ich pog'onaga qaytadi, tezlik tiklansa yana ko'tariladi
      watch(dt) {
        if (document.hidden || dt > 0.2) return; if (level) K.past += dt; seen += dt; if (seen < 2.5) return;
        K.slow += ((dt > 0.0215 ? 1 : 0) - K.slow) * 0.02; K.ort += (dt - K.ort) * 0.1; K.tos -= dt; K.sx -= dt;
        // sinov: yangi pog'ona 2,2 soniya kuzatiladi. Hali sekin bo'lsa pastga davom etadi, foyda butun yo'l bo'yicha o'lchanadi
        if (K.sin > 0) {
          if ((K.sin -= dt) > 0) return;
          if (K.slow > 0.3 && level < 3) { setLevel(level + 1); K.eng = Math.max(K.eng, level); K.sin = 2.2; K.slow = 0; return; }
          if (K.slow > 0.3 && K.ort > K.eski * 0.88) { setLevel(K.bosh); K.tos = K.bekor = Math.min(90, K.bekor * 2); } else { K.bekor = 10; eslab(); }
          K.slow = K.yax = 0; return;
        }
        if (K.slow > 0.4 && level < 3 && K.tos <= 0) { if (K.sx > 0) K.kut = Math.min(300, K.kut * 2); K.eski = K.ort; K.bosh = level; setLevel(level + 1); K.eng = Math.max(K.eng, level); K.sin = 2.2; K.slow = K.yax = 0; return; }
        K.yax = level && K.slow < 0.05 ? K.yax + dt : 0; if (K.yax > K.kut) { setLevel(level - 1); eslab(); K.yax = 0; K.sx = 6; }
      },
      get yuk() { return { past: K.past, eng: K.eng }; }, yangiMatch() { K.past = 0; K.eng = level; },
      cheer(v) { joyT = v; },
      kor, get korN() { return korN; },
      raqib(f, b, ism) { odam.formalar(f || null, b || null, ism); ct.bayroqlar(f || { shirt: '#e9ebf0', zar: '#b81d35' }, b || null); }, // f: raqib klubi ranglari, b: sizniki (null: Anorzor), ism: orqadagi yozuv
      netHit(x, y, z, vx, vy) { const n = ar.nets[x > 0 ? 1 : 0]; if (n.t < 0.4) return; const v = Math.hypot(vx, vy); if (v < 1) return; n.t = 0; n.a = clamp(v * 0.03, 0.12, 0.55); n.hit.value.set(y, Math.max(0.2, z), -x, 0); n.dir.value.set((vy / v) * 0.6, 0.1, -vx / v).normalize(); },
      ballAt(x, y, z, R, k = 1) { const c = (a) => [-a.z, a.x, a.y], e = [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)].map((v) => { const g = c(v), o = [0, 1, 2].map((i) => R[i * 3] * g[0] + R[i * 3 + 1] * g[1] + R[i * 3 + 2] * g[2]); return new T.Vector3(o[1], o[2], -o[0]); }); ball.matrix.makeBasis(...e.map((v) => v.multiplyScalar(k))).setPosition(y, z + 0.11 * k, -x); ball.matrixWorldNeedsUpdate = true; },
      render(cam, dt, t) {
        U.t.value = t; sky.uniforms.t.value = t; camera.aspect = VW / VH; camera.fov = (2 * Math.atan(VH / 2 / cam.F) * 180) / PI; camera.updateProjectionMatrix(); camera.position.set(cam.y, cam.h, -cam.x); camera.rotation.set(-cam.pitch, cam.yaw || 0, 0, 'YXZ');
        const ax = clamp(cam.fx === undefined ? cam.x + 14.5 : cam.fx, -L + 6, L - 5), ay = clamp(cam.fy === undefined ? cam.y : cam.fy, -W, W); U.focus.value.set(ay, -(cam.fx === undefined ? cam.x + 13.5 : cam.fx));
        // soya xaritasi piksel qadamida suriladi, shuning uchun soyalar titramaydi
        const st = (2 * SB) / 2048; tg.set(ay, 0, -ax); qx.crossVectors(new T.Vector3(0, 1, 0), KEY).normalize(); qy.crossVectors(KEY, qx); const a = Math.round(tg.dot(qx) / st) * st - tg.dot(qx), b = Math.round(tg.dot(qy) / st) * st - tg.dot(qy); tg.addScaledVector(qx, a).addScaledVector(qy, b); key.target.position.copy(tg); key.position.copy(tg).addScaledVector(KEY, 34);
        ar.nearSet(cam.x < -L - 0.4 && !cam.yaw); joyT = Math.max(0, joyT - dt); U.joy.value += ((joyT > 0 ? 1 : 0) - U.joy.value) * Math.min(1, dt * 5);
        for (const n of ar.nets) { n.t += dt; n.hit.value.w = n.t < 1.6 ? (n.a || 0) * Math.exp(-n.t * 3.2) * Math.cos(n.t * 13) : 0; }
        dust.step(dt); marks.end(); fx.end(); post.render(scene, camera);
      },
      parse,
    };
  };
})();
