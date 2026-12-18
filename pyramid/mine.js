// 地下の炭坑: 読み込み、灯り、地底湖、当たり判定
export const MY = -60;
export async function loadMine({ THREE, geometry, material, MAT, G, cam }) {
  const { sin, cos, max, min, hypot, random } = Math, ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const r = await fetch('mine.json'); if (!r.ok) throw Error('mine ' + r.status); const REC = await r.json();
  const g = new THREE.Group(), pair = new THREE.Group(); g.position.y = MY; g.visible = false; let D;
  const mats = { rock: material('rock', { bump: .06 }), relic: material('prop', { bump: .012 }), felt: MAT.felt, gloss: MAT.gloss, glass: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.75, .62) }) };
  for (const q of REC) if (q.type === 'mesh') { const m = new THREE.Mesh(geometry(q), mats[q.kind]); m.name = q.name; m.castShadow = q.kind !== 'glass' && q.kind !== 'rock'; m.receiveShadow = q.kind !== 'glass'; (q.name.startsWith('M_') ? pair : g).add(m); } else D = q;
  pair.scale.setScalar(.56); pair.position.set(-.42, .19, -9); pair.rotation.y = -.24; g.add(pair);
  // ランタン: 近くの4つだけを本物の光源にする。イルカのそばの1つは影つき
  const pool = [...Array(4)].map(() => new THREE.PointLight(0xffb468, 0, 14, 1.45)), key = new THREE.PointLight(0xffb670, 0, 16, 1.4), blue = new THREE.PointLight(0x7fb4ff, 0, 16, 1.3), lights = [...pool, key, blue];
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.near = .3; key.shadow.camera.far = 15; key.shadow.autoUpdate = false; key.shadow.normalBias = .03; key.shadow.bias = -.002; key.shadow.radius = 3;
  g.add(...lights); const K0 = D.lan.reduce((b, p, i) => hypot(p[0] + .42, p[2] + 11.5) < hypot(D.lan[b][0] + .42, D.lan[b][2] + 11.5) ? i : b, 0); key.position.set(D.lan[K0][0] + .34, D.lan[K0][1] + .02, D.lan[K0][2] + .34);
  const GL = [[0, 2.0, 3.6, 0xcfe0ff, 9], [.2, 1.9, -19.5, 0x6f9fe8, 8], [3, 4.2, -44.6, 0x9cc0ff, 13], [29.2, 1.5, -36.6, 0x46d8d0, 16]];
  const pts = (arr, vs, fs, blend = THREE.AdditiveBlending) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); const p = new THREE.Points(b, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: blend, uniforms: { uT: G.uT, px: PX, c0: { value: cam.position } }, vertexShader: 'uniform float uT,px;uniform vec3 c0;varying float b;' + vs, fragmentShader: 'varying float b;' + fs })); p.frustumCulled = false; g.add(p); return p; };
  const PX = { value: 700 };
  pts(D.lan.flat(), 'void main(){b=.9+.1*sin(uT*9.+position.x*5.)*sin(uT*5.3+position.z);vec4 m=modelViewMatrix*vec4(position,1.);b*=exp(m.z*.05);m.z+=.16;gl_PointSize=min(px*1.5/-m.z,900.);gl_Position=projectionMatrix*m;}', 'void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.60,.24)*(exp(-d*d*38.)*1.3+exp(-d*5.)*.42)*b*smoothstep(1.,.6,d),1.);}');
  { const a = []; for (let i = 0; i < 320; i++) a.push(random() * 14, random() * 2.8, random() * 14); // 灯りに舞う炭塵
    pts(a, 'void main(){vec3 p=position;p.x+=sin(uT*.13+p.z*3.)*.6;p.z+=cos(uT*.11+p.x*2.)*.6;p.y=mod(p.y-uT*.025+sin(uT*.2+p.x)*.2,2.8);vec2 o=mod(p.xz-c0.xz,14.)-7.;p.xz=c0.xz+o;b=(.5+.5*sin(uT*.7+position.x*9.))*smoothstep(7.,4.,length(o));vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(px*.018/-m.z,1.,7.);gl_Position=projectionMatrix*m;}', 'void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.72,.42)*.34*b*smoothstep(1.,.1,d),1.);}'); }
  const [lx, lz, lr] = D.pool; { const a = []; for (let i = 0; i < 260; i++) { const t = random() * 6.283, q = i < 150 ? random() * lr : lr + .1 + random() * 1.6; a.push(lx + cos(t) * q, i < 150 ? -.1 + random() ** 2 * 1.6 : .06, lz + sin(t) * q); }
    pts(a, 'void main(){vec3 p=position;p.y+=sin(uT*.6+p.x*7.)*.06;b=pow(.5+.5*sin(uT*(.6+fract(p.x*3.))+p.z*9.),2.);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(px*.06/-m.z,1.5,22.);gl_Position=projectionMatrix*m;}', 'void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.25,1.,.88)*(exp(-d*d*12.)+.25*exp(-d*3.))*b*smoothstep(1.,.7,d),1.);}'); }
  const water = new THREE.Mesh(new THREE.CircleGeometry(lr + 1.1, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: { uT: G.uT, uN: G.uN }, vertexShader: 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: `varying vec3 w;uniform float uT;uniform sampler2D uN;void main(){vec2 p=w.xz;float a=texture2D(uN,p*.11+uT*.008).r,b=texture2D(uN,p*.17-uT*.011).g,c=texture2D(uN,p*.5+vec2(a,b)*.2+uT*.01).b;vec3 V=normalize(cameraPosition-w);float f=pow(1.-max(V.y,0.),3.);float r=length(p-vec2(${lx.toFixed(2)},${lz.toFixed(2)}));vec3 k=mix(vec3(.012,.17,.17),vec3(.004,.045,.055),smoothstep(0.,4.5,r));float l=smoothstep(.06,.0,abs(a+c*.5-b-.25));k+=vec3(.05,.42,.38)*l*.5*smoothstep(5.,1.,r);k+=vec3(.09,.22,.24)*f*(.4+c);gl_FragColor=vec4(k,.90);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` })); water.position.set(lx, -.15, lz); g.add(water);
  const beam = (geo, x, y, z, col, fs) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: G.uT, uN: G.uN, c: { value: new THREE.Color(col) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float uT;uniform sampler2D uN;void main(){' + fs + '}' })); m.position.set(x, y, z); g.add(m); return m; };
  beam(new THREE.PlaneGeometry(5.2, 4.2), 0, 1.75, 7.7, 0xdfeaff, 'vec2 p=(u-vec2(.5,.56))*vec2(2.1,2.);float d=length(p);gl_FragColor=vec4(c*(exp(-d*d*3.2)*2.6),1.);');
  for (const k of [1, .62]) beam(new THREE.CylinderGeometry(1.1 * k, 1.75 * k, 13, 24, 1, true), 3, 7.4, -46, 0xa9c8ff, 'float n=texture2D(uN,vec2(u.x*2.,u.y*.12+uT*.006)).r;gl_FragColor=vec4(c*(.04+.16*n*n)*smoothstep(0.,.35,u.y)*(.4+.6*u.y),1.);');
  // 歩ける範囲
  const w2 = (x, z, s) => { const [ax, az, bx, bz, w0, w1] = s, dx = bx - ax, dz = bz - az, t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return w0 + (w1 - w0) * t - hypot(x - ax - t * dx, z - az - t * dz); };
  const net = (x, z) => { let d = -99; for (const s of D.seg) d = max(d, w2(x, z, s)); return d; };
  const keep = P => { for (let k = 0; k < 5; k++) { const d = net(P.x, P.z); if (d >= .5) break; const e = .06, gx = net(P.x + e, P.z) - net(P.x - e, P.z), gz = net(P.x, P.z + e) - net(P.x, P.z - e), l = hypot(gx, gz) || 1; P.x += gx / l * (.5 - d); P.z += gz / l * (.5 - d); } const dx = P.x - lx, dz = P.z - lz, r = hypot(dx, dz); if (r < lr + .1 && r > .01) { P.x = lx + dx / r * (lr + .1); P.z = lz + dz / r * (lr + .1); } };
  const c1 = new THREE.Color(); const update = (P, T, h) => {
    PX.value = h * .95; const near = D.lan.map((p, i) => [hypot(p[0] - P.x, p[2] - P.z), p, i]).filter(q => q[2] !== K0).sort((a, b) => a[0] - b[0]), fl = i => .93 + .07 * sin(T * 8.7 + i * 5) * sin(T * 5.1 + i * 3);
    pool.forEach((l, i) => { const [d, p, k] = near[i]; l.position.set(p[0], p[1], p[2]); l.intensity = 8.5 * fl(k) * (1 - ss(10, 17, d)) * ss(0, 1.5, near[4][0] - d + .6); });
    key.intensity = 15 * fl(K0) * (1 - ss(17, 24, hypot(P.x - key.position.x, P.z - key.position.z)));
    let b = GL[0], bd = 1e9; for (const q of GL) { const d = hypot(q[0] - P.x, q[2] - P.z); if (d < bd) { bd = d; b = q; } } blue.position.set(b[0], b[1], b[2]); blue.color.copy(c1.set(b[3])); blue.intensity = b[4] * (1 - ss(13, 18, bd));
  };
  return { g, pair, D, lights, key, net, keep, update };
}
