'use strict';
/* The sky as a picture with a high brightness range (half floats), painted anew as time and weather change. Planes, glass, cars, water and wet roads mirror it, blurred by their roughness,
   and the same sky lights the whole scene: bright and warm from the side of the sun, blue from above (a light probe with nine numbers). */
const HDR = {
  t: 0, k: { value: 0 }, cov: { value: .3 }, cc: { value: new THREE.Color() }, dirs: null,
  CIR: `float ch(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 4375.85); } float cn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ch(i), ch(i + vec2(1, 0)), f.x), mix(ch(i + vec2(0, 1)), ch(i + vec2(1, 1)), f.x), f.y); } float cir(vec3 n, float cov, float t){ vec2 p = n.xz / (max(n.y, 0.) + .16) * 1.4 + t * .004; p += vec2(cn(p * .7), cn(p * .7 + 9.)) * 1.3; float v = cn(p * vec2(.8, 2.2)) * .5 + cn(p * vec2(2.1, 4.7) + 3.) * .3 + cn(p * 7.) * .2; return smoothstep(.62 - cov * .3, .95 - cov * .2, v) * smoothstep(.01, .2, n.y); }`,
  init() {
    const ok = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_half_float') || renderer.extensions.has('EXT_color_buffer_float'));
    HDR.R = new THREE.WebGLRenderTarget(256, 128, { type: ok ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); HDR.S = new THREE.Scene(); HDR.cam = new THREE.Camera();
    const q = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: Object.assign({ cov: HDR.cov, cc: HDR.cc }, skyU), depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 u; uniform vec3 top, bot, sun, glow, cc; uniform float cov, time, stars, flash; ${HDR.CIR}
        void main(){ float a = (u.x - .5) * 6.28319, e = (u.y - .5) * 3.14159; vec3 n = vec3(cos(e) * cos(a), sin(e), cos(e) * sin(a)); float y = max(n.y, 0.), s = max(dot(n, sun), 0.); vec3 c = mix(bot, top, pow(y, .55)); c += glow * (pow(s, 6.) * .45 + pow(s, 60.) * 1.6 + pow(s, 700.) * 5.); c = mix(c, cc * (1. + pow(s, 8.) * 1.4), cir(n, cov, time) * .75); c = mix(c, bot * .3, smoothstep(0., -.12, n.y)); gl_FragColor = vec4(c + flash * .5, 1.); }` })); q.frustumCulled = false; HDR.S.add(q);
    Gfx.U.gEnv.value = HDR.R.texture; HDR.L = new THREE.LightProbe(); scene.add(HDR.L); HDR.dirs = []; for (let i = 0; i < 72; i++) { const y = 1 - (i + .5) / 36, r = Math.sqrt(1 - y * y), a = i * 2.39996; HDR.dirs.push(V3(Math.cos(a) * r, y, Math.sin(a) * r)); }
    HDR.B = [0, 0, 0, 0, 0, 0, 0, 0, 0]; HDR.c = new THREE.Color(); HDR.w = new THREE.Color(1, 1, 1);
  },
  tick(dt) {
    if (!HDR.R) HDR.init(); HDR.cov.value = clamp(.18 + wxNow.dark * 1.1, 0, 1); HDR.cc.value.copy(clouds.material.uniforms.col.value).multiplyScalar(1.15); HDR.k.value = SET.quality > 0 ? 1 : 0; if (!(Gfx.U.gWet.value >= 0 && Gfx.U.gWet.value <= 1)) Gfx.U.gWet.value = 0; /* a broken number here would paint all ground black for good */ Gfx.U.gWet.value += (Math.min(1, wxNow.rain * 2.4) - Gfx.U.gWet.value) * (1 - Math.exp(-dt / (wxNow.rain > .1 ? 8 : 40)));
    // the lamp part stays even; the rest comes from the sky itself, so the total brightness is the same as before
    const hi = hemi.intensity, up = (hemi.color.r * .3 + hemi.color.g * .59 + hemi.color.b * .11) * hi; hemi.intensity = hi * .54; HDR.t -= dt;
    if (HDR.t <= 0 || W.flash > 0) { HDR.t = .5; const sh = HDR.L.sh.zero().coefficients, U = skyU, sd = U.sun.value, c = HDR.c; for (const d of HDR.dirs) { const y = Math.max(d.y, 0), s = Math.max(0, d.dot(sd)); c.lerpColors(U.bot.value, U.top.value, Math.pow(y, .55)); const g = Math.pow(s, 6) * .5 + Math.pow(s, 60) * 2; c.r += U.glow.value.r * g; c.g += U.glow.value.g * g; c.b += U.glow.value.b * g; const l = c.r * .3 + c.g * .59 + c.b * .11; c.r += (l - c.r) * .45; c.g += (l - c.g) * .45; c.b += (l - c.b) * .45; if (d.y < 0) c.multiplyScalar(.42); THREE.SphericalHarmonics3.getBasisAt(d, HDR.B); for (let k = 0; k < 9; k++) { sh[k].x += c.r * HDR.B[k]; sh[k].y += c.g * HDR.B[k]; sh[k].z += c.b * HDR.B[k]; } }
      HDR.L.sh.scale(4 * Math.PI / HDR.dirs.length); const e = HDR.L.sh.getIrradianceAt(V3(0, 1, 0), V3()); HDR.up = Math.max(.001, e.x * .3 + e.y * .59 + e.z * .11);
      if (SET.quality > 0) { const o = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.setRenderTarget(HDR.R); renderer.render(HDR.S, HDR.cam); renderer.setRenderTarget(o); renderer.autoClear = ac; } }
    HDR.L.intensity = up * .8 / HDR.up;
  }
};
/* Light effects on the finished picture, and the mirror on the water. The picture is first drawn into a texture that also remembers how far away everything is.
   High: everything. Medium: a smaller mirror every second frame and coarser contact shading. Low: none of this, the picture goes straight to the screen.
   eco goes up by itself when a device is too slow: 1 = no mirror, 2 = nothing. */
const Post = {
  eco: 0, m4: new THREE.Matrix4(), inv: new THREE.Matrix4(), was: new THREE.Matrix4(), v: new THREE.Vector4(), s: new THREE.Vector2(),
  U: { tC: { value: null }, tD: { value: null }, tB: { value: null }, tR: { value: null }, tA: { value: null }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() }, inv: { value: new THREE.Matrix4() }, was: { value: new THREE.Matrix4() }, sunP: { value: new THREE.Vector3() }, blur: { value: 0 }, own: { value: 0 }, dir: { value: new THREE.Vector2() }, tone: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color() }, ao: { value: 0 }, t: { value: 0 }, tan: { value: new THREE.Vector2() } },
  on: () => SET.quality > 0 && Post.eco < 2 && !Post.bad && renderer.capabilities.isWebGL2,
  aoOn: () => SET.quality > 0 && Post.eco < 1,
  /* a texture to draw in that keeps the colours exactly as on the screen */
  rt(w, h, o = {}) { const r = new THREE.WebGLRenderTarget(w, h, Object.assign({ depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }, o)); if (o.screen) { r.isXRRenderTarget = true; r.texture.colorSpace = THREE.SRGBColorSpace; r.texture.internalFormat = 'RGBA8'; } return r; },
  init() {
    const mk = (f, d = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: Post.U, defines: d, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'in vec3 position; out vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `precision highp float; precision highp sampler2D; in vec2 u; out vec4 o; uniform sampler2D tC, tD, tB, tR, tA; uniform vec2 px, nf, dir, tan; uniform mat4 inv, was; uniform vec3 sunP, tone, sunC; uniform float blur, own, ao, t;
      float dist(vec2 p){ float z = texture(tD, p).r; return nf.x * nf.y / (nf.y - z * (nf.y - nf.x)); } float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }\n${f}` });
    const S = Post.S = new THREE.Scene(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); Post.q = new THREE.Mesh(g); Post.q.frustumCulled = false; S.add(Post.q); Post.cam = new THREE.Camera();
    Post.M = {
      // what is bright enough to glow; alpha = open sky, where the beams come from
      pick: mk('void main(){ vec3 c = vec3(0.); float s = 0.; for (int i = 0; i < 4; i++) { vec2 p = u + (vec2(i & 1, i >> 1) - .5) * px * 2.; vec3 q = texture(tC, p).rgb; float far = step(.99999, texture(tD, p).r); float l = max(q.r, max(q.g, q.b)); c += q * smoothstep(.86, 1., l) * mix(1., .35, far); s += far * (.25 + .75 * smoothstep(.55, .95, l)); } o = vec4(c, s) * .25; }'),
      blur: mk('void main(){ vec4 c = texture(tB, u) * .204; float w[4] = float[4](.18, .124, .066, .028); for (int i = 0; i < 4; i++) { vec2 d = dir * (float(i) * 1.6 + 1.3); c += (texture(tB, u + d) + texture(tB, u - d)) * w[i]; } o = c; }'),
      // beams: how much open sky lies between here and the sun
      rays: mk('void main(){ vec2 d = (sunP.xy - u) / 18.; float a = 0., w = 1., n = 0.; vec2 p = u + d * ign(gl_FragCoord.xy); for (int i = 0; i < 18; i++) { a += texture(tB, clamp(p, 0., 1.)).a * w; n += w; w *= .94; p += d; } a /= n; float r = length((u - sunP.xy) * vec2(px.y / px.x, 1.)); o = vec4(a * a * exp(-r * 1.7) * sunP.z); }'),
      // contact shading: corners and gaps get less light from the sky
      ao: mk(`vec3 at(vec2 p){ float d = dist(p); return vec3((p * 2. - 1.) * tan * d, -d); }
        void main(){ vec2 u0 = u + px * .5; /* the middle of a dot, not the seam between two */ vec3 P = at(u0); float D = -P.z; if (D > 420.) { o = vec4(1.); return; } vec3 n = normalize(cross(dFdx(P), dFdy(P))); float R = clamp(D * .035, .35, 5.), a = ign(gl_FragCoord.xy) * 6.283, s = 0.; for (int i = 0; i < AN; i++) { float r = (float(i) + .5) / float(AN); a += 2.4; vec2 q = u0 + vec2(cos(a), sin(a)) * r * R / (D * tan * 2.); vec3 v = at(q) - P; float l = length(v); s += max(0., dot(v, n) / (l + .001) - .15) * smoothstep(R * 1.6, R * .3, l); } o = vec4(clamp(1. - s * 3. / float(AN), 0., 1.)); }`, { AN: LITE ? 6 : 10 }),
      // everything together: blur by movement, contact shading, glow, beams, colours
      out: mk(`void main(){ vec3 c = texture(tC, u).rgb; float z = texture(tD, u).r, D = dist(u);
        if (blur > 0.) { vec4 w = inv * vec4(u * 2. - 1., z * 2. - 1., 1.); vec4 q = was * vec4(w.xyz / w.w, 1.); vec2 v = (u - (q.xy / q.w * .5 + .5)) * blur * smoothstep(own, own * 1.6 + .01, D); float l = length(v / px), m = 14.; if (l > .7 && q.w > 0.) { v *= min(1., m / l); float n = 1., j = ign(gl_FragCoord.xy) - .5; for (int i = 0; i < TAPS; i++) { vec2 p = u + v * ((float(i) + .5 + j) / float(TAPS) - .5); if (dist(p) > own) { c += texture(tC, p).rgb; n += 1.; } } c /= n; } }
        #ifdef AO
        float a = 0., k = 0.; for (int i = 0; i < AB; i++) { vec2 p = u + ((AB < 5 ? vec2(i & 1, i >> 1) * 2. - 1. : vec2(i & 3, i >> 2) - vec2(1.5, float(AB) / 8. - .5))) * px * (AB < 5 ? 1.4 : 2.); float e = abs(dist(p) - D), g = 1. / (.02 + e / D * 8.); a += texture(tA, p).r * g; k += g; } a = mix(a / k, 1., smoothstep(250., 420., D)); c *= mix(vec3(.55, .62, .74), vec3(1.), a) * mix(.6, 1., a);
        #endif
        c += texture(tB, u).rgb * .34 * (1. - c * .5); float r = texture(tR, u).r; c = 1. - (1. - c) * (1. - sunC * r * .85);
        // colours: cool shadows, warm lights, a little darker towards the corners, a trace of film grain
        float l = dot(c, vec3(.3, .59, .11)); c += mix(vec3(-.03, .0, .035), vec3(.045, .016, -.04), smoothstep(.12, .8, l)) * tone.x; c = mix(vec3(l), c, tone.y); c = mix(c, c * c * (3. - 2. * c), .16); vec2 e = u - .5; c *= 1. - dot(e, e) * .34; vec2 g = fract(gl_FragCoord.xy * vec2(.1031, .1030) + t * .137); g += dot(g, g.yx + 33.33); c += (fract((g.x + g.y) * g.x * 7.) - .5) * .01; o = vec4(clamp(c, 0., 1.), 1.); }`)
    };
    for (const k of ['AO', '']) { const m = k ? Post.M.out.clone() : Post.M.out; m.uniforms = Post.U; m.defines = { TAPS: LITE ? 3 : 8, AB: LITE ? 4 : 12 }; if (k) m.defines.AO = 1; Post.M['out' + k] = m; }
  },
  size(w, h) {
    const Q = SET.quality + (Post.aoOn() ? 0 : 10); if (Post.w === w && Post.h === h && Post.Q === Q) return; for (const k of ['A', 'b1', 'b2', 'ry', 'ao']) { if (!Post[k]) continue; Post[k].depthTexture?.dispose(); Post[k].dispose(); Post[k] = null; } Post.w = w; Post.h = h; Post.Q = Q; const hi = SET.quality > 1, q = 4, a = Math.max(1, w >> 2), b = Math.max(1, h >> 2);
    Post.A = Post.rt(w, h, { screen: 1, depthBuffer: true, samples: hi && !LITE ? 4 : 2 }); const d = Post.A.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; Post.b1 = Post.rt(a, b); Post.b2 = Post.rt(a, b); Post.ry = Post.rt(a, b); if (Post.aoOn()) Post.ao = Post.rt(Math.max(1, hi ? w >> 1 : w / 2.6 | 0), Math.max(1, hi ? h >> 1 : h / 2.6 | 0));
  },
  pass(m, to) { Post.q.material = Post.M[m]; renderer.setRenderTarget(to); renderer.render(Post.S, Post.cam); },
  /* the world, with everything on top. The cockpit is drawn afterwards, straight on the screen, so the instruments stay sharp */
  /* if an effect fails, the game goes on without the effects */
  world() {
    const au = renderer.shadowMap.autoUpdate, ac = renderer.autoClear; try { Post.full(au); } catch (e) { Safe.fail('effects', e); Post.bad = 1; try { Post.drop(); } catch { } renderer.setRenderTarget(null); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = au; renderer.render(scene, camera); }
  },
  full(au) {
    Safe.run('mirror', () => { try { Mirror.draw(); } catch (e) { sea.visible = true; Mirror.U.mirK.value = 0; renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = au; throw e; } }); if (!Post.on()) { Post.A && Post.drop(); renderer.render(scene, camera); return; }
    if (!Post.M) Post.init(); const U = Post.U, s = renderer.getDrawingBufferSize(Post.s); Post.size(s.x, s.y); const hi = SET.quality > 1, ac = renderer.autoClear;
    renderer.setRenderTarget(Post.A); renderer.render(scene, camera); renderer.shadowMap.autoUpdate = false; U.tC.value = Post.A.texture; U.tD.value = Post.A.depthTexture; U.px.value.set(1 / s.x, 1 / s.y); U.nf.value.set(camera.near, camera.far);
    const P = Post.m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); U.inv.value.copy(P).invert(); U.was.value.copy(Post.was); const e = camera.position, jump = !Post.last || Post.last.distanceTo(e) > 60; U.blur.value = SET.blur === false || Shops.in || jump || G.paused || UI.scr ? 0 : .5 * Math.min(1.5, (1 / 60) / Math.max(.004, Post.dt || .0167)); Post.was.copy(P); (Post.last ||= V3()).copy(e);
    U.own.value = cockpit?.visible ? 0 : G.mode === 'plane' && G.ship ? e.distanceTo(G.ship.pos) + G.ship.p.len * .7 : G.player ? e.distanceTo(G.player.pos) + 2.5 : 5; U.t.value = (U.t.value + 17.3) % 911; U.tan.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]);
    // the sun on the screen
    const v = Post.v.set(skyU.sun.value.x, skyU.sun.value.y, skyU.sun.value.z, 0).applyMatrix4(P), up = sstep(-.03, .08, skyU.sun.value.y), x = v.x / v.w * .5 + .5, y = v.y / v.w * .5 + .5, edge = v.w > 0 ? sstep(.9, .2, Math.max(Math.abs(x - .5), Math.abs(y - .5)) - .25) : 0; U.sunP.value.set(x, y, edge * up * (1 - wxNow.dark) * (.75 + .5 * sstep(.5, .1, skyU.sun.value.y))); U.sunC.value.copy(sun.color); U.tone.value.set(.7, 1.05 - .08 * wxNow.dark, 0);
    renderer.autoClear = false; Post.pass('pick', Post.b1); if (U.sunP.value.z > .01) { U.tB.value = Post.b1.texture; Post.pass('rays', Post.ry); Post.dark = 0; } else if (!Post.dark) { renderer.setRenderTarget(Post.ry); renderer.setClearColor(0, 0); renderer.clear(true, false, false); Post.dark = 1; }
    U.tB.value = Post.b1.texture; U.dir.value.set(4 / s.x, 0); Post.pass('blur', Post.b2); U.tB.value = Post.b2.texture; U.dir.value.set(0, 4 / s.y); Post.pass('blur', Post.b1); U.tB.value = Post.b1.texture; U.tR.value = Post.ry.texture;
    const ao = Post.ao; if (ao) { Post.pass('ao', ao); U.tA.value = ao.texture; } Post.pass(ao ? 'outAO' : 'out', null); Post.check(s); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = au;
  },
  /* not every graphics chip can do all this. If the first pictures come out black or with an error, the game goes on without the effects */
  check(s) { if (Post.seen > 2) return; Post.seen = (Post.seen || 0) + 1; const gl = renderer.getContext(), p = new Uint8Array(4); let sum = 0; for (const [x, y] of [[.2, .8], [.5, .5], [.8, .8], [.3, .2], [.7, .3], [.5, .95]]) { gl.readPixels(Math.floor(s.x * x), Math.floor(s.y * y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); sum += p[0] + p[1] + p[2]; } if (gl.getError() || !sum) { Post.bad = 1; Post.drop(); renderer.setRenderTarget(null); renderer.autoClear = true; renderer.render(scene, camera); } },
  drop() { Post.w = 0; for (const k of ['A', 'b1', 'b2', 'ry', 'ao']) if (Post[k]) { Post[k].depthTexture?.dispose(); Post[k].dispose(); Post[k] = null; } }
};
/* water that mirrors the land, the city and the sky: the world drawn once more from below the surface, smaller */
const Mirror = {
  n: 0, U: { mir: { value: null }, mirM: { value: new THREE.Matrix4() }, mirK: { value: 0 } }, cam: new THREE.PerspectiveCamera(), pl: new THREE.Plane(), p4: new THREE.Vector4(), q4: new THREE.Vector4(), a: new THREE.Vector3(), b: new THREE.Vector3(),
  /* is there any water in view, nearby? */
  near() { const e = camera.position, d = camera.getWorldDirection(Mirror.a), an = Math.atan2(d.x, d.z); for (const r of [25, 90, 260, 700, 1500]) for (const s of [-.6, 0, .6]) if (terrainY(e.x + Math.sin(an + s) * r, e.z + Math.cos(an + s) * r) < -.4) return true; return false; },
  /* Medium: things too small to be seen in the water are left out. That is about two thirds of all */
  small: [], sift() { const L = Mirror.small, e = camera.position; L.length = 0; scene.traverseVisible(o => { const s = o.isMesh && !o.isInstancedMesh && o.frustumCulled && o.geometry.boundingSphere; if (s && s.radius * o.matrixWorld.getMaxScaleOnAxis() < Mirror.a.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(e) * .02) L.push(o, o.layers.mask); }); for (const A of live.values()) for (const g of [A.cars?.g, Folk.sets.get(A.a.i)?.g]) if (g?.visible) for (const o of g.children) L.push(o, o.layers.mask); },
  draw() {
    const U = Mirror.U, e = camera.position, hi = SET.quality > 1, h = e.y; if (SET.quality < 1 || Post.eco || Post.bad || h < .4 || h > 900 || !sea.visible || W.vis < 700) { U.mirK.value = 0; return; }
    if (!(Mirror.n++ % 12)) Mirror.see = Mirror.near(); if (!Mirror.see) { U.mirK.value = Mirror.small.length = 0; return; } U.mirK.value = sstep(900, 350, h); if (!hi && Mirror.n % 2 && Mirror.R) return;
    const s = renderer.getDrawingBufferSize(Post.s), k = hi ? .5 : .3, w = Math.max(64, Math.round(s.x * k)), g = Math.max(64, Math.round(s.y * k)); if (!Mirror.R || Mirror.R.width !== w || Mirror.R.height !== g) { Mirror.R?.dispose(); Mirror.R = Post.rt(w, g, { screen: 1, depthBuffer: true }); U.mir.value = Mirror.R.texture; }
    const c = Mirror.cam, t = camera.getWorldDirection(Mirror.a), up = Mirror.b.set(0, 1, 0).applyQuaternion(camera.quaternion); c.position.set(e.x, -e.y, e.z); c.up.set(up.x, -up.y, up.z); c.lookAt(e.x + t.x, -(e.y + t.y), e.z + t.z); c.near = camera.near; c.far = hi ? camera.far : camera.far; c.projectionMatrix.copy(camera.projectionMatrix); c.projectionMatrix.elements[8] *= -1; c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    U.mirM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // cut away everything below the water
    const P = Mirror.pl.set(Mirror.a.set(0, 1, 0), 0).applyMatrix4(c.matrixWorldInverse), q = Mirror.p4.set(P.normal.x, P.normal.y, P.normal.z, P.constant), M = c.projectionMatrix.elements, z = Mirror.q4.set((Math.sign(q.x) + M[8]) / M[0], (Math.sign(q.y) + M[9]) / M[5], -1, (1 + M[10]) / M[14]); q.multiplyScalar(2 / q.dot(z)); M[2] = q.x; M[6] = q.y; M[10] = q.z + 1; M[14] = q.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    c.layers.set(0); if (G.mode === 'plane' && !cockpit?.visible) c.layers.enable(1); const au = renderer.shadowMap.autoUpdate, rv = rain.visible; renderer.shadowMap.autoUpdate = false; sea.visible = rain.visible = false; const sk = sky.position.y; sky.position.y = -e.y; sky.updateMatrixWorld(); const L = Mirror.small; if (hi) L.length = 0; else if (Mirror.n % 24 < 2 || !L.length) Mirror.sift(); for (let i = 0; i < L.length; i += 2) { L[i + 1] = L[i].layers.mask; L[i].layers.mask = 0; } renderer.setRenderTarget(Mirror.R); try { renderer.render(scene, c); } finally { for (let i = 0; i < L.length; i += 2) L[i].layers.mask = L[i + 1]; } renderer.setRenderTarget(null); sky.position.y = sk; sky.updateMatrixWorld(); sea.visible = true; rain.visible = rv; renderer.shadowMap.autoUpdate = au;
  }
};
Object.assign(seaU, Mirror.U, { gEnv: Gfx.U.gEnv, envK: HDR.k });
/* specks of dust and pollen that light up against the sun, and steam from the roofs of the city */
const Motes = {
  t: 0,
  init() { const r = rng(77), P = []; for (let i = 0; i < 420; i++) P.push(r() * 16, r() * 8, r() * 16); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = Motes.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 0 }, px: { value: 1 }, sun: skyU.sun, col: { value: new THREE.Color() } },
    vertexShader: 'uniform float t, px; uniform vec3 sun; varying float a; void main(){ vec3 p = position + vec3(t * .5 + sin(t * .4 + position.z) * .6, sin(t * .3 + position.x * 2.) * .5 - t * .06, cos(t * .35 + position.y) * .6); p = mod(p - cameraPosition + vec3(8., 4., 8.), vec3(16., 8., 16.)) - vec3(8., 4., 8.); vec4 v = viewMatrix * vec4(p + cameraPosition, 1.); float d = length(p); a = smoothstep(8., 5., d) * smoothstep(.4, 1.4, d) * (.3 + .7 * pow(max(dot(normalize(p), sun), 0.), 5.)); gl_Position = projectionMatrix * v; gl_PointSize = clamp(px * .028 / max(.3, d), 2.5, 11.); }',
    fragmentShader: 'uniform vec3 col; uniform float k; varying float a; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(col, a * k * smoothstep(1., .2, r)); }' })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); },
  tick(dt) {
    if (!Motes.m) Motes.init(); const m = Motes.m, u = m.material.uniforms, low = camera.position.y - Math.max(terrainY(camera.position.x, camera.position.z), 0) < 60, still = G.mode === 'foot' || G.ship && G.ship.vel && G.ship.vel.length() < 25; u.k.value = SET.quality > 0 && low && still && wxNow.rain < .1 ? .8 * sstep(.02, .2, skyU.sun.value.y) : 0; m.visible = u.k.value > .02; if (m.visible) { u.t.value = (u.t.value + dt) % 9600; u.px.value = renderer.domElement.height; u.col.value.copy(sun.color).multiplyScalar(1.1); }
    if (SET.quality < 1 || (Motes.t -= dt) > 0) return; Motes.t = .45; for (const A of live.values()) { const L = A.city?.vents; if (!L || !L.length) continue; const f = G.focus, l = toLocal(A.a, f.x, f.z, Motes.v ||= V3()); for (let k = 0; k < 6; k++) { const q = L[Math.floor(Math.random() * L.length)]; if (Math.hypot(q[0] - l.x, q[2] - l.z) > 190) continue; const w = toWorld(A.a, q[0], 0, q[2]); w.y = A.a.el + q[1]; FX.puff(w, { life: 4, s0: .7, s1: 4.5, c0: 0xd9dde0, a: .22, v: V3(.6, 1.6, .3) }); break; } }
  }
};
