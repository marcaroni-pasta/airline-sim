'use strict';
/* Faults. A plane can pick one up before any job, more often as its maintenance check gets close. The pre-flight check is
   optional and earns nothing: it finds a fault while it is cheap to fix. A fault that is missed, skipped or left alone may fail in flight.
   FAULTS: part = where it is found (eng and wing pick the right side for the plane), w = how common, c = price to fix as a share of the fare,
   when = what sets it off (air, up, roll, high, touch), fx = change to the flight model, go/tick = anything more, al = the red line while it lasts. */
const FX0 = { pow: 1, lift: 1, ctl: 1, roll: 1, brk: 1, rev: 1, gearK: 1, flapK: 1, wob: 0, trim: 0, pull: 0, steer: 0, drag: 0, flap: 0, pin: 0, cut: 0, rs: 0, pitot: 0, gauge: 0, dark: 0, crack: 0, shake: 0, weak: 0, dive: 0, spin: 0, air: 0, yaw: 0 };
const engCount = p => SPEC[p.i].e.reduce((a, e) => a + (e.x ? 2 : 1), 0) || 1, piston = p => p.snd === 0 || p.eng === 'rad', hasProp = p => /nose|tp|rad/.test(p.eng), jet = p => !hasProp(p);
const FAULTS = [
  { k: 'oil', g: 'Engine and propeller', n: 'Oil leak', part: 'eng', w: 1, c: .06, mark: 'oil', clue: 'Fresh oil has run down and is dripping on the ground.', miss: 'The engine overheats, then dies', when: 'air', hint: 'Overheating. Get height while it still runs', al: 'Oil pressure low', go: (s, e) => { e.kill = 14; } },
  { k: 'plugs', g: 'Engine and propeller', n: 'Worn spark plugs', part: 'eng', w: 1, c: .05, fit: piston, clue: 'The test run sounds rough on one side.', miss: 'The engine misfires and loses power', when: 'air', hint: 'Misfiring. Keep the nose down', al: 'Engine misfiring', tick: (s, e, dt) => { if ((e.m = (e.m || 0) - dt) < 0) { e.m = rand(.25, 1.1); e.p = Math.random() < .4 ? .3 : .88; if (e.p < .5) SFX.noise(.1, 260, 1, .4, 'lowpass'); } s.fx.pow *= e.p; } },
  { k: 'carb', g: 'Engine and propeller', n: 'Carburettor icing', part: 'eng', w: .4, wet: 5, c: .03, fit: piston, mark: 'frost', clue: 'Cold, damp air has left ice around the air intake.', miss: 'Power slowly fades', when: 'air', hint: 'Power will fade slowly. Head for the runway', al: 'Carburettor ice: losing power', tick: (s, e) => { s.fx.pow *= lerp(1, .6, clamp(e.t / 40, 0, 1)); } },
  { k: 'prop', g: 'Engine and propeller', n: 'Nicked propeller', part: 'eng', w: .9, c: .06, fit: hasProp, clue: 'There is a chip in the edge of one blade.', miss: 'Heavy shaking and less thrust', when: 'air', hint: 'Heavy shaking, less thrust', al: 'Propeller vibration', fx: { pow: .75, shake: .14 } },
  { k: 'blade', g: 'Engine and propeller', n: 'Damaged fan blade', part: 'eng', w: .9, c: .07, fit: jet, clue: 'One blade in the intake is bent.', miss: 'The engine surges with loud bangs', when: 'air', hint: 'Loud bangs. Use less throttle to calm it', al: 'Engine surging: ease the throttle back', tick: (s, e, dt) => { if ((e.m = (e.m ?? 1) - dt) < 0 && s.thr > .6) { e.m = rand(3, 6); e.b = .8; SFX.boom(.35); G.shake = Math.max(G.shake, .5); } if (e.b > 0) { e.b -= dt; s.fx.pow *= .35; } } },
  { k: 'intake', g: 'Engine and propeller', n: 'Blocked intake', part: 'eng', w: .9, c: .02, mark: 'nest', clue: 'A bird has started a nest in the intake.', miss: 'The engine overheats on the climb', when: 'climb', hint: 'Level off to cool it down', al: 'Engine too hot: level off', tick: (s, e, dt) => { e.h = clamp((e.h ?? .6) + dt * (s.vel.y > 2 ? .06 : -.05), 0, 1); s.fx.pow *= 1 - .5 * e.h; } },
  { k: 'exh', g: 'Engine and propeller', n: 'Cracked exhaust', part: 'eng', w: .5, c: .08, mark: 'soot', clue: 'Black soot marks where there should be none.', miss: 'Engine fire', when: 'air', hint: '', al: '', go: s => Thrill.start('fire', null, s) },
  { k: 'rev', g: 'Engine and propeller', n: 'Stuck thrust reverser', part: 'eng', w: .6, c: .05, fit: p => p.rev === 'jet', mark: 'panel', clue: 'The reverser door does not sit flush.', miss: 'No reverse thrust on landing', when: 'air', hint: 'Plan for a longer landing', al: 'No reverse thrust', fx: { rev: 0 } },
  { k: 'leak', g: 'Fuel', n: 'Fuel leak', part: 'wing', w: 1, c: .05, mark: 'fuel', clue: 'Fuel is dripping from under the wing.', miss: 'Fuel drains fast', when: 'air', hint: 'Fuel is draining. Land soon', al: 'Fuel leak: land soon', tick: (s, e, dt) => { if (s.fuel > s.cap * .15) s.fuel -= s.cap * .0035 * dt; } },
  { k: 'water', g: 'Fuel', n: 'Water in the fuel', part: 'wing', w: .6, c: .03, clue: 'The fuel sample is cloudy, with bubbles of water at the bottom.', miss: 'The engine sputters, then cuts out', when: 'air', hint: 'Sputtering. Get ready to restart it', al: 'Engine sputtering', go: (s, e) => { e.kill = 9; }, tick: (s, e, dt) => { if (e.kill > 0) { if ((e.m = (e.m || 0) - dt) < 0) { e.m = rand(.2, .7); e.p = Math.random() < .5 ? .3 : .9; } s.fx.pow *= e.p; } } },
  { k: 'cap', g: 'Fuel', n: 'Loose fuel cap', part: 'wing', w: 1, c: .015, mark: 'cap', clue: 'The fuel cap is sticking up.', miss: 'Slow fuel loss', when: 'air', hint: 'Losing fuel slowly', al: 'Losing fuel slowly', tick: (s, e, dt) => { if (s.fuel > s.cap * .15) s.fuel -= s.cap * .0013 * dt; } },
  { k: 'filter', g: 'Fuel', n: 'Clogged fuel filter', part: 'wing', w: .9, c: .03, mark: 'tag', clue: 'The filter\'s warning tag has popped out.', miss: 'No full power', when: 'air', hint: 'The engine cannot reach full power', al: 'Fuel filter clogged: reduced power', fx: { pow: .72 } },
  { k: 'gauge', g: 'Fuel', n: 'Faulty fuel gauge', part: 'nose', w: .8, c: .025, clue: 'The fuel needle flickers when you tap it.', miss: 'The gauge shows the wrong amount', when: 'air', hint: 'Do not trust the fuel gauge', al: 'Fuel gauge unreliable', go: s => { s.fx.gauge = clamp(s.fuel / s.cap * pick([.4, 1.5]), .04, 1); } },
  { k: 'hyd', g: 'Hydraulics and controls', n: 'Hydraulic leak', fit: p => !p.fixed, part: 'wheels', w: .8, c: .07, mark: 'red', clue: 'Red fluid is running down the wheel strut.', miss: 'Heavy, slow controls and weak brakes', when: 'air', hint: 'Heavy controls, weak brakes', al: 'Hydraulic pressure lost', fx: { ctl: .55, brk: .4 } },
  { k: 'pump', g: 'Hydraulics and controls', n: 'Worn hydraulic pump', fit: p => !p.fixed, part: 'wheels', w: .8, c: .06, clue: 'The pump whines when it runs.', miss: 'Gear and flaps move very slowly', when: 'air', hint: 'Lower gear and flaps early', al: 'Weak hydraulics: lower the gear early', fx: { gearK: .12, flapK: .15 } },
  { k: 'cable', g: 'Hydraulics and controls', n: 'Frayed control cable', part: 'tail', w: .9, c: .05, mark: 'strands', clue: 'Loose wire strands are sticking out of a control cable.', miss: 'Sluggish roll', when: 'air', hint: 'Start your turns early', al: 'Control cable fraying: slow roll', fx: { roll: .4 } },
  { k: 'flap', g: 'Hydraulics and controls', n: 'Jammed flap', fit: p => !p.noflap, part: 'wing', w: .9, c: .05, mark: 'panel', clue: 'One flap sits crooked.', miss: 'Flaps stuck, so you land faster', when: 'air', hint: 'Flaps stuck. Land a little faster', al: 'Flaps jammed', fx: { flap: 1 } },
  { k: 'elev', g: 'Hydraulics and controls', n: 'Loose elevator hinge', part: 'tail', w: .7, c: .06, clue: 'The tail surface wobbles when you push it.', miss: 'The nose is hard to hold steady', when: 'air', hint: 'Hold the nose steady', al: 'Elevator loose', fx: { wob: .1 } },
  { k: 'trim', g: 'Hydraulics and controls', n: 'Stuck trim', part: 'tail', w: .8, c: .035, mark: 'tag', clue: 'The trim tab is off centre and will not move.', miss: 'The plane keeps pulling up or down', when: 'air', hint: 'Keep correcting with the stick', al: 'Trim stuck: hold the nose', go: s => { s.fx.trim = pick([.022, -.018]); } },
  { k: 'tyre', g: 'Wheels and brakes', n: 'Worn tyre', part: 'wheels', w: 1, c: .035, mark: 'bald', clue: 'One tyre has a bald patch.', miss: 'It bursts on landing and pulls you sideways', when: 'touch', hint: 'Steer against the pull', al: 'Burst tyre: steer straight', go: s => { s.fx.steer = pick([.3, -.3]); s.fx.brk = .6; SFX.boom(.3); G.shake = Math.max(G.shake, .7); FX.sparks(_a.copy(s.pos).setY(s.gn.y + .2), 26, s.vel); } },
  { k: 'psi', g: 'Wheels and brakes', n: 'Low tyre pressure', part: 'wheels', w: .9, c: .01, mark: 'bald', clue: 'A tyre looks half flat.', miss: 'Slow takeoff', when: 'roll', hint: 'Slow takeoff. Use the whole runway', al: 'Low tyre: slow takeoff', fx: { drag: .22 }, tick: s => { if (s.air > 2) s.fx.quiet = 1; } },
  { k: 'brk', g: 'Wheels and brakes', n: 'Worn brakes', part: 'wheels', w: 1, c: .045, clue: 'The brake pads are almost gone.', miss: 'A much longer landing', when: 'touch', hint: 'Brakes fading. Close the throttle', al: 'Brakes fading', fx: { brk: .3 } },
  { k: 'pin', g: 'Wheels and brakes', n: 'Gear pin left in', fit: p => !p.fixed, part: 'wheels', w: .8, c: 0, mark: 'ribbon', clue: 'A red "Remove before flight" ribbon hangs from the gear.', miss: 'The gear will not retract', when: 'up', hint: 'Gear will not retract. Expect more drag', al: 'Gear pinned down', fx: { pin: 1 } },
  { k: 'lock', g: 'Wheels and brakes', n: 'Weak gear lock', fit: p => !p.fixed, part: 'wheels', w: .5, c: .07, clue: 'The gear strut rattles when you push it.', miss: 'The gear may fold on a hard landing', when: 'hard', hint: 'Hold it straight', al: 'Gear folded', go: s => { s.gear = false; s.gearK = 0; SFX.crunch(); G.shake = 1; s.hurt(15, 'Gear folded'); } },
  { k: 'gen', g: 'Electrics and instruments', n: 'Failing generator', part: 'nose', w: .8, c: .055, clue: 'The panel lights are dim.', miss: 'Lights and screens go out', when: 'air', hint: '', al: 'Generator failed', go: (s, e) => { e.b = Fault.has('batt') ? 0 : 45; UI.toast(e.b ? 'On battery: 45 seconds of screens left' : 'The battery is flat too', 'bad'); }, tick: (s, e, dt) => { if ((e.b -= dt) <= 0) { s.fx.dark = 1; s.lights = 0; if (!e.d) { e.d = 1; UI.toast('Lights and screens are out', 'bad'); SFX.bad(); } } } },
  { k: 'batt', g: 'Electrics and instruments', n: 'Weak battery', part: 'nose', w: .6, c: .03, clue: 'The engine is slow to turn over.', miss: 'No backup power, and engine restarts take twice as long', when: 'never' },
  { k: 'pitot', g: 'Electrics and instruments', n: 'Blocked pitot tube', part: 'nose', w: 1, c: .015, mark: 'cover', clue: 'The cover was left on the speed sensor.', miss: 'The speed reading is wrong', when: 'air', hint: 'Do not trust the speed. Watch the nose and throttle', al: 'Speed reading unreliable', fx: { pitot: 1 } },
  { k: 'ice', g: 'Body and cabin', n: 'Ice on the wings', part: 'wing', w: 0, wet: 1.6, c: .025, mark: 'frost', clue: 'White frost covers the top of the wing.', miss: 'Less lift, and it stalls sooner', when: 'roll', hint: 'Less lift. Stay fast', al: 'Ice on the wings: stay fast', fx: { lift: .8 } },
  { k: 'seal', g: 'Body and cabin', n: 'Bad door seal', part: 'nose', w: .9, c: .05, fit: p => /reg|biz|big|cargo|mil/.test(p.type), clue: 'You can see a gap along the door.', miss: 'The cabin loses pressure high up, so you must descend fast', when: 'high', hint: 'Descend below 2,000 ft', al: '', go: (s, e) => { e.air = 40; }, tick: (s, e, dt) => { const hi = s.pos.y > 610 && s.agl > 200; e.al = hi ? `Cabin pressure: below 2,000 ft in ${Math.max(0, Math.ceil(e.air))} s` : 'Stay below 2,000 ft'; if (!hi) { e.air = Math.min(40, e.air + dt); return; } if (e.air > 0 && (e.air -= dt) <= 0) { const M = Missions.cur; if (M) { M.broke = (M.broke || 0) + 1; if (M.aboard) M.pat *= .4; } UI.toast(Biz.aboard() ? 'Passengers are gasping for air!' : 'You are close to passing out. Descend!', 'bad'); SFX.bad(); e.air = 20; } } },
  { k: 'glass', g: 'Body and cabin', n: 'Cracked windscreen', part: 'nose', w: .8, c: .06, mark: 'crack', clue: 'There is a small crack in the windscreen.', miss: 'The cracks spread and it is harder to see', when: 'air', hint: 'The cracks are spreading', al: 'Windscreen cracked', tick: (s, e) => { s.fx.crack = clamp(e.t / 25, .3, 1); } },
  // very rare, and the plane cannot be saved: the check finds them, or you jump
  { k: 'spar', g: 'Very rare: the plane cannot be saved', n: 'Cracked wing spar', part: 'wing', w: .06, c: .3, fatal: 1, mark: 'crack', clue: 'A thin crack runs across the metal where the wing carries its load.', miss: 'The wing breaks in flight', when: 'air', hint: 'The wing is breaking. Jump out!', al: 'WING FAILING: jump out', go: (s, e) => { e.b = 14; SFX.crunch(); }, tick: (s, e, dt) => { if (e.b > 0) { G.shake = Math.max(G.shake, .25); if ((e.b -= dt) <= 0) { SFX.boom(.7); SFX.crunch(); G.shake = 1.4; Object.assign(s.fx, { lift: .3, ctl: .05, dive: .25, spin: pick([2.6, -2.6]) }); FX.burst(s.pos, 24, 14, { life: 2, s0: .6, s1: 2, c0: 0xc9d0d4, a: .9 }); UI.stunt('The wing is gone', 'Jump out now!', 5000, 1); } } } },
  { k: 'jack', g: 'Very rare: the plane cannot be saved', n: 'Stripped tail jackscrew', part: 'tail', w: .06, c: .3, fatal: 1, fit: p => /reg|biz|big|cargo|mil/.test(p.type), mark: 'tag', clue: 'There are fine metal shavings below the big screw that moves the tail.', miss: 'The tail jams and forces the nose down', when: 'air', hint: 'The tail is failing. Jump out!', al: 'TAIL FAILING: jump out', go: (s, e) => { e.b = 14; SFX.crunch(); s.fx.trim = -.03; }, tick: (s, e, dt) => { if (e.b > 0 && (e.b -= dt) <= 0) { SFX.crunch(); G.shake = 1.2; Object.assign(s.fx, { ctl: .05, dive: .5 }); UI.stunt('The tail has jammed', 'Jump out now!', 5000, 1); } } },
  { k: 'tank', g: 'Very rare: the plane cannot be saved', n: 'Damaged wiring in the fuel tank', part: 'wing', w: .05, c: .25, fatal: 1, clue: 'A wire inside the tank opening has lost its cover.', miss: 'A spark sets off the fuel tank', when: 'air', hint: 'Sparks in the tank. Jump out!', al: '', go: (s, e) => { e.b = 14; }, tick: (s, e, dt) => { e.al = `FUEL TANK SPARKING: jump out, ${Math.max(0, Math.ceil(e.b))}`; if (Math.random() < dt * 5) SFX.noise(.05, 3800, 2, .3); if (e.b > 0 && (e.b -= dt) <= 0) s.crash('Fuel tank explosion'); } }
];
const FK = Object.fromEntries(FAULTS.map(f => [f.k, f]));

/* what each fault means, for the side panel and the tutorials: [how it works, what to do] */
const WHY = {
 "oil": [
  "Oil keeps the engine's moving metal parts slippery and cool. When it leaks out, the parts rub, heat up and finally jam.",
  "Climb while the engine still runs. When it stops, lower the nose to keep your speed, then close the throttle to restart."
 ],
 "plugs": [
  "Each cylinder in a piston engine needs a spark to burn its fuel. A worn plug skips sparks, so the engine shakes and loses power.",
  "Keep the nose low, avoid steep climbs, and land soon."
 ],
 "carb": [
  "The carburettor mixes air and fuel. Air gets very cold as it rushes through, so damp air can freeze there and choke the engine, even on a mild day.",
  "Power fades over about 40 seconds. Turn towards an airport early."
 ],
 "prop": [
  "A propeller must be perfectly balanced. Even a small chip makes it shake at high speed, and the shaking can damage the engine.",
  "Use less throttle to calm the shaking, and land soon."
 ],
 "blade": [
  "The fan at the front of a jet pushes the air back. A bent blade upsets the airflow, and the air can burst forwards with a bang. Pilots call it a compressor stall or surge.",
  "Ease the throttle below about 60% and the bangs stop."
 ],
 "intake": [
  "An engine needs a steady flow of air for burning and cooling. With a nest in the way, it gets too hot when it works hard in a climb.",
  "Level off or descend to cool it down, then climb gently."
 ],
 "exh": [
  "The exhaust carries burning hot gas safely away. A crack lets that gas reach other parts of the engine and start a fire.",
  "Dive to blow the fire out. Real pilots also shut off the fuel and use fire bottles."
 ],
 "rev": [
  "After touchdown, many jets turn their engine thrust forwards to help them slow down. That is reverse thrust. Here the doors are stuck.",
  "Land near the start of the runway and brake early."
 ],
 "leak": [
  "Fuel is kept in tanks inside the wings. A leaking seal or pipe lets it stream away behind you.",
  "Pick the nearest airport and land. The last 15% stays in the tank."
 ],
 "water": [
  "Water is heavier than fuel, so it sinks to the bottom of the tank where the fuel pipe is. Engines cannot burn water. That is why pilots test a small sample before flying.",
  "Keep your speed and height. When the engine stops, close the throttle to restart."
 ],
 "cap": [
  "The air moving over the wing has low pressure. If the cap is loose, that low pressure sucks fuel out of the tank.",
  "You have time, but watch the fuel and skip any detours."
 ],
 "filter": [
  "The filter catches dirt before it reaches the engine. When it is full of dirt, not enough fuel can get through.",
  "You have about 70% power. Climb gently and keep some speed in hand."
 ],
 "gauge": [
  "A float in the tank tells the gauge how much fuel is left. When the float or its wire is worn, the needle lies.",
  "Trust your flight plan, not the needle. Pilots work out the fuel by time as well."
 ],
 "hyd": [
  "Hydraulics use fluid under high pressure to move heavy parts, like power steering in a car. Without the fluid, the controls get heavy and the brakes get weak.",
  "Make small, early turns, and land on a long runway."
 ],
 "pump": [
  "The pump makes the pressure that moves the landing gear and flaps. When it is worn, there is only enough to move them slowly.",
  "Lower the gear and flaps about 10 seconds earlier than usual."
 ],
 "cable": [
  "In many planes, steel cables link the stick to the ailerons, the panels on the wings that roll you left and right. A frayed cable stretches and moves them less.",
  "Start each turn early and avoid steep banks."
 ],
 "flap": [
  "Flaps slide out of the back of the wing to give more lift at low speed. If one jams, pilots leave them all where they are, because uneven flaps would roll the plane.",
  "Without flaps, land a little faster and use more runway."
 ],
 "elev": [
  "The elevator is the moving part of the tail that points the nose up or down. A loose hinge lets it flutter in the wind.",
  "Use small, calm movements. Do not chase every wobble."
 ],
 "trim": [
  "Trim is a small tab that holds the nose where you want it, so the pilot does not have to keep pushing. Now it is stuck in the wrong place.",
  "The nose will drift. Keep correcting with the stick."
 ],
 "tyre": [
  "Plane tyres go from standing still to landing speed in an instant. A thin one can burst, and the flat side drags.",
  "Steer gently against the pull, and brake softly."
 ],
 "psi": [
  "A soft tyre squashes more and is harder to roll, so the plane needs more runway to reach takeoff speed.",
  "Use full throttle and the whole runway. In the air it no longer matters."
 ],
 "brk": [
  "Brakes squeeze pads against spinning discs. When the pads are worn or too hot, they stop gripping. That is called brake fade.",
  "Close the throttle and let the plane roll out along the runway."
 ],
 "pin": [
  "On the ground, a pin stops the landing gear from folding by accident. Its red ribbon says REMOVE BEFORE FLIGHT.",
  "The wheels stay out, so you burn more fuel and fly slower. The landing is normal."
 ],
 "lock": [
  "When the wheels come down, a lock holds each leg straight. A worn lock can give way when the plane lands hard.",
  "Hold the plane straight until it stops. Soft landings stop this from happening."
 ],
 "gen": [
  "The engine turns a generator, which makes electricity for the lights, radios and screens. When it stops, only the battery is left.",
  "You have 45 seconds of screens. Remember your height, and fly by looking outside."
 ],
 "batt": [
  "The battery starts the engine and is the backup if the generator stops.",
  "It does nothing alone, but it leaves you with no backup."
 ],
 "pitot": [
  "The pitot tube is a small pipe that measures how hard the air pushes into it. That is how a plane knows its speed. Covered or full of insects, it gives a false number.",
  "Ignore the speed. Use a normal nose angle and throttle, and do not get slow."
 ],
 "ice": [
  "A wing works because of its smooth curved shape. Rough frost breaks the airflow, so there is less lift. Airports spray warm fluid on planes to melt it.",
  "Stay fast, turn gently, and land with extra speed."
 ],
 "seal": [
  "High up, the air is too thin to breathe well, so planes pump extra air into the cabin. A bad seal lets it escape.",
  "Descend below 2,000 ft at once and stay there. Real airliners go down to 10,000 ft."
 ],
 "glass": [
  "Airliner windscreens have several layers, so one crack rarely breaks the whole window. It still gets hard to see through.",
  "Use the outside view if the cracks are in your way."
 ]
};

Object.assign(WHY, {
  spar: ['The spar is the beam inside the wing that holds the plane up. Every flight bends it a little, and after many years a crack can grow. This is called metal fatigue.', 'Nobody can fly without a wing. Jump out while you are still high, then open your parachute.'],
  jack: ['A long screw tilts the tail of a jet to keep the nose level. If it is not greased, its thread wears away and the tail can jam. This happened to a real airliner in 2000.', 'The controls cannot beat a jammed tail. Jump out while you are still high.'],
  tank: ['An almost empty tank is full of fuel vapour, which burns more easily than liquid fuel. One spark is enough. After a real accident in 1996, airliners got systems that fill the tanks with safe gas.', 'You have 14 seconds. Jump out and open your parachute.']
});
for (const f of FAULTS) [f.why, f.fixit] = WHY[f.k];

const Fault = {
  own: () => S.own[S.act], list: () => G.sandbox ? [] : Fault.own().flt ||= [], has: k => !!Fault.list().find(f => f.k === k),
  risk: (o = Fault.own()) => clamp(.25 + .5 * (o.wear || 0), 0, .75),
  /* f.n counts the flights a fault has been left alone. 10 = it has failed and nobody has repaired it, 20 = taped up for now */
  bad: f => f.n >= 10 && f.n < 20, taped: f => f.n >= 20, broken: (i = S.act) => G.sandbox ? [] : (S.own[i]?.flt || []).filter(Fault.bad),
  word: r => r < .4 ? 'low' : r < .58 ? 'medium' : 'high',
  cost: (f, p = G.ship.p) => Math.round(p.fare * FK[f.k].c * (Fault.bad(f) ? 1.6 : 1) / 5) * 5, late: (f, p = G.ship.p) => Math.max(10, Math.round(p.fare * (FK[f.k].c * 2.5 + .04) / 5) * 5),
  /* which of the five parts to look at */
  part(f, p) { const e = SPEC[p.i].e?.[0] || {}, side = pick(p.heli ? ['right side', 'left side'] : ['right wing', 'left wing']); if (p.heli) return f.part === 'wheels' ? p.spec.sk ? 'skids' : 'wheels' : /wing|eng/.test(f.part) ? side : f.part; return f.part === 'wing' ? side : f.part !== 'eng' ? f.part : e.k === 'nose' ? 'nose' : e.x && !e.rear && /tp|rad|fan|j58/.test(e.k) ? side : 'tail'; },
  begin() { // a new job: old faults get worse, new ones may appear
    const b = Biz.b, o = Fault.own(), p = G.ship.p; o.flt = Fault.list().filter(f => !FK[f.k].fit || FK[f.k].fit(p)); const L = o.flt; b.jobs = (b.jobs || 0) + 1; L.forEach(f => { if (f.n < 9) f.n++; }); if (b.jobs < 2) return; const r = Fault.risk(o); if (Math.random() < r) Fault.add(p, L); if (Math.random() < r * .3) Fault.add(p, L);
  },
  add(p, L, k) {
    if (L.length >= 3) return; const cold = ISLANDS[AIRPORTS[S.ap].isl].theme === 'frost' || wxNow.rain > .2, C = FAULTS.filter(f => k ? f.k === k : f.when !== 'hit' && (!f.fit || f.fit(p)) && !L.some(x => x.k === f.k)), W = C.map(f => cold ? f.wet || f.w : f.w); let u = Math.random() * W.reduce((a, b) => a + b, 0), i = 0; while (i < C.length - 1 && (u -= W[i]) > 0) i++;
    const f = C[i]; if (!f) return; let at; for (let j = 0; j < 8; j++) { at = Fault.part(f, p); if (!L.some(x => x.at === at)) break; at = null; } if (at) L.push({ k: f.k, at, n: 0, see: 0 });
  },
  drop(f) { const o = Fault.own(); o.flt = (o.flt || []).filter(x => x !== f); },
  /* ---- on the ground ---- */
  inspect(part) { const f = Fault.list().find(f => f.at === part); if (!f) { UI.toast(`${part[0].toUpperCase() + part.slice(1)}: OK`, 'good'); return Fault.walked(); } f.see = 1; SFX.bad(); UI.show('fault', { f }); },
  walked() { const s = Missions.step; if (s?.k === 'walk' && s.seen.length === 5) { Missions.cur.chk = 1; Missions.next(); } UI.tracker(); },
  skip() { if (Missions.step?.k !== 'walk') return; Missions.next(); },
  /* no money: tape costs nothing and holds on most flights, so nobody is ever stuck */
  tape(f) { f.n = 20; f.see = 1; SFX.click(); UI.toast(`${FK[f.k].n}: taped up for now`, 'good'); Game.save(); },
  report() { const L = Fault.broken(); if (L.length) UI.show('broken'); },
  fix(f) { const c = Fault.cost(f); if (S.cash < c && Fleet.type(S.act) !== 0) { UI.toast('Not enough cash for this repair', 'bad'); return false; } const v = Math.min(S.cash, c); if (v) { Game.pay(-v); Biz.log(`Fixed: ${FK[f.k].n}`, -v); } Fault.drop(f); SFX.stamp(); UI.toast(`${FK[f.k].n}: fixed`, 'good'); Game.save(); return true; },
  /* ---- in the air ---- */
  ready(d, s, M, a) {
    if (d.when === 'never' || d.when === 'hit') return false; if (d.when === 'up') return s.air > 1.5; if (d.when === 'roll') return s.onGround && s.speed > 7 && s.thr > .5 && s.gn?.type !== 'water'; if (d.when === 'touch' || d.when === 'hard') return false;
    if (s.air < 6 || Thrill.ev) return false; if (d.when === 'high') return s.pos.y > 700 && s.agl > 250; if (d.when === 'climb') return M.airT > 8 && s.vel.y > 3 && s.agl > 80; return M.airT > a.t && s.agl > (d.fatal ? 170 : /oil|water|exh/.test(d.k) ? s.vs * 6 : 45);
  },
  fire(a, s, M) {
    const d = FK[a.f.k], e = { f: a.f, d, t: 0 }; a.done = 1; s.fl.push(e); if (d.fx) for (const k in d.fx) if (typeof FX0[k] === 'number' && FX0[k] === 1) s.fx[k] = Math.min(s.fx[k], d.fx[k]); else s.fx[k] = d.fx[k]; e.pow = d.fx?.pow || 1; s.holdG = null; UI.explain(d); if (d.hint) UI.stunt(d.n, d.hint, 3800, 1); if (d.hint || d.k === 'gen') SFX.bad(); if (d.fatal) SFX.siren(); d.go?.(s, e); M.broke = (M.broke || 0) + 1; M.gap = 25; if (M.aboard) { M.pat *= .88; }
  },
  touch(s, sink) { if (G.drill) return Learn.touch(s); const M = Missions.cur; if (!M?.fly || s.gn?.type === 'water') return; for (const a of M.fly) if (!a.done && (FK[a.f.k].when === 'touch' || FK[a.f.k].when === 'hard' && sink > 2.6) && s.gearK > .5) { Fault.fire(a, s, M); return; } },
  kill(s) { const n = engCount(s.p); SFX.crunch(); if (n > 1) { s.fx.lost = n === 2 ? .58 : n === 3 ? .7 : .78; s.fx.pull = pick([1, -1]) * (n === 2 ? .11 : .06); UI.stunt('One engine lost', 'Fly on with the rest', 3400, 1); } else { s.engine = false; s.holdG = null; s.fx.cut = 1; s.fx.rs = 0; UI.stunt('Engine out', s.p.heli ? 'Collective down now, then keep 60 kt' : 'Close the throttle to restart it', 3800, 1); } SFX.bad(); },
  update(dt) {
    const s = G.ship, M = Missions.cur; if (!s || G.sandbox && !G.drill && !s.fl.length || G.crash || s.dead || G.mode === 'menu') { UI.explain(null); return; } if (!s.fl.length && UI.exp) UI.explain(null); const x = s.fx; Fault.marks(dt); if (Fault.ask > 0 && (Fault.ask -= dt) <= 0 && !UI.scr && s.onGround && s.speed < 3) Fault.report(); const st = Missions.step;
    if (M) {
      if (st?.k === 'walk') { if (s.air > 1) Fault.skip(); return; }
      if (!M.fly) { let t = 15 + rand(35); M.airT = 0; M.gap = 0; M.fly = Fault.list().filter(f => Math.random() < (Fault.bad(f) ? 1 : Fault.taped(f) ? .35 : [.6, .78, .92][Math.min(2, f.n)]) && !(M.t.engineOut && /oil|water|exh/.test(f.k))).map(f => ({ f, t: (t += 40) - 40 })); }
      Fault.run(M, s, dt);
    } else if (!G.drill && !G.sandbox && !G.ride && s.own) { // flying without a job: only what is already broken
      const L = Fault.broken(); if (!L.length) Fault.solo = null; else { const F = Fault.solo?.s === s ? Fault.solo : Fault.solo = { s, airT: 0, gap: 0, t: {}, fly: [] }; for (const f of L) if (!F.fly.some(a => a.f === f)) F.fly.push({ f, t: 15 }); F.fly = F.fly.filter(a => L.includes(a.f)); Fault.run(F, s, dt); }
    }
    if (!s.fl.length) { if (x.crack) x.crack = 0; return; } x.pow = x.lost || (x.weak ? .65 : 1); x.quiet = 0;
    for (const e of s.fl) { e.t += dt; if (e.kill > 0 && (s.agl > s.vs * 5 || s.onGround) && (e.kill -= dt) <= 0) Fault.kill(s); x.pow *= e.pow; e.d.tick?.(s, e, dt); } x.pow = Math.max(.33, x.pow); if (!x.cut && !s.fl.some(e => /plugs|blade|water/.test(e.d.k))) x.pow = Math.max(.5, x.pow);
    if (x.shake && !s.onGround && s.thr > .2) G.shake = Math.max(G.shake, x.shake); if (s.fl.some(e => e.d.k === 'oil') && Math.random() < dt * 14 && s.speed > 5) FX.puff(_a.copy(s.pos).addScaledVector(s.F, SPEC[s.p.i].e[0]?.k === 'nose' ? s.p.len * .4 : 0), { life: 1.8, s0: .6, s1: 3, c0: x.lost || x.cut || x.weak ? 0x2a2624 : 0x8b9094, a: .4 });
    if (x.cut) { if (s.thr < .06) x.rs += dt; else x.rs = 0; if (x.rs > Fault.rsT()) { x.cut = 0; x.weak = 1; s.engine = true; s.holdG = null; SFX.fanfare2(); UI.stunt('Engine running', 'Reduced power. Land when you can', 3400); } }
    if (s.onGround && s.speed < 2.5 && s.air === 0 && s.gn && s.gn.type !== 'terrain' && (s.touched || !(M?.airT > 0))) Fault.settle();
  },
  run(M, s, dt) { if (s.air > 1) M.airT += dt; M.gap -= dt; if (G.mode === 'plane' && M.gap <= 0) { const a = M.fly.find(a => !a.done && Fault.ready(FK[a.f.k], s, M, a)); if (a) Fault.fire(a, s, M); } },
  rsT: () => Fault.has('batt') ? 6 : 3,
  /* stopped on the ground. What failed stays broken, on this flight and on the next ones, until somebody repairs it */
  settle() {
    const s = G.ship, M = Missions.cur; if (!s?.fl.length) return; const keep = !G.sandbox && !G.drill && s.own; if (keep) for (const e of s.fl) { const L = Fault.list(); let f = L.includes(e.f) ? e.f : L.find(q => q.k === e.d.k); if (!f) { f = { k: e.d.k, at: e.f?.at || Fault.part(e.d, s.p), n: 10, see: 1 }; if (L.length >= 3) L.shift(); L.push(f); } f.n = 10; f.see = 1; const T = M || Fault.solo; const a = T?.fly?.find(a => a.f === e.f || a.f === f); if (a) { a.f = f; a.done = 0; a.t = (T.airT || 0) + 25; } else if (T?.fly) T.fly.push({ f, t: (T.airT || 0) + 25 }); } else if (!G.sandbox) for (const e of s.fl) { Fault.drop(e.f); UI.toast(`${e.d.n} repaired`); } s.fl = []; UI.explain(null); if (s.fx.cut) s.engine = true; s.fx = { ...FX0 }; if (!s.gear && s.gn?.type !== 'water') { s.gear = true; } UI.crack(0); Game.save(); if (keep) { Fault.ask = 1.2; }
  },
  alert() { const s = G.ship, x = s.fx; if (!s.fl.length) return ''; if (x.cut) return x.rs > 0 ? `Restarting: ${Math.ceil(Fault.rsT() - x.rs)}` : s.p.heli ? 'ENGINE OUT: collective down, keep 60 kt' : 'ENGINE OUT: close the throttle to restart'; const L = s.fl.filter(e => (e.al || e.d.al) && !(e.d.k === 'psi' && x.quiet)); if (!L.length) return ''; const e = L[Math.floor(performance.now() / 2500) % L.length]; return e.al || (x.weak && /oil|water/.test(e.d.k) ? 'Reduced power: land when you can' : x.lost && e.kill <= 0 ? 'One engine lost' : e.d.al); },
  spd: s => s.fx.pitot && !G.sandbox ? s.speed * (.55 + .12 * noise2(performance.now() / 900, 4)) : s.speed,
  fuel: s => s.fx.gauge ? clamp(s.fx.gauge + .03 * noise2(performance.now() / 300, 8), 0, 1) : s.fuel / s.cap,
  /* ---- what you can see on the parked plane ---- */
  marks(dt) {
    const s = G.ship, on = Missions.step?.k === 'walk' && s.onGround && s.speed < .5 ? Fault.list() : [], key = on.map(f => f.k).join(); if (key !== Fault.key) { Fault.key = key; if (Fault.g) { disposeTree(Fault.g); Fault.g = null; } if (on.length) { Fault.g = new THREE.Group(); Fault.drips = []; on.forEach(f => Fault.mark(f, s, Fault.g)); scene.add(Fault.g); } }
    if (Fault.g) for (const d of Fault.drips) if ((d.t -= dt) < 0) { d.t = .45; FX.puff(d.p, { life: d.l, s0: .09, s1: .09, c0: d.c, a: 1, g: 9.8, drag: 0 }); }
  },
  mark(f, s, G0) {
    const d = FK[f.k]; if (!d.mark) return; const p = s.p, u = s.model.userData, gy = -p.gh, k = clamp(p.len / 11, .8, 2.6), O = V3(), D = V3(), x = p.span * .3; s.model.updateMatrixWorld(true);
    if (f.at === 'nose') { O.set(p.rad * .35, p.rad * .1, -p.len / 2 - 4); D.set(0, 0, 1); if (d.k === 'glass') { O.copy(u.eye).setZ(-p.len / 2 - 4); O.y += .05; O.x = p.rad * .4; } } else if (f.at === 'tail') { O.set(p.rad * .25, p.rad * .2, p.len / 2 + 5); D.set(0, 0, -1); } else if (/side/.test(f.at)) { const m = f.at === 'right side' ? 1 : -1; O.set(m * (p.rad + 4), p.rad * .3, 0); D.set(-m, 0, 0); } else if (f.at === 'wheels') { O.set(-p.span * .4, gy + .45 * k, p.mainZ); D.set(1, 0, 0); } else { const top = /ice|cap/.test(d.k); O.set((f.at === 'right wing' ? 1 : -1) * x, top ? p.rad * 6 : gy, u.wingZ * .5); D.set(0, top ? -1 : 1, 0); }
    const R = new THREE.Raycaster(O.clone().applyMatrix4(s.model.matrixWorld), D.clone().transformDirection(s.model.matrixWorld)), cast = () => R.intersectObjects((f.at === 'wheels' ? [u.gear] : u.shell).filter(m => m.visible && !m.isPoints && !m.isSprite), true)[0]; let h = cast(); for (let i = 0; !h && i < 10; i++) { const o = O.clone(); if (/wing/.test(f.at)) { o.z += (i % 2 ? 1 : -1) * Math.ceil((i + 1) / 2) * p.len * .05; if (i > 5) o.x *= .6; } else { o.x *= f.at === 'wheels' ? 1 : .3; o.y += (f.at === 'wheels' ? .12 : -.12) * i * k; } R.ray.origin.copy(o.applyMatrix4(s.model.matrixWorld)); h = cast(); } if (!h) return;
    const P = h.point, N = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : R.ray.direction.clone().negate(); if (N.dot(R.ray.direction) > 0) N.negate(); const b = new Bag(), g = groundAt(P.x, P.z), wet = g.type === 'water', q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), N), blot = (col, r, n = 7) => { for (let i = 0; i < n; i++) { const a = i * 2.4, l = r * .55 * Math.sqrt(i / n); b.add(GEO.cyl, col, Math.cos(a) * l, Math.sin(a) * l, .015 + i * .002, Math.PI / 2, 0, 0, r * rand(.3, .55), .012, r * rand(.3, .55)); } }, hang = (w, l, col, y = 0) => b.box(w, l, .04, col, 0, -l / 2 + y, .06);
    const m = d.mark, fluid = { oil: 0x14110d, red: 0xc4161c, fuel: 0x6fb7d6 }[m]; if (fluid !== undefined) { if (!wet) { const c = new Bag(); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = .8 * k * Math.sqrt(i / 9); c.cyl(k * rand(.25, .5), .02, fluid, Math.cos(a) * l, .1 + i * .004, Math.sin(a) * l); } const z = c.mesh(MAT.flat, false); z.position.set(P.x, g.y, P.z); G0.add(z); } if (m !== 'fuel') blot(fluid, .28 * k, 5); Fault.drips.push({ p: P.clone(), t: 0, c: fluid, l: Math.sqrt(Math.max(.05, 2 * (P.y - g.y) / 9.8)) }); }
    else if (m === 'soot') blot(0x0d0d0d, .5 * k, 12); else if (m === 'frost') blot(0xf6fbff, 1 * k, 22); else if (m === 'bald') blot(0x9a9a94, .2 * k, 5); else if (m === 'nest') { for (let i = 0; i < 26; i++) b.box(.03, .4 * k, .03, i % 2 ? 0x8a6a3c : 0xb8935a, rand(-.16, .16) * k, rand(-.1, .1) * k, .05 + rand(.12), rand(3), rand(3), rand(3)); } else if (m === 'ribbon' || m === 'tag') { hang(.1 * k, (m === 'tag' ? .3 : .65) * k, m === 'tag' ? 0xffc21a : 0xe01b24); } else if (m === 'panel') b.box(.7 * k, .05, .45 * k, 0xc9d0d4, 0, 0, .18 * k, .5, .2, .25), b.box(.72 * k, .06, .06, 0xe01b24, 0, 0, .02); else if (m === 'strands') for (let i = 0; i < 9; i++) b.box(.02, rand(.25, .5) * k, .02, 0xd08a2a, rand(-.1, .1) * k, 0, .12, rand(-1, 1), 0, rand(-1.3, 1.3)); else if (m === 'cap') b.cyl(.14 * k, .1 * k, 0xe01b24, 0, 0, .12 * k, 1.1), b.cyl(.15 * k, .02, 0x14181c, 0, 0, .01, Math.PI / 2); else if (m === 'cover') { b.cyl(.07 * k, .6 * k, 0xe01b24, 0, 0, .3 * k, Math.PI / 2); b.box(.09 * k, .5 * k, .02, 0xe01b24, 0, -.28 * k, .5 * k); } else if (m === 'crack') for (let i = 0; i < 7; i++) { const a = i * .9; b.box(.016, .3 * k, .01, 0xffffff, Math.sin(a) * .13 * k, Math.cos(a) * .13 * k, .03, 0, 0, -a); }
    if (b.count) { const o = b.mesh(MAT.flat, false); o.position.copy(P); if (/ribbon|tag/.test(m)) { o.position.addScaledVector(N, .05); o.rotation.y = Math.atan2(N.x, N.z); } else o.quaternion.copy(q); G0.add(o); }
  }
};

Object.assign(UI, { exp: null, small: () => innerHeight < 480 || innerWidth < 740,
  explain(d) { // side panel: what just failed, how that part works, and what to do
    if (d === UI.exp) return; UI.exp = d; let e = $('why'); if (!e) { if (!d) return; e = document.createElement('div'); e.id = 'why'; $('hud').append(e); e.onclick = ev => { ev.stopPropagation(); if (UI.small()) return UI.show('why', { d: UI.exp }); if (ev.target.closest('button')) e.classList.toggle('min'); }; } e.className = d ? 'on' : ''; if (d) e.innerHTML = Alt.tx(`<header><b>${esc(d.n)}</b><button aria-label="Show or hide the explanation"></button></header><div><small>What it means</small><p>${esc(d.why)}</p><small>What to do</small><p>${esc(d.fixit)}</p></div>`);
  }, crack(v) { let e = $('crack'); if (!e) { if (!v) return; e = document.createElement('div'); e.id = 'crack'; let P = ''; const R = rng(7), hub = [[380, 300], [690, 420]]; for (const [cx, cy] of hub) for (let i = 0; i < 13; i++) { let a = i / 13 * 6.28 + R() * .3, x = cx, y = cy; P += `M${x} ${y}`; for (let j = 0; j < 6; j++) { const l = 30 + R() * 60; a += (R() - .5) * .7; x += Math.cos(a) * l; y += Math.sin(a) * l; P += `L${x | 0} ${y | 0}`; } } e.innerHTML = `<svg viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice"><path d="${P}" fill="none" stroke="#fff" stroke-width="2.2"/><path d="${P}" fill="none" stroke="#24323c" stroke-width=".8" transform="translate(1.5 1.5)"/></svg>`; $('hud').prepend(e); } e.style.opacity = v; } });
Object.assign(UI.pages, {
  check() { // the choice: walk round first, or go
    const s = Missions.step, o = Fault.own(), r = Fault.risk(o), n = s?.seen?.length || 0, K = Fault.list().filter(f => f.see), fl = Math.round((o.wear || 0) / ECON.wear); UI.act = { go: () => { UI.show(null); if (G.mode === 'plane' && G.ship.onGround) Game.exit(); }, no: () => { UI.show(null); Fault.skip(); }, all: () => UI.show('faults', { back: 'check' }) };
    return `<div class="sheet s"><header><div><h2>Pre-flight check</h2><p>${esc(G.ship.p.n)}</p></div><button data-a="all">Fault list</button></header><div><p>${n ? `You have checked ${n} of 5 parts.` : 'Walk round the plane and inspect five parts. It earns nothing, but it finds faults before they fail in the air.'} The autopilot stays locked if you skip it.</p><table class="rec sm"><tr><td>Flights since maintenance</td><td>${fl}</td></tr><tr><td>Chance of a new fault</td><td class="${r >= .58 ? 'neg' : ''}">${Fault.word(r)}</td></tr>${K.map(f => `<tr><td>${Fault.bad(f) ? 'Broken' : Fault.taped(f) ? 'Taped up' : 'Not fixed'}: ${esc(FK[f.k].n)}</td><td class="neg">${esc(f.at)}</td></tr>`).join('')}</table><p>The contract clock keeps running while you check.</p></div><footer><button data-a="no">${n ? 'Skip the rest' : 'Skip the check'}</button><button class="go" data-a="go">${n ? 'Keep checking' : 'Do the check'}</button></footer></div>`;
  },
  fault({ f }) {
    const d = FK[f.k], c = Fault.cost(f), poor = S.cash < c && Fleet.type(S.act) !== 0; UI.act = { fix: () => { if (!Fault.fix(f)) return; UI.show(null); Fault.walked(); }, fly: () => { UI.show(null); Fault.walked(); }, tape: () => { Fault.tape(f); UI.show(null); Fault.walked(); } };
    return `<div class="sheet s"><header><div><h2>${esc(d.n)}</h2><p>Found on the ${esc(f.at)}</p></div></header><div><p>${esc(d.clue)}</p><p>${esc(d.why)}</p><p class="warnp">If you leave it: ${esc(d.miss[0].toLowerCase() + d.miss.slice(1))}.</p><table class="rec sm"><tr><td>Fix it now</td><td>${c ? fmt(c) : 'free'}</td></tr><tr><td>${Fault.bad(f) ? 'It has failed' : 'Repair after it fails'}</td><td class="neg">${Fault.bad(f) ? 'and will fail again' : d.when === 'never' ? 'does not fail alone' : d.fatal ? 'the plane is lost' : fmt(Math.round(Fault.cost(f) * 1.6))}</td></tr></table>${poor ? '<p>You cannot afford the repair. Tape is free and holds on most flights.</p>' : ''}</div><footer><button data-a="fly">Risk it</button>${poor && !d.fatal ? '<button data-a="tape">Tape it up, free</button>' : ''}<button class="go" data-a="fix" ${poor ? 'disabled' : ''}>Fix it${c ? ` for ${fmt(c)}` : ''}</button></footer></div>`;
  },
  broken(o = {}) { // what failed on the last flight, and what to do about it
    const L = Fault.list().filter(f => f.see), all = L.reduce((a, f) => a + Fault.cost(f), 0), again = () => Fault.list().some(f => f.see) ? UI.show('broken', o) : UI.show(o.back || null), can = c => S.act === 0 || S.cash >= c; UI.act = { x: () => UI.show(o.back || null), fix: i => { Fault.fix(L[+i]); again(); }, all: () => { for (const f of L) if (!Fault.fix(f)) break; again(); }, tape: i => { Fault.tape(L[+i]); again(); } };
    return `<div class="sheet s"><header><div><h2>Mechanic's report</h2><p>${esc(G.ship.p.n)}. Balance ${fmt(S.cash)}.</p></div></header><div><p>A broken part stays broken. It will fail again on every flight with this plane until you repair it.</p>${L.map((f, i) => { const c = Fault.cost(f), d = FK[f.k]; return `<div class="li"><div><h3>${esc(d.n)}</h3><p>${Fault.bad(f) ? 'Broken' : Fault.taped(f) ? 'Taped up' : 'Found, not failed yet'}, ${esc(f.at)}. ${esc(d.fixit)}</p></div>${Fault.bad(f) && !d.fatal && !can(c) ? `<button data-a="tape" data-v="${i}">Tape, free</button>` : ''}<button class="go" data-a="fix" data-v="${i}" ${can(c) ? '' : 'disabled'}>Fix ${fmt(c)}</button></div>`; }).join('') || '<p>Nothing is broken.</p>'}</div><footer><button data-a="x">Later</button>${L.length > 1 ? `<button class="go" data-a="all" ${can(all) ? '' : 'disabled'}>Fix all for ${fmt(all)}</button>` : ''}</footer></div>`;
  },
  why({ d }) { UI.act = { ok: () => UI.show(null) }; return `<div class="sheet s"><header><h2>${esc(d.n)}</h2></header><div><h3>What it means</h3><p>${esc(d.why)}</p><h3>What to do</h3><p>${esc(d.fixit)}</p></div><footer><button class="go" data-a="ok">Back to flying</button></footer></div>`; },
  faults(o = {}) { UI.act = { x: () => o.back ? UI.show(o.back) : UI.show(null) }; const G1 = [...new Set(FAULTS.map(f => f.g))]; return `<div class="sheet"><header><div><h2>Fault list</h2><p>${FAULTS.length} things that can go wrong. Each plane only gets the ones that fit it.</p></div><button data-a="x">Back</button></header><div>${G1.map(g => `<h3>${g}</h3><table class="rec sm flt">${FAULTS.filter(f => f.g === g).map(f => `<tr><td><b>${f.n}</b><br>${esc(f.clue)}</td><td>${esc(f.miss)}</td></tr>`).join('')}</table>`).join('')}</div></div>`; }
});
