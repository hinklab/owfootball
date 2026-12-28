/* Yangi muxlislar: haqiqiy odam modeli (muxlis-data.js), hammasi bitta modeldan, xudisi har xil rangda.
   Hozircha faqat sinov sahifasida: yig.js qo'shadi, karyera sahifasiga kirmaydi. Bu fayl bo'lmasa sahna.js eski muxlislarni chizadi. */
(function () {
  'use strict';
  const T = window.THREE, D = window.MuxlisData, RANG = [0xb3243c, 0xe7dfd0, 0x24548f, 0x2f3340, 0xd49a34, 0x5e6b78, 0x7c2f33, 0x1c7f7b, 0x3f4b3a, 0xc9c2b4];
  const O = 0.46; // model yerda turgan oyog'idan o'lchangan, o'rindiq undan shuncha baland
  const och = (s, K) => new K(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
  function shakl(d) {
    const g = new T.BufferGeometry(), p = och(d.p, Int16Array), q = new Float32Array(p.length); for (let i = 0; i < p.length; i++) q[i] = p[i] / 8192 - (i % 3 === 1 ? O : 0);
    g.setAttribute('position', new T.BufferAttribute(q, 3)); g.setAttribute('normal', new T.BufferAttribute(och(d.m, Int8Array), 3, true)); g.setAttribute('uv', new T.BufferAttribute(och(d.t, Uint16Array), 2, true)); g.setIndex(new T.BufferAttribute(och(d.i, Uint16Array), 1)); return g;
  }
  let eski = [], yangi = null, tayyor = false, tanlov = true;
  const korsat = () => { const y = tanlov && tayyor; eski.forEach((m) => { m.visible = !y; }); if (yangi) yangi.visible = y; };
  // joylar: [Vector3, burilish, kattalik, rang 0..1]; u: { joy, t } sahnaning umumiy sonlari
  function qur(scene, u, joylar, eskilar) {
    const tex = new T.Texture(), im = new Image(); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    im.onload = () => { tex.image = im; tex.needsUpdate = true; tayyor = true; korsat(); }; im.src = D.rasm;
    const m = new T.MeshLambertMaterial({ map: tex }); m.customProgramCacheKey = () => 'muxlis';
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uJ = u.joy; sh.uniforms.uTm = u.t;
      // sakrash va tebranish eski muxlislarniki bilan bir xil
      sh.vertexShader = 'uniform float uJ,uTm;varying float vBal;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBal=position.y;{float h=fract(sin(instanceMatrix[3].x*12.9+instanceMatrix[3].z*78.2)*4375.);float up=smoothstep(.0,.5,position.y);transformed.y+=uJ*abs(sin(uTm*(5.+2.*h)+h*20.))*.24;transformed.x+=up*(.008*sin(uTm*(.8+h)+h*30.)+uJ*.04*sin(uTm*7.+h*9.));}');
      // rasmning chap yarmi tana: undagi to'q jigarrang joy xudi, faqat o'sha bo'yaladi
      sh.fragmentShader = 'varying float vBal;\n' + sh.fragmentShader.replace('#include <color_fragment>', '').replace('#include <map_fragment>', '#include <map_fragment>\n{vec3 q=diffuseColor.rgb;float l=dot(q,vec3(.3,.6,.1));diffuseColor.rgb=mix(q,vColor.rgb*l*28.,step(vMapUv.x,.5)*smoothstep(.0,.004,q.r-q.b)*(1.-smoothstep(.07,.13,l)));diffuseColor.rgb*=.42+.58*smoothstep(-.35,.55,vBal);}');
    };
    const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3(), c = new T.Color();
    yangi = new T.InstancedMesh(shakl(D[1000]), m, joylar.length); yangi.frustumCulled = false; eski = eskilar;
    joylar.forEach(([v, a, k, r], n) => { yangi.setMatrixAt(n, M.compose(v, q.setFromEuler(e.set(0, a, 0)), s.setScalar(k))); yangi.setColorAt(n, c.set(RANG[(r * RANG.length) | 0])); });
    scene.add(yangi); korsat();
  }
  window.Muxlis = { qur, almash(y) { tanlov = !!y; korsat(); }, get holat() { return { yangi: !!(yangi && yangi.visible), soni: yangi ? yangi.count : 0 }; } };
  document.addEventListener('change', (ev) => { if (ev.target.name === 'muxlis') window.Muxlis.almash(ev.target.value === 'yangi'); });
})();
