'use strict';
/* Game data: planes, islands, airports, missions, economy numbers. Everything tunable lives here. */
const VERSION = 'Version 5.25.00';
/* Plane types. A contract asks for one of these, or for one exact plane. */
const TYPES = { prop: ['Light props', 'light prop'], bush: ['Bush and utility', 'bush or utility plane'], sea: ['Seaplanes', 'seaplane'], reg: ['Regional airliners', 'regional airliner'], biz: ['Private jets', 'private jet'], big: ['Large passenger', 'large passenger plane'], cargo: ['Cargo haulers', 'cargo hauler'], mil: ['Military', 'military plane'], heli: ['Helicopters', 'helicopter'] };

/* Plane fields: len = length in the game in metres (the real shape is in planes.js), vs = stall speed, vmax = top speed (m/s), acc = full-throttle
   fixed = wheels that never fold, noflap = no wing flaps (both as on the real plane),
   acceleration, roll = roll rate (rad/s), fuel = seconds at full throttle. */
const PLANES = [
  { n: 'Cessna 172 Skyhawk', fixed: 1, role: 'The world\'s favourite starter plane', type: 'prop', price: 0, vs: 16, vmax: 62, acc: 4.4, roll: 1.5, fuel: 260, snd: 0, len: 8.3, seats: 3, crates: 3, real: '4 seats, over 44,000 built' },
  { n: 'Piper PA-18 Super Cub', fixed: 1, role: 'Bush plane on fat tyres', type: 'bush', price: 1200, vs: 16, vmax: 58, acc: 4.6, roll: 1.6, fuel: 270, snd: 0, len: 7.2, seats: 1, crates: 3, real: '2 seats, one behind the other' },
  { n: 'Boeing-Stearman Model 75', noflap: 1, fixed: 1, role: 'Aerobatic open-cockpit biplane', type: 'prop', price: 2400, vs: 14.5, vmax: 60, acc: 4.8, roll: 2.4, fuel: 260, snd: 0, len: 7.7, seats: 1, crates: 2, real: '2 seats, trained pilots in the 1940s' },
  { n: 'Cessna 206 Stationair', fixed: 1, role: 'Mail and cargo runner', type: 'bush', price: 3800, vs: 17, vmax: 76, acc: 4.6, roll: 1.5, fuel: 300, snd: 0, len: 8.7, seats: 5, crates: 5, real: '6 seats' },
  { n: 'DHC-2 Beaver', fixed: 1, role: 'Short-field bush legend', type: 'bush', price: 5500, vs: 14, vmax: 67, acc: 4.9, roll: 1.4, fuel: 320, snd: 0, len: 9.2, seats: 6, crates: 5, real: 'up to 7 seats' },
  { n: 'Piper PA-28 Cherokee', fixed: 1, role: 'Low-wing trainer', type: 'prop', price: 7500, vs: 18, vmax: 73, acc: 4.6, roll: 1.8, fuel: 330, snd: 0, len: 7.6, seats: 3, crates: 4, real: '4 seats' },
  { n: 'Cessna 208 Caravan Amphibian', role: 'Float plane', type: 'sea', price: 11000, vs: 18, vmax: 80, acc: 4.7, roll: 1.3, fuel: 330, snd: 1, len: 11, seats: 8, crates: 6, sea: 'float', real: 'up to 9 passengers' },
  { n: 'Beechcraft King Air 350', role: 'Fast twin turboprop', type: 'reg', price: 17000, vs: 20, vmax: 132, acc: 6, roll: 1.5, fuel: 340, snd: 1, len: 13, seats: 9, crates: 6, real: 'up to 11 passengers' },
  { n: 'DHC-6 Twin Otter', fixed: 1, role: 'Go-anywhere commuter', type: 'reg', price: 24000, vs: 20, vmax: 84, acc: 5.2, roll: 1.25, fuel: 360, snd: 1, len: 14.6, seats: 9, crates: 6, real: '19 passengers' },
  { n: 'Grumman G-21 Goose', role: 'Classic flying boat', type: 'sea', price: 32000, vs: 19, vmax: 88, acc: 4.8, roll: 1.2, fuel: 380, snd: 1, len: 11.7, seats: 8, crates: 6, sea: 'hull', real: '8 passengers, first flown in 1937' },
  { n: 'Canadair CL-415', role: 'Water bomber', type: 'sea', price: 41000, vs: 21, vmax: 96, acc: 4.6, roll: 0.85, fuel: 400, snd: 1, len: 16.5, seats: 6, crates: 8, sea: 'hull', real: 'scoops 6,100 litres of water in 12 seconds' },
  { n: 'ShinMaywa US-2', role: 'Four-engine rescue flying boat', type: 'sea', price: 52000, vs: 23, vmax: 120, acc: 4.6, roll: 0.7, fuel: 440, snd: 1, len: 23, seats: 9, crates: 8, sea: 'hull', real: 'lands in waves 3 metres high' },
  { n: 'Cirrus Vision SF50', role: 'Tiny single-engine jet', type: 'biz', price: 70000, vs: 26, vmax: 150, acc: 6.2, roll: 2.2, fuel: 330, snd: 2, len: 9.4, seats: 5, crates: 4, real: 'up to 6 passengers' },
  { n: 'Learjet 75', role: 'Hot-rod light jet', type: 'biz', price: 105000, vs: 28, vmax: 176, acc: 7.8, roll: 2, fuel: 330, snd: 2, len: 14.5, seats: 7, crates: 4, real: '8 passengers' },
  { n: 'Embraer ERJ-145', role: 'Slim commuter jet', type: 'reg', price: 145000, vs: 28, vmax: 165, acc: 5.4, roll: 1.15, fuel: 390, snd: 2, len: 22.5, seats: 9, crates: 6, real: '50 passengers' },
  { n: 'Gulfstream G650', role: 'Long-range executive jet', type: 'biz', price: 190000, vs: 27, vmax: 186, acc: 5.8, roll: 1.1, fuel: 430, snd: 2, len: 22, seats: 8, crates: 5, real: 'up to 19 passengers' },
  { n: 'ATR 72-600', role: 'All-weather turboprop', type: 'reg', price: 240000, vs: 26, vmax: 132, acc: 5, roll: 0.9, fuel: 460, snd: 1, calm: .6, len: 22.5, seats: 10, crates: 7, real: 'up to 78 passengers' },
  { n: 'Airbus A220-100', role: 'City-hopper airliner', type: 'reg', price: 300000, vs: 30, vmax: 164, acc: 4.9, roll: 0.9, fuel: 460, snd: 2, len: 26, seats: 10, crates: 7, real: 'up to 135 passengers' },
  { n: 'Antonov An-12', role: 'Tail-ramp freighter', type: 'cargo', price: 400000, vs: 28, vmax: 135, acc: 4, roll: 0.62, fuel: 500, snd: 1, len: 26.5, seats: 8, crates: 9, real: '20 tonnes of cargo' },
  { n: 'Boeing 787-9 Dreamliner', role: 'Long-range twin', type: 'big', price: 650000, vs: 33, vmax: 172, acc: 4.2, roll: 0.62, fuel: 540, snd: 3, len: 38, seats: 11, crates: 7, real: 'about 290 passengers' },
  { n: 'Lockheed C-130J Super Hercules', role: 'Rough-strip heavy lifter', type: 'cargo', price: 950000, vs: 28, vmax: 142, acc: 4.4, roll: 0.65, fuel: 560, snd: 1, len: 28, seats: 9, crates: 9, real: '19 tonnes, lands on dirt' },
  { n: 'Boeing 747-400', role: 'Queen of the skies', type: 'big', price: 1350000, vs: 36, vmax: 182, acc: 3.9, roll: 0.46, fuel: 600, snd: 3, len: 45, seats: 12, crates: 9, real: 'about 416 passengers' },
  { n: 'Boeing C-17 Globemaster III', role: 'Strategic airlifter', type: 'cargo', price: 1800000, vs: 34, vmax: 168, acc: 4.2, roll: 0.55, fuel: 620, snd: 3, len: 42, seats: 10, crates: 10, real: '77 tonnes of cargo' },
  { n: 'Antonov An-225 Mriya', role: 'Six engines, the heaviest plane ever built', type: 'cargo', price: 2400000, vs: 37, vmax: 168, acc: 3.4, roll: 0.36, fuel: 680, snd: 3, len: 50, seats: 10, crates: 10, real: '250 tonnes, only one ever flew' },
  { n: 'F-16 Fighting Falcon', role: 'Supersonic fighter', type: 'mil', price: 3800000, vs: 34, vmax: 320, acc: 12.5, roll: 3, fuel: 330, snd: 4, len: 15, seats: 1, crates: 4, real: 'faster than Mach 2' },
  { n: 'Concorde', noflap: 1, role: 'Supersonic airliner', type: 'big', price: 6500000, vs: 42, vmax: 330, acc: 7.4, roll: 0.95, fuel: 460, snd: 4, len: 44, seats: 11, crates: 6, real: '100 passengers at Mach 2' },
  { n: 'AV-8B Harrier II', role: 'Jump jet: flaps down to hover', type: 'mil', price: 10000000, vs: 32, vmax: 215, acc: 12.5, roll: 2.4, fuel: 380, snd: 4, vtol: 1, len: 14.1, seats: 1, crates: 4, real: 'takes off straight up' },
  { n: 'F-22 Raptor', role: 'Stealth fighter', type: 'mil', price: 16000000, vs: 27, vmax: 345, acc: 12, roll: 2.4, fuel: 430, snd: 4, len: 18, seats: 1, crates: 4, real: 'cruises above the speed of sound' },
  { n: 'Airbus BelugaXL', role: 'Oversize cargo, with a whale\'s smile', type: 'cargo', price: 24000000, vs: 33, vmax: 168, acc: 3.9, roll: 0.5, fuel: 720, snd: 3, len: 45, seats: 8, crates: 10, real: 'carries both wings of an A350' },
  { n: 'SR-71 Blackbird', noflap: 1, role: 'The fastest jet ever flown', type: 'mil', price: 35000000, vs: 34, vmax: 380, acc: 9, roll: 1.2, fuel: 760, snd: 4, len: 30, seats: 1, crates: 4, real: 'Mach 3.3 at 85,000 ft' },
  // extra airliners, open once you own the plane in `after`. Not needed for Sandbox mode
  { n: 'Airbus A320', role: 'The everyday airliner', type: 'big', price: 420000, vs: 31, vmax: 164, acc: 4.7, roll: 0.85, fuel: 470, snd: 3, len: 28, seats: 11, crates: 7, after: 17, real: 'up to 180 passengers' },
  { n: 'Boeing 737-800', role: 'The other everyday airliner', type: 'big', price: 460000, vs: 31, vmax: 166, acc: 4.8, roll: 0.85, fuel: 470, snd: 3, len: 29, seats: 11, crates: 7, after: 17, real: 'up to 189 passengers' },
  { n: 'Boeing 777-300ER', role: 'The giant twin', type: 'big', price: 1100000, vs: 35, vmax: 178, acc: 4, roll: 0.5, fuel: 580, snd: 3, len: 46, seats: 12, crates: 9, after: 19, real: 'about 365 passengers' },
  { n: 'Airbus A380', role: 'Two full decks, the biggest airliner', type: 'big', price: 2100000, vs: 37, vmax: 176, acc: 3.6, roll: 0.4, fuel: 640, snd: 3, len: 48, seats: 14, crates: 9, after: 21, real: 'about 525 passengers' },
  // helicopters, flown by js/heli.js. vs is only a reference speed, open = for sale as soon as you have the licence. Not needed for Sandbox mode
  { n: 'Robinson R44 Raven II', fixed: 1, noflap: 1, heli: 1, open: 1, extra: 1, tier: 1, role: 'Light piston helicopter', type: 'heli', price: 9000, vs: 14, vmax: 62, acc: 5, roll: 1.6, fuel: 420, snd: 5, len: 9.07, seats: 3, crates: 2, real: '4 seats, one of the most common helicopters' },
  { n: 'Airbus H125', fixed: 1, noflap: 1, heli: 1, hoist: 1, after: 34, extra: 1, tier: 1, role: 'Mountain and utility helicopter', type: 'heli', price: 35000, vs: 14, vmax: 74, acc: 5, roll: 1.8, fuel: 460, snd: 6, len: 10.93, seats: 5, crates: 5, real: 'the type that landed on top of Everest in 2005' },
  { n: 'Airbus H145', fixed: 1, noflap: 1, heli: 1, hoist: 1, after: 35, extra: 1, tier: 2, role: 'Air ambulance with a shrouded tail rotor', type: 'heli', price: 120000, vs: 15, vmax: 76, acc: 5, roll: 1.7, fuel: 500, snd: 6, len: 11.69, seats: 8, crates: 5, real: 'flown by air ambulances all over the world' },
  { n: 'Leonardo AW139', noflap: 1, heli: 1, hoist: 1, after: 36, extra: 1, tier: 3, role: 'Coast guard and offshore helicopter', type: 'heli', price: 380000, vs: 16, vmax: 86, acc: 5, roll: 1.3, fuel: 560, snd: 6, len: 13.77, seats: 12, crates: 7, real: 'up to 15 passengers, wheels that fold' },
  { n: 'Boeing CH-47F Chinook', fixed: 1, noflap: 1, heli: 1, hoist: 1, after: 37, extra: 1, tier: 3, role: 'Heavy lifter with two main rotors', type: 'heli', price: 1400000, vs: 16, vmax: 87, acc: 5, roll: .95, fuel: 640, snd: 7, len: 15.9, seats: 14, crates: 10, real: 'lifts about 10 tonnes and needs no tail rotor' },
  // the newest airliners
  { n: 'Airbus A321neo', role: 'The long one with whisper-quiet engines', type: 'big', price: 560000, vs: 32, vmax: 166, acc: 4.6, roll: 0.8, fuel: 560, snd: 3, len: 44.5, seats: 12, crates: 8, after: 30, real: 'up to 244 passengers, on routes that once needed a bigger plane' },
  { n: 'Airbus A330-900neo', role: 'Modern twin for long routes', type: 'big', price: 820000, vs: 34, vmax: 172, acc: 4.1, roll: 0.56, fuel: 600, snd: 3, len: 63.7, seats: 12, crates: 8, after: 19, real: 'about 290 passengers, with wings that curve up at the tips' },
  { n: 'Airbus A350-900', role: 'Carbon-fibre long-hauler', type: 'big', price: 1250000, vs: 34, vmax: 178, acc: 4.2, roll: 0.58, fuel: 660, snd: 3, len: 66.8, seats: 12, crates: 9, after: 40, real: 'about 315 passengers, more than half of it made of carbon fibre' }
];
/* the real aircraft's highest takeoff weight in tonnes, in the order above. It sets how heavy a plane feels (js/flight.js) */
const TONNES = [1.16, .79, 1.23, 1.63, 2.31, 1.06, 3.63, 6.8, 5.67, 3.63, 19.9, 47.7, 2.72, 9.75, 22, 45.2, 23, 63.7, 61, 254, 70.3, 396.9, 265, 640, 19.2, 185, 14.1, 38, 227, 78, 78, 79, 351.5, 575, 1.13, 2.25, 3.8, 6.4, 22.7, 97, 251, 283];
/* speedbrakes, only where the real aircraft has them. wing: panels on top of the wing, tail: split panels beside the engine, belly: one panel underneath, mix: no panel of its own, the wing flaps and ailerons move against each other */
const BRAKES = { 13: 'wing', 14: 'wing', 15: 'wing', 17: 'wing', 19: 'wing', 21: 'wing', 22: 'wing', 23: 'wing', 24: 'tail', 26: 'belly', 27: 'mix', 28: 'wing', 30: 'wing', 31: 'wing', 32: 'wing', 33: 'wing', 39: 'wing', 40: 'wing', 41: 'wing' };
/* reverse thrust, only where the real aircraft has it. prop: the blades turn to a negative angle, jet: doors or sleeves on the engines, noz: the Harrier swings its nozzles forwards. back = strong enough to roll backwards */
const REV = { 6: 'prop', 7: 'prop', 8: 'prop', 10: 'prop', 11: 'prop', 13: 'jet', 14: 'jet', 15: 'jet', 16: 'prop', 17: 'jet', 19: 'jet', 20: 'prop', 21: 'jet', 22: 'jet', 23: 'jet', 25: 'jet', 26: 'noz', 28: 'jet', 30: 'jet', 31: 'jet', 32: 'jet', 33: 'jet', 39: 'jet', 40: 'jet', 41: 'jet' }, BACK = new Set([6, 8, 16, 20, 22]);
/* how far the real aircraft flies on a full tank, in km, in the order above (freighters with a normal load, fighters without tankers) */
const REACH = [1185, 740, 810, 1300, 730, 860, 1500, 3300, 1480, 1290, 2440, 4700, 2200, 3770, 3700, 13000, 1400, 6300, 3600, 14010, 3300, 13450, 4480, 4000, 4200, 7220, 3300, 2960, 4300, 5400, 6200, 5430, 13650, 14800, 560, 630, 650, 1060, 740, 7400, 13330, 15370];
const MAIN = 30;                                             // the planes that count for Sandbox mode
/* prices, in the order above. Every step on a path (js/paths.js) costs a bit more flying than the one before: about 5 good jobs at the start, 12 for an airliner, 20 for the last ones */
const PRICE = [0, 1200, 1500, 2600, 4800, 4000, 9000, 10000, 17000, 17000, 32000, 60000, 22000, 42000, 65000, 80000, 35000, 115000, 45000, 500000, 90000, 1550000, 190000, 1000000, 160000, 3800000, 350000, 900000, 420000, 2500000, 200000, 210000, 950000, 2200000, 5000, 14000, 35000, 90000, 220000, 320000, 700000, 1250000];
const CRUISE = .8, BURN = .72;                              // on autopilot: share of top speed, and of full fuel flow
PLANES.forEach((p, i) => {
  p.price = PRICE[i];
  p.i = i; p.t = TONNES[i]; p.hv = clamp(Math.log10(p.t) / 2.8, 0, 1); p.sb = BRAKES[i] || ''; p.rev = REV[i] || ''; p.back = BACK.has(i); p.extra = p.extra || !!p.after; p.tier ??= p.after ? 3 : Math.floor(i / 6); p.km = REACH[i];
  /* seconds of full power in a full tank. The world is small, so ranges are squeezed together, but they keep the real order. Helicopters keep the hand-set numbers */
  const was = p.was = Math.round(p.fuel * 1.7); p.fuel = Math.round(p.heli ? p.fuel * 1.7 : 1.15 * (75000 * (p.km / 3200) ** .55 / (p.vmax * CRUISE) * BURN * 1.05 + 45));
  p.upTotal = i ? Math.round(p.price * .35 / 100) * 100 : 720;
  p.fare = i ? 1.73 * p.price ** .79 : 340;                 // average mission fare, before multipliers
  p.repair = Math.max(180, i ? p.price * .09 : 180);          // cost of 100% damage
  p.tank = p.fare * .5 * (i < 6 ? p.fuel / was : 1);         // price of a full tank. Light planes got bigger tanks in 5.06, at the same price for each minute of flying
});
const STAT_NAMES = ['Engine speed', 'Lift and handling', 'Fuel tank', 'Brakes'];
const MAX_STAR = 3;
/* cost of going from star s to s+1 on one stat */
const upCost = (p, s) => Math.round(p.upTotal / 4 * [.2, .32, .48][s] / 5) * 5;

const LIVERIES = [
  { n: 'Classic stripe', body: 0, belly: 2, wing: 2, tail: 1, stripe: 1 },
  { n: 'White lady', body: 2, belly: 2, wing: 2, tail: 0, stripe: 1 },
  { n: 'Two-tone', body: 0, belly: 1, wing: 0, tail: 1, stripe: 2 },
  { n: 'Accent wings', body: 2, belly: 0, wing: 1, tail: 0, stripe: 0 },
  { n: 'Solid primary', body: 0, belly: 0, wing: 0, tail: 0, stripe: 2 },
  { n: 'Solid accent', body: 1, belly: 1, wing: 1, tail: 0, stripe: 0 },
  { n: 'Night freight', body: 3, belly: 3, wing: 3, tail: 1, stripe: 0 },
  { n: 'Tuxedo', body: 3, belly: 2, wing: 2, tail: 0, stripe: 1 },
  // special paint jobs, always available
  { n: 'Real-life colours', body: 0, belly: 2, wing: 2, tail: 1, stripe: 1, real: 1 },
  { n: 'The Lemon', body: 0, belly: 2, wing: 2, tail: 1, stripe: 1, sp: 'lemon' },
  { n: 'The Whale', body: 0, belly: 2, wing: 2, tail: 1, stripe: 1, sp: 'whale' }
];
const PAINT = LIVERIES.length - 3;                          // the ones before this are earned
const DECALS = ['None', 'Star', 'Lemon', 'Whale', 'Bolt', 'Heart', 'Wave', 'Crown'];

/* Islands sit in one continuous world. x = east, z = south, metres. */
const ISLANDS = [
  { n: 'Starter Strait', x: 0, z: 0, theme: 'harbor', haz: 'Ocean crosswinds at Whale, a short sloped strip at Lemon', fee: 0, need: 0, sand: 0xe9d8a6, grass: 0x6b9d4e, rock: 0x8d8a7c, tree: 'round' },
  { n: 'Coral Atoll', x: 8200, z: 3600, theme: 'coral', haz: 'Water landings and tight sandy strips', fee: 800, need: 12, sand: 0xf7e7bd, grass: 0x86b15f, rock: 0xd9c08c, tree: 'palm' },
  { n: 'Pine Ridge', x: -7600, z: -5200, theme: 'pine', haz: 'Thin mountain air and steep descents', fee: 5000, need: 36, sand: 0xa89a7c, grass: 0x43783f, rock: 0x7b7f82, snow: 420, tree: 'pine' },
  { n: 'Sunburn Dune', x: 2600, z: -9400, theme: 'dune', haz: 'Heat thermals and dust storms', fee: 15000, need: 66, sand: 0xe8c07a, grass: 0xdca95f, rock: 0xb87443, tree: 'cactus' },
  { n: 'Frostbite Isle', x: -5800, z: -14600, theme: 'frost', haz: 'Icy runways and heavy crosswinds', fee: 30000, need: 96, sand: 0xcfdde6, grass: 0xccd8e1, rock: 0x8fa3b3, snow: 60, tree: 'snowpine' },
  { n: 'Neon Archipelago', x: 12600, z: -4600, theme: 'neon', haz: 'Skyscrapers on approach and night glare', fee: 90000, need: 130, sand: 0xb9bcc6, grass: 0x4f8f6a, rock: 0x6e7280, tree: 'round' },
  { n: 'Volcano Ring', x: 12800, z: -13800, theme: 'volcano', haz: 'Sudden downdrafts and diversions', fee: 200000, need: 165, sand: 0x4a4446, grass: 0x5f5a50, rock: 0x3b3336, tree: 'dead' },
  { n: 'Emerald Mesa', x: -14200, z: 2600, theme: 'mesa', haz: 'Narrow plateau strips with a drop at the end', fee: 450000, need: 200, sand: 0xd9a066, grass: 0x529d68, rock: 0xb5603c, tree: 'round' },
  { n: 'Aether Sanctuary', x: 3200, z: -20200, theme: 'aether', haz: 'Extreme gusts and final-exam precision', fee: 1500000, need: 232, sand: 0xdfe6ea, grass: 0x79c7a4, rock: 0xa9b4c4, snow: 620, tree: 'round' },
  // far across the ocean (reg 1 and 2), opened by the ocean rating; not part of the 300 missions or the Sandbox goal
  { n: 'Halfway Isles', reg: 1, x: 50000, z: -4000, theme: 'coral', haz: 'The only fuel stop on the ocean crossing', fee: 0, need: -1, sand: 0xf7e7bd, grass: 0x77a95a, rock: 0xcbb68a, tree: 'palm' },
  { n: 'Meridia', reg: 2, x: 104000, z: -9000, theme: 'plains', haz: 'A whole mainland: long runways, wide plains and high mountains', fee: 0, need: -1, sand: 0xe4d3a0, grass: 0x86ab4c, rock: 0x8a8378, snow: 560, tree: 'round', cell: 90 },
  // added in 4.2 and later: always at the end
  { n: 'Albany Coast', reg: 3, x: -97000, z: 12000, theme: 'plains', haz: 'A second mainland: one giant city and the biggest airport in the world', fee: 0, need: -1, sand: 0xe6dcc0, grass: 0x6fa552, rock: 0x8f8f88, snow: 600, tree: 'round', cell: 90 },
  { n: 'Boreal Reach', reg: 4, arctic: 1, x: 20000, z: -82000, theme: 'frost', haz: 'The snowy Arctic: ice on every runway, blizzards and northern lights', fee: 0, need: -1, sand: 0xc4dbe8, grass: 0xe2ebf1, rock: 0x8796a6, snow: 90, tree: 'snowpine', cell: 90 },
  { n: 'Amber Desert', reg: 5, desert: 1, x: 62000, z: 72000, theme: 'dune', haz: 'A deep canyon, sandstorms, and air so hot that takeoffs get longer', fee: 0, need: -1, sand: 0xe9c98c, grass: 0xd9a566, rock: 0xa85f3a, tree: 'cactus', cell: 90 },
  { n: 'Emerald River', reg: 6, jungle: 1, x: -52000, z: 70000, theme: 'jungle', haz: 'Rainforest: short dirt strips, a wide river, and a heavy shower every afternoon', fee: 0, need: -1, sand: 0xd9c793, grass: 0x4a8a3c, rock: 0x6f6e55, tree: 'jungle', cell: 90 }
];
const HOME = 9;                                              // islands before this one are the home islands
const REGIONS = [ // map and shoreline squares: west edge, north edge, size
  { n: 'Home islands', map: [-17500, -24500, 34000], shore: [-20500, -28000, 40000, 512] },
  { n: 'Halfway Isles', map: [45500, -9500, 10000], shore: [43000, -12000, 15000, 256] },
  { n: 'Meridia', map: [92500, -20500, 23000], shore: [89000, -24000, 30000, 256] },
  { n: 'Albany Coast', map: [-109000, 0, 24000], shore: [-113000, -4000, 32000, 256] },
  { n: 'Boreal Reach', map: [9000, -93000, 22000], shore: [5000, -97000, 30000, 256] },
  { n: 'Amber Desert', map: [51000, 61000, 22000], shore: [47000, 57000, 30000, 256] },
  { n: 'Emerald River', map: [-63000, 60000, 21000], shore: [-67000, 55000, 30000, 256] }
];
/* dx/dz from the island centre, rot = runway heading in radians, len = runway length, el = elevation */
const AIRPORTS = [
  { c: 'WHL', n: 'Whale International', isl: 0, dx: -1750, dz: 500, rot: .35, len: 1050, el: 6, r: 1350, city: 'harbor' },
  { c: 'LMN', n: 'Lemon International', isl: 0, dx: 1850, dz: -700, rot: -.5, len: 560, el: 22, r: 1250, slope: .018, city: 'citrus' },
  { c: 'REF', n: 'Reef Strip', isl: 1, dx: -1350, dz: -500, rot: 1.1, len: 520, el: 4, r: 1000, city: 'beach' },
  { c: 'LAG', n: 'Lagoon Seabase', isl: 1, dx: 1500, dz: 700, rot: -.2, len: 900, el: 2.2, r: 760, water: 1, city: 'beach' },
  { c: 'TMB', n: 'Timber Peak', isl: 2, dx: -1500, dz: -900, rot: .2, len: 700, el: 270, r: 1500, city: 'lodge' },
  { c: 'VAL', n: 'Valley Field', isl: 2, dx: 1500, dz: 1000, rot: -.9, len: 780, el: 24, r: 1350, city: 'lodge' },
  { c: 'OAS', n: 'Oasis Regional', isl: 3, dx: -1500, dz: 600, rot: 1.4, len: 900, el: 10, r: 1500, city: 'sand' },
  { c: 'MIR', n: 'Mirage Cargo', isl: 3, dx: 1800, dz: -500, rot: .6, len: 1150, el: 14, r: 1500, city: 'silo' },
  { c: 'GLA', n: 'Glacier Port', isl: 4, dx: -1500, dz: -500, rot: -.3, len: 1100, el: 8, r: 1450, city: 'ice' },
  { c: 'TUN', n: 'Tundra Outpost', isl: 4, dx: 1700, dz: 700, rot: 1, len: 720, el: 26, r: 1250, city: 'ice' },
  { c: 'HBR', n: 'Harbor Hub', isl: 5, dx: -1900, dz: 900, rot: .15, len: 1200, el: 6, r: 1350, city: 'neon' },
  { c: 'SKB', n: 'Skybridge Strip', isl: 5, dx: 1500, dz: 1500, rot: -1.1, len: 680, el: 30, r: 1100, city: 'neon' },
  { c: 'CEN', n: 'Central City', isl: 5, dx: 500, dz: -1900, rot: 1.5, len: 1000, el: 8, r: 1400, city: 'neon' },
  { c: 'CAL', n: 'Caldera Edge', isl: 6, dx: -1700, dz: 700, rot: .5, len: 760, el: 150, r: 1300, city: 'bunker' },
  { c: 'ASH', n: 'Ashfield', isl: 6, dx: 1800, dz: 500, rot: -.4, len: 940, el: 12, r: 1300, city: 'bunker' },
  { c: 'CYN', n: 'Canyon Top', isl: 7, dx: -1700, dz: -1100, rot: .9, len: 640, el: 170, r: 900, cliff: 1, city: 'mesa' },
  { c: 'RIV', n: 'Riverbend', isl: 7, dx: 1500, dz: -500, rot: -.2, len: 860, el: 14, r: 1300, city: 'mesa' },
  { c: 'CLF', n: 'Cliffside', isl: 7, dx: -200, dz: 1800, rot: -1.3, len: 600, el: 130, r: 850, cliff: 1, city: 'mesa' },
  { c: 'APX', n: 'Apex Skyport', isl: 8, dx: 0, dz: 0, rot: .25, len: 720, el: 380, r: 1500, cliff: 1, city: 'aether' },
  { c: 'HWF', n: 'Halfway Field', isl: 9, dx: -900, dz: 300, rot: .3, len: 1150, el: 5, r: 1500, city: 'beach' },
  { c: 'CRL', n: 'Coral Key', isl: 9, dx: 2000, dz: -700, rot: -.8, len: 640, el: 6, r: 1000, city: 'beach' },
  { c: 'MRD', n: 'Meridia International', isl: 10, dx: -4200, dz: 2600, rot: .1, len: 1700, el: 10, r: 2600, city: 'neon' },
  { c: 'SOL', n: 'Port Solace', isl: 10, dx: 1500, dz: 5200, rot: 1.3, len: 1150, el: 7, r: 2000, city: 'harbor' },
  { c: 'GPL', n: 'Goldplain', isl: 10, dx: 4200, dz: -400, rot: -.5, len: 1300, el: 40, r: 2400, city: 'silo' },
  { c: 'HMR', n: 'Highmoor', isl: 10, dx: -1500, dz: -4600, rot: .6, len: 900, el: 190, r: 2000, city: 'lodge' },
  // small airfields, added in 4.1. strip 1: private, for sale; strip 2: small public field. Always add new airports at the end
  { c: 'FRM', n: "Miller's Farm", isl: 0, dx: -400, dz: -1200, rot: 0.52, len: 460, el: 12, r: 640, strip: 1, rw: 12, surf: 'grass', cost: 6000, city: 'lodge' },
  { c: 'PLK', n: 'Palm Key Strip', isl: 1, dx: 200, dz: -1600, rot: -1.57, len: 430, el: 9, r: 640, strip: 1, rw: 12, surf: 'sand', cost: 9000, city: 'lodge' },
  { c: 'BRC', n: 'Bear Creek', isl: 2, dx: 2400, dz: -1200, rot: -0.78, len: 450, el: 14, r: 640, strip: 1, rw: 12, surf: 'dirt', cost: 16000, city: 'lodge' },
  { c: 'CML', n: 'Camel Flats', isl: 3, dx: 600, dz: 2000, rot: -1.05, len: 480, el: 12, r: 640, strip: 1, rw: 12, surf: 'dirt', cost: 26000, city: 'lodge' },
  { c: 'HSK', n: 'Husky Camp', isl: 4, dx: -600, dz: 1600, rot: -1.57, len: 440, el: 8, r: 640, strip: 1, rw: 12, surf: 'snow', cost: 45000, city: 'lodge' },
  { c: 'LVR', n: 'Lava Ranch', isl: 6, dx: 1800, dz: -1600, rot: 0, len: 460, el: 22, r: 640, strip: 1, rw: 12, surf: 'gravel', cost: 90000, city: 'lodge' },
  { c: 'CLM', n: 'Cloud Meadow', isl: 8, dx: 400, dz: -1800, rot: 1.05, len: 440, el: 30, r: 640, strip: 1, rw: 12, surf: 'grass', cost: 200000, city: 'lodge' },
  { c: 'SHW', n: 'Shipwreck Cay', isl: 9, dx: 1200, dz: 1000, rot: 0, len: 430, el: 5, r: 640, strip: 1, rw: 12, surf: 'sand', cost: 30000, city: 'lodge' },
  { c: 'WML', n: 'Windmill Farm', isl: 10, dx: 800, dz: 1800, rot: -0.26, len: 500, el: 24, r: 640, strip: 1, rw: 12, surf: 'grass', cost: 80000, city: 'lodge' },
  { c: 'BAY', n: 'Bayside Airfield', isl: 5, dx: 0, dz: 3000, rot: 1.05, len: 640, el: 8, r: 700, strip: 2, rw: 17, surf: 'paved', city: 'lodge' },
  { c: 'RRK', n: 'Red Rock Airfield', isl: 7, dx: 0, dz: -1800, rot: 1.31, len: 620, el: 16, r: 700, strip: 2, rw: 17, surf: 'paved', city: 'lodge' },
  { c: 'APW', n: 'Applewood Airfield', isl: 10, dx: -1200, dz: 800, rot: 1.05, len: 660, el: 22, r: 700, strip: 2, rw: 17, surf: 'paved', city: 'lodge' },
  // the second mainland, added in 4.2
  { c: 'QGT', n: 'Queensgate International', isl: 11, dx: 0, dz: 400, rot: 1.42, len: 3000, el: 9, r: 3500, mega: 1, city: 'neon' },
  { c: 'MWL', n: 'Marlow City Airport', isl: 11, dx: 5300, dz: -3300, rot: .8, len: 1050, el: 12, r: 2000, city: 'harbor' },
  { c: 'THS', n: 'Thistledown Regional', isl: 11, dx: -5000, dz: 4700, rot: -.4, len: 760, el: 60, r: 1900, city: 'lodge' },
  { c: 'FXG', n: 'Foxglove Airfield', isl: 11, dx: 4300, dz: 4300, rot: .5, len: 650, el: 18, r: 900, strip: 2, rw: 17, surf: 'paved', city: 'lodge' },
  { c: 'RSW', n: 'Rosewood Manor', isl: 11, dx: -5200, dz: -2600, rot: 1.2, len: 480, el: 26, r: 800, strip: 1, rw: 12, surf: 'grass', cost: 120000, city: 'lodge' },
  // the Arctic, added in 4.3
  { c: 'NPT', n: 'Northpoint International', isl: 12, dx: -1500, dz: 1000, rot: .4, len: 1700, el: 12, r: 2500, city: 'ice' },
  { c: 'FJD', n: 'Fjordhaven Regional', isl: 12, dx: 4400, dz: -1800, rot: -.7, len: 760, el: 18, r: 1700, city: 'ice' },
  { c: 'ICP', n: 'Icecap Station', isl: 12, dx: 3300, dz: 4300, rot: 1, len: 640, el: 34, r: 900, strip: 2, rw: 17, surf: 'paved', city: 'lodge' },
  { c: 'PLR', n: 'Polar Bear Camp', isl: 12, dx: -5400, dz: -2600, rot: -.3, len: 460, el: 14, r: 800, strip: 1, rw: 12, surf: 'snow', cost: 140000, city: 'lodge' },
  // the desert, added in 4.4
  { c: 'SDH', n: 'Sandhaven International', isl: 13, dx: 600, dz: 2300, rot: 1.35, len: 1700, el: 14, r: 2500, city: 'sand' },
  { c: 'KSR', n: 'Kasbah Regional', isl: 13, dx: -5300, dz: 500, rot: .3, len: 760, el: 24, r: 1700, city: 'mesa' },
  { c: 'CNR', n: 'Canyon Rim Airfield', isl: 13, dx: 3300, dz: -6300, rot: 1.25, len: 660, el: 186, r: 900, strip: 2, rw: 17, surf: 'paved', city: 'lodge' },
  { c: 'CVN', n: 'Caravan Strip', isl: 13, dx: 5600, dz: 4100, rot: -.6, len: 480, el: 16, r: 800, strip: 1, rw: 12, surf: 'sand', cost: 160000, city: 'lodge' },
  // the jungle, added in 4.5
  { c: 'MCW', n: 'Macaw International', isl: 14, dx: -3900, dz: 1500, rot: .15, len: 1300, el: 12, r: 2300, city: 'beach' },
  { c: 'TUC', n: 'Toucan Regional', isl: 14, dx: 4400, dz: -700, rot: -.3, len: 740, el: 22, r: 1700, city: 'lodge' },
  { c: 'ANA', n: 'Anaconda Lagoon', isl: 14, dx: 100, dz: 7000, rot: .1, len: 900, el: 2.2, r: 760, water: 1, city: 'beach' },
  { c: 'HWL', n: 'Howler Airfield', isl: 14, dx: 4000, dz: 3900, rot: .9, len: 620, el: 18, r: 900, strip: 2, rw: 17, surf: 'paved', city: 'lodge' },
  { c: 'RVB', n: 'River Camp', isl: 14, dx: 2000, dz: 1700, rot: -.15, len: 440, el: 9, r: 700, strip: 1, rw: 12, surf: 'dirt', cost: 130000, city: 'lodge' },
  { c: 'TPL', n: 'Temple Hill Strip', isl: 14, dx: -3000, dz: -3900, rot: .7, len: 420, el: 98, r: 750, strip: 1, rw: 12, surf: 'dirt', cost: 170000, city: 'lodge' }
];
const HOME_APS = AIRPORTS.filter(a => a.isl < HOME && !a.strip).length, regOf = ap => ISLANDS[AIRPORTS[ap].isl].reg || 0;
AIRPORTS.forEach((a, i) => { a.i = i; if (!a.cliff && !a.water && !a.strip) a.len = Math.round(a.len * (a.len < 900 ? 1.15 : 1.3) / 10) * 10; // room for planes of real size
  a.x = ISLANDS[a.isl].x + a.dx; a.z = ISLANDS[a.isl].z + a.dz; a.cos = Math.cos(a.rot); a.sin = Math.sin(a.rot); });
const LAGOON = 3;
const apDist = (a, b) => Math.hypot(AIRPORTS[a].x - AIRPORTS[b].x, AIRPORTS[a].z - AIRPORTS[b].z);

const PAX = { commuter: { n: 'Commuters', m: 1, col: 0x44546a, pat: 1 }, tourist: { n: 'Tourists', m: 1.3, col: 0xf08a4b, pat: 1.15 }, vip: { n: 'VIPs', m: 2, col: 0x222222, pat: .85 }, express: { n: 'Express passengers', m: 2.5, col: 0xd43f4f, pat: .7 } };
const CRATES = { citrus: { n: 'citrus crate', col: 0xffb52e }, mail: { n: 'mail crate', col: 0x5b9bd5 }, seafood: { n: 'seafood barrel', col: 0x3fa7a0 }, medical: { n: 'medical cooler', col: 0xffffff }, vip: { n: 'VIP case', col: 0x3a3a44 }, fuel: { n: 'fuel can', col: 0xd8412f }, bag: { n: 'suitcase', col: 0x8a4b2f }, sample: { n: 'rock sample', col: 0x7f8a8f } };

/* 17 templates. pay = fare multiplier. kind picks the step list built in missions.js. */
const TEMPLATES = [
  { k: 'hop', n: 'Tarmac Hop', d: 'Load the mail, make the hop, unload it at the other end.', pay: .8, crates: ['mail', 2] },
  { k: 'citrus', n: 'Citrus Express', d: 'Fresh fruit does not wait. Deliver every crate.', pay: .95, crates: ['citrus', 3] },
  { k: 'jetway', n: 'Jetway Rush', d: 'Board commuters at the gate before their patience runs out.', pay: 1, pax: ['commuter', 5] },
  { k: 'sunset', n: 'Sunset Glare Approach', d: 'Land with the low sun in your eyes. Bonus for touching down between 17:00 and 20:00.', pay: 1, pax: ['tourist', 4], clock: 15.2 },
  { k: 'midnight', n: 'Midnight Beacon', d: 'A night run. Switch your lights on, or pay a safety fine.', pay: 1, crates: ['seafood', 2], clock: 21 },
  { k: 'gearup', n: 'Gear-Up Fuel Saver', d: 'Raise the gear within 20 seconds of takeoff and stay light on fuel. With fixed wheels, reach 300 ft in 25 seconds.', pay: .95, crates: ['fuel', 2] },
  { k: 'float', n: 'Float & Splash', d: 'Seaplane work. Land on the water at Lagoon Seabase.', pay: 1.15, crates: ['seafood', 2], sea: 1 },
  { k: 'vip', n: 'VIP Silk Flight', d: 'Keep the bank under 40 degrees and the landing soft.', pay: .85, pax: ['vip', 2] },
  { k: 'medical', n: 'Medical Sprint', d: 'The cooler has to arrive before the clock runs out.', pay: 1.2, crates: ['medical', 1], timer: 1 },
  { k: 'crab', n: 'Crosswind Crab', d: 'The wind picks up as you leave. Point the nose into it on final.', pay: 1.1, pax: ['commuter', 4], weather: 'Crosswind' },
  { k: 'scenic', n: 'Scenic Low-Pass', d: 'Fly the tourists through three low rings, then land.', pay: 1, pax: ['tourist', 5], rings: 3 },
  { k: 'hub', n: 'Connecting Hub', d: 'Drop your passengers, pick up the connection, and carry on.', pay: 1.35, pax: ['commuter', 4], hub: 1 },
  { k: 'glide', n: 'Emergency Glide', d: 'The engine will quit on the way in. Climb high and glide home.', pay: 1.35, crates: ['mail', 1], engineOut: 1 },
  { k: 'heavy', n: 'Heavy Hauler', d: 'Full hold. You will need more runway and more speed.', pay: 1.25, crates: ['seafood', 3], heavy: 1 },
  { k: 'short', n: 'Short-Field Brake', d: 'Stop within the marked distance after touchdown for the bonus.', pay: 1, crates: ['citrus', 1], short: 1 },
  { k: 'twin', n: 'Twin-Gate Turnaround', d: 'Unload at one gate, reload at the other, and fly back.', pay: 1.45, pax: ['commuter', 3], twin: 1 },
  { k: 'check', n: 'Mastery Checkride', d: 'Three rings and a clean landing earn this airport a gold stamp.', pay: 1.1, rings: 3, check: 1 }
];
const CHAPTERS = [24, 30, 33, 33, 35, 36, 35, 35, 35];     // 296 template missions, one chapter per island
const MISSIONS = (() => {
  let seed = 20261222; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const used = TEMPLATES.map(() => 0), last = TEMPLATES.map(() => -99), out = [];
  CHAPTERS.forEach((count, ch) => {
    const here = AIRPORTS.filter(a => a.isl === ch && !a.water && !a.strip).map(a => a.i);
    const older = AIRPORTS.filter(a => a.isl < ch && !a.water && !a.strip).map(a => a.i);
    let flip = 0;
    for (let j = 0; j < count; j++) {
      const id = out.length;
      let t;
      if (id < 3) t = id;
      else {
        const ok = TEMPLATES.map((_, i) => i).filter(i => id - last[i] > 8 && !(ch === 0 && (TEMPLATES[i].sea || TEMPLATES[i].hub)) && !(id < 9 && (TEMPLATES[i].engineOut || TEMPLATES[i].twin || TEMPLATES[i].check)));
        const lo = Math.min(...ok.map(i => used[i])), c = ok.filter(i => used[i] <= lo + 1);
        t = c[Math.floor(rnd() * c.length)];
      }
      used[t]++; last[t] = id;
      const to = TEMPLATES[t].sea ? LAGOON : (ch && rnd() < .3 ? older[Math.floor(rnd() * older.length)] : here[flip++ % here.length]);
      const pool = here.concat(older).filter(i => i !== to);
      out.push({ id, ch, t, to, alt: pool[Math.floor(rnd() * pool.length)] ?? 0 });
    }
  });
  const F = (n, d, x) => out.push(Object.assign({ id: out.length, ch: 8, t: -1, final: 1, n, d }, x));
  F('Twin-Isles Farewell', 'Back to where it began: Whale, Lemon, and Whale again.', { route: [0, 1, 0], pay: 2.2 });
  F('Nine-Island Relay', 'Touch down once on every island in a single run.', { route: [0, 2, 5, 6, 8, 12, 14, 16, 18], pay: 5 });
  F('Tempest Apex Approach', 'Land at Apex Skyport inside a thunderstorm.', { route: [18], weather: 'Thunderstorm', pay: 2.5 });
  F('Sanctuary Checkride', 'The last exam: five rings and a clean landing at Apex Skyport.', { route: [18], rings: 5, check: 1, strict: 1, pay: 4 });
  return out;
})();
const tOf = m => m.T || TEMPLATES[m.t] || {};              // daily contracts carry their own template
const mName = m => m.final ? m.n : tOf(m).n;
const mDesc = m => m.final ? m.d : tOf(m).d;

const START_CASH = 450, REBRAND = 2500;
const CITY_FINE = [200, 1500, 7500, 28000, 60000];
const PALETTE = ['#0e6ba8', '#0b3954', '#12a594', '#2f9e44', '#f2c200', '#f08c00', '#e8590c', '#d6336c', '#c92a2a', '#7048e8', '#ffffff', '#22262b'];
const fmt = n => '$' + Math.round(n).toLocaleString('en-US');
