'use strict';
/* What makes the far lands special. arctic (4.3): slippery runways, blizzards and northern lights.
   desert (4.4): a canyon through a high plateau, sandstorms, and thin hot air by day.
   jungle (4.5): a wide river, a heavy shower every afternoon, and dirt strips that turn to mud. A land gets its effects from a flag in ISLANDS. */
Object.assign(WX, { Blizzard: { vis: 900, wind: 6.5, gust: 2.4, rain: .95, dark: .22, tint: 0xeef4f8 }, Sandstorm: { vis: 800, wind: 8, gust: 2.6, rain: .7, dark: .3, tint: 0xc98f52 }, 'Tropical rain': { vis: 1500, wind: 4, gust: 1.8, rain: 1.15, dark: .55 } });
const Lands = {
  soft: new Set(['Blizzard', 'Sandstorm']), air: 1, // air: how thick the air is, 1 on a cool day
  at: p => ISLANDS[nearestAirport(p.x, p.z).a.isl],
  /* the weather a land makes of the general weather, or null */
  wx(I, k) { if (I.arctic) return k === 'Rain' || k === 'Thunderstorm' ? 'Blizzard' : k === 'Light fog' ? 'Snow' : null; if (I.desert) return k === 'Rain' || k === 'Thunderstorm' ? 'Sandstorm' : k === 'Light fog' || k === 'Thick fog' ? 'Dust storm' : null; if (I.jungle) return k === 'Rain' || k === 'Clear' && W.t > 14 && W.t < 16.5 && !W.freezeWx ? 'Tropical rain' : null; return null; },
  /* how muddy a dirt runway is, 0 to 1. It gets soaked in half a minute and needs two minutes to dry */
  wet: 0, mud: a => a?.strip && ISLANDS[a.isl].jungle && Strip.surf(a) !== 'paved' ? Lands.wet : 0,
  /* the heat of the day, 0 to 1, and what it does: 45 degrees makes the air about 14 percent thinner */
  heat: I => I.desert ? sstep(7, 12, W.t) * (1 - sstep(16.5, 21, W.t)) : 0, temp: I => Math.round(19 + 26 * Lands.heat(I)),
  /* changes to the bare land, before the airports are levelled */
  canyon: x => -4350 + 650 * Math.sin(x * .0009 + .6) + 230 * Math.sin(x * .0025),
  river: v => 700 * Math.sin(v * .0006 + .5) + 300 * Math.sin(v * .0017),
  shape(I, x, z, y) {
    if (I.jungle) { // the river from the mountains to the sea, and a side arm
      const u = x - I.x, v = z - I.z, sl = (Lands.river(v + 20) - Lands.river(v - 20)) / 40, d1 = v > -4600 ? Math.abs(u - Lands.river(v)) / Math.hypot(1, sl) - sstep(-4600, 6000, v) * 45 : 1e9, w = -2300 + 420 * Math.sin(u * .0011), d2 = u > Lands.river(-2300) && u < 7000 ? Math.abs(v - w) * .93 + 25 : 1e9, d = Math.min(d1, d2); if (d < 330) y = Math.min(y, lerp(-7, Math.max(y, 2), sstep(80, 300, d)));
    }
    if (I.desert) {
      const u = x - I.x, v = z - I.z, wob = fbm(x * .0007 + 9, z * .0007) * 1500, p = Math.hypot(u / 6700, (v + 4700 + wob * .35) / 2900) + wob / 9000, m = sstep(1.04, .9, p); if (m > 0) y = lerp(y, 178 + fbm(x * .0016, z * .0016) * 26, m);
      const c = Lands.canyon(u), k = 1 / Math.hypot(1, (Lands.canyon(u + 20) - Lands.canyon(u - 20)) / 40), d = Math.abs(v - c) * k; if (d < 380 && Math.abs(u) < 7600) { const w = sstep(120, 330, d), step = Math.floor(w * 4) / 4 + sstep(.55, 1, w * 4 % 1) / 4; y = Math.min(y, lerp(9, Math.max(y, 9), Math.min(1, step))); }
    }
    return y;
  },
  /* sand stays low: above it the sky is clear */
  vis: (v, y) => W.local === 'Sandstorm' ? lerp(v, 6500, sstep(650, 1050, y)) : v,
  /* how well wheels brake on ice: 1 is dry asphalt */
  grip: I => I.arctic ? W.local === 'Blizzard' ? .32 : .4 : .5,
  slide: I => I.arctic ? 1.7 : 2.2,
  /* once a frame: the glow in the sky, and a word of advice the first time */
  tick(I) {
    Safe.run('trees', () => Wood.tick(I)); skyU.time.value = performance.now() / 1000 % 5000; const a = I.arctic && !Lands.soft.has(W.local) ? skyU.stars.value * (.7 + .3 * Math.sin(skyU.time.value * .05)) : 0; skyU.aur.value = lerp(skyU.aur.value, a, .02); if (!S || G.mode === 'menu' || G.drill) return; const T = S.st ||= {};
    if (Lands.was !== W.local) { Lands.was = W.local; if (W.local === 'Blizzard' && G.mode === 'plane' && G.ship && !G.ship.onGround) UI.toast('Blizzard: you can hardly see the ground. Follow the pink needles', 'bad'); }
    Lands.air = lerp(Lands.air, 1 - .14 * Lands.heat(I), .02); if (I.desert && Lands.heat(I) > .6 && Lands.hotAt !== I && G.mode === 'plane' && G.ship?.onGround && !UI.scr) { Lands.hotAt = I; UI.toast(`${Lands.temp(I)}°C: hot air is thin. The takeoff run is longer, so use the whole runway`); }
    Lands.wet = clamp(Lands.wet + (I.jungle && wxNow.rain > .5 ? .0006 : -.00014), 0, 1); if (I.jungle && Lands.wet > .4 && !Lands.muddy && G.mode === 'plane' && G.ship?.onGround && Lands.mud(G.ship.gn?.a)) { Lands.muddy = 1; UI.toast('The rain has turned the strip to mud. It holds the wheels back, so the takeoff gets longer'); } if (Lands.wet < .1) Lands.muddy = 0;
    if (Lands.was2 !== W.local) { Lands.was2 = W.local; if (W.local === 'Sandstorm' && G.mode === 'plane' && G.ship && !G.ship.onGround) UI.toast('Sandstorm: fly above it, or follow the pink needles down', 'bad'); }
    if (I.arctic && !Lands.ice && G.mode === 'plane' && G.ship && !G.ship.onGround && G.ship.agl < 260) { Lands.ice = 1; UI.toast('Icy runway: land slowly and brake early. It takes twice as long to stop'); }
    if (skyU.aur.value > .45 && !Lands.lit) { Lands.lit = 1; UI.toast('Look up: the northern lights'); }
  }
};
/* the rainforest: clumps of treetops on a grid that travels with the camera. Only the cells that come into view are worked out again, a few each frame */
const Forest = {
  S: 46, m: null, N: 0, q: [], drop() { if (!Forest.m) return; scene.remove(Forest.m); Forest.m.geometry.dispose(); Forest.m.material.dispose(); Forest.m.dispose(); Forest.m = null; Forest.q = []; },
  /* is there room for trees here? */
  free(x, z, y, isl) {
    if (y < 3.5 || y > 430 || Roads.near(x, z, 24, isl)) return false; const l = Forest.l ||= V3();
    for (const a of AIRPORTS) if (a.isl === isl) { toLocal(a, x, z, l); const hl = a.len / 2, ex = Math.abs(l.z) - hl; if (Mark.near(a, l.x, l.z, 24)) return false; if (a.water ? l.x > -300 && l.x < 860 && ex < 140 : l.x > padX(a) - 40 && l.x < PAD.x1 + (a.strip ? 40 : 90) && ex < PAD.ze + 45 || Math.abs(l.x) < 65 && ex < 420 || !a.strip && l.x > -330 && l.x < 520 && l.z < 0 && ex < 800) return false; }
    return !Sights.of(isl).some(s => Math.hypot(s.x - x, s.z - z) < s.R + 26);
  },
  build() {
    const N = Forest.N = [40, 62, 80][SET.quality] || 62, g = new THREE.IcosahedronGeometry(1, 0), m = Forest.m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ flatShading: true }), N * N); m.frustumCulled = false; m.receiveShadow = false; Forest.at = new Int32Array(N * N * 2).fill(1e8); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * N * 3).fill(1), 3); m.instanceMatrix.array.fill(0); Forest.seen = null; scene.add(m);
  },
  put(i, j) {
    const F = Forest, N = F.N, k = ((i % N) + N) % N + ((j % N) + N) % N * N, M = F.m.instanceMatrix.array, C = F.m.instanceColor.array, o = k * 16; F.at[k * 2] = i; F.at[k * 2 + 1] = j; const r = hash2(i, j), t = hash2(j + 77, i - 31), x = (i + .5 + (r - .5) * .7) * F.S, z = (j + .5 + (t - .5) * .7) * F.S, y = terrainY(x, z), on = F.free(x, z, y, F.isl), w = on ? 17 + r * 12 : 0, h = on ? 8 + t * 7 : 0, c = Math.cos(r * 6.3), n = Math.sin(r * 6.3);
    M[o] = c * w; M[o + 2] = -n * w; M[o + 5] = h; M[o + 8] = n * w; M[o + 10] = c * w; M[o + 12] = x - F.ox; M[o + 13] = y + h * .62; M[o + 14] = z - F.oz; M[o + 15] = 1; const v = .6 + t * .5; C[k * 3] = (.045 + r * .06) * v; C[k * 3 + 1] = (.2 + r * .08) * v; C[k * 3 + 2] = .045 * v;
  },
  tick(I) {
    const F = Forest; if (!I.jungle || nearestAirport(camera.position.x, camera.position.z).d > 9000) return F.drop(); if (F.m && F.N !== ([40, 62, 80][SET.quality] || 62)) F.drop(); if (!F.m) F.build(); F.isl = ISLANDS.indexOf(I); F.ox = I.x; F.oz = I.z; F.m.position.set(I.x, 0, I.z); needIsland(F.isl); Roads.get(F.isl);
    const N = F.N, ci = Math.floor(camera.position.x / F.S), cj = Math.floor(camera.position.z / F.S), key = ci + '|' + cj; if (F.seen !== key) { F.seen = key; F.q.length = 0; const L = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = ci - (N >> 1) + i, b = cj - (N >> 1) + j, k = ((a % N) + N) % N + ((b % N) + N) % N * N; if (F.at[k * 2] !== a || F.at[k * 2 + 1] !== b) L.push([a, b]); } if (L.length > 600) L.sort((p, q) => Math.hypot(q[0] - ci, q[1] - cj) - Math.hypot(p[0] - ci, p[1] - cj)); F.q = L; }
    if (!F.q.length) return; for (let n = 0; n < 160 && F.q.length; n++) F.put(...F.q.pop()); F.m.instanceMatrix.needsUpdate = F.m.instanceColor.needsUpdate = true;
  }
};
