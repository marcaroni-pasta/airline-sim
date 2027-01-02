'use strict';
/* Flight school: one tutorial per feature, some with a guided practice flight (never saved, never costs money).
   KEEP THIS CURRENT: when a feature changes, change its lesson here and set its v to the new beta number. Players who
   read the old one then see "Updated". Lists such as faults, controls, plane types and prices are read from the game itself. */
const kt = v => Math.round(v * 1.944), hint = (key, btn) => UI.touch ? btn : key, PULL = () => UI.touch ? `pull up (stick ${SET.stickUp ? 'up' : 'down'})` : 'pull up', PULLC = () => PULL().replace('p', 'P');
const CONTROLS = () => {
  const T = UI.touch, up = SET.invert ? 'W' : 'S', dn = SET.invert ? 'S' : 'W';
  return [
    ['Throttle', T ? `Slider, ${SET.thrDown ? 'down' : 'up'} for more` : 'Shift up, Ctrl or X down', 'Sets how hard the engine pushes. More push means more speed, and spare speed lets you climb. 100% is all the engine has.'],
    ['Stick: nose up and down', T ? (SET.stickUp ? 'Stick up climbs, down dives' : 'Stick down climbs, up dives') : `${up} climbs, ${dn} dives`, 'Moves the elevator on the tail. Pulling up too hard or too slow makes the wing stall.'],
    ['Stick: roll', T ? 'Stick left and right' : 'A and D', 'Moves the ailerons, the panels near the wing tips. A plane turns by leaning over, so this is how you turn. It also steers on the ground.'],
    ['Rudder', T ? 'Automatic on touch screens' : 'Q and E', 'Swings the nose left or right with the fin. Useful for lining up with the runway in a side wind.'],
    ['Flaps', T ? 'Flaps button' : 'V', '0, 1 or 2. They make the wing more curved, so it can fly slower. Use 1 for takeoff, 2 for landing and 0 for cruising, because they also add drag. A few planes have none: ' + PLANES.filter(p => p.noflap && !p.heli).map(p => p.n).join(', ') + '.'],
    ['Landing gear', T ? 'Gear button' : 'G', 'The wheels. Raise them after takeoff to go faster and save fuel. Lower them before landing, or you land on the belly. On water, keep them up. Many light planes have fixed wheels that never fold, because that is lighter and simpler: ' + PLANES.filter(p => p.fixed).map(p => p.n).join(', ') + '.'],
    ['Bank angle', 'Bank, on the ' + (T ? 'top' : 'bottom') + ' panel and on the dashboard', 'How far the plane leans, in degrees, and to which side: L for left, R for right. 0° is wings level, and 20 to 30° is a normal turn. It turns yellow past 40°, where passengers start to complain.'],
    ['Lights', T ? 'Lights button' : 'L', 'First press: navigation lights, red on the left and green on the right, so others can see which way you are going. Second press: landing lights. Flying dark at night earns a fine.'],
    ['Brakes and reverse', T ? 'Hold the Brake button' : 'Hold B', 'Slows you on the ground. The longer you hold, the harder it brakes. With the throttle closed and no brakes, the plane just rolls out. In the air, use less throttle, gear, flaps or the speedbrakes instead.'],
    ['Reverse thrust', T ? 'Reverse button, on the runway' : 'J', 'Sends the engine power forwards after you touch down, so you stop sooner. Press again to stop it. Only on: ' + PLANES.filter(p => p.rev).map(p => p.n).join(', ') + '.'],
    ['Taxi mark', 'The line on the throttle', 'Shows on the ground. Hold the throttle on the line to roll at a safe speed on the taxiways, about 15 knots.'],
    ['Map', T ? 'Map button' : 'M', 'Opens over the game, and the flight goes on. Drag it, zoom, or tap an airport to set a marker for the autopilot. Bigger shows more of it.'],
    ['Walk around', T ? 'Walk around button' : 'U', 'With the autopilot on in a plane with a cabin, you can leave your seat, walk through the plane and sit in any seat.'],
    ['Speedbrakes', T ? 'Speed brake button, in the air' : 'K', 'Panels that open into the wind, so you slow down or come down without picking up speed. They close at full power. Only some planes have them: ' + PLANES.filter(p => p.sb).map(p => p.n).join(', ') + '.'],
    ['Barrel roll and loop', T ? 'Roll button, pull up for a loop' : `R, or ${up} + R for a loop`, 'Stunts. They pay only at booked airshows, and passengers hate them.'],
    ['Jump out', T ? 'Jump out button, tap twice' : 'Space twice', 'Leaves a flying plane. You will need the parachute.'],
    ['Parachute', T ? 'Parachute button' : 'Y', 'Open it while falling, then steer to a clear spot.'],
    ['Board, get out, refuel', T ? 'Interact button' : 'E', 'Hold it beside the fuel pump for 10 seconds to fill the tank. For a big plane you can also call the fuel tanker.'],
    ['Cargo and inspecting', T ? 'Pick up item button' : 'F', 'Picks up and puts down crates. It also inspects a part of the plane during the pre-flight check.'],
    ['Passengers', T ? 'Pick up pax button' : 'P', 'Works when you are stopped inside the yellow gate box. Large passenger jets get the bridge, middle-sized planes get stairs, and people walk to small planes.'],
    ['Fullscreen', 'Menu, then Settings', 'Hides the bars around the game on iPad, Android and computers. iPhone browsers allow it only for videos, so there the button shows how to get more room.'],
    ['Camera', T ? 'Drag to look, pinch to zoom' : 'Mouse to look, scroll to zoom', 'Zoom all the way in to sit in the cockpit, and look back to see your passengers. The dials and screens there show your real speed, height, heading, power and fuel.'],
    ['Autopilot', T ? 'Autopilot button, then the panel' : 'Z, with comma and full stop for heading, [ and ] for height', 'Holds the heading and height you select, or follows the route to your next airport. It unlocks once you have filed a plan, checked the plane, fuelled for the trip and tested it on the ground. Move the stick to take over. You still land by hand.'],
    ['Helicopter: collective', T ? 'The slider' : 'Shift up, Ctrl or X down', 'Tilts all rotor blades together to climb or sink. The white mark shows the power for a hover.'],
    ['Helicopter: stick', T ? 'Stick' : 'W, A, S and D', 'Tilts the whole rotor. The helicopter moves the way you tilt it. Let go and it keeps its speed.'],
    ['Helicopter: pedals', T ? 'Turn left and Turn right buttons' : 'Q and E', 'Change the push of the tail rotor, so the nose turns on the spot.'],
    ['Helicopter: hover', T ? 'Hover button' : 'V', 'The stability system slows you down and holds you still.'],
    ['Rescue winch', 'Automatic', 'Hover close above the people and the winch operator does the rest. The round picture shows where they are. Needs a helicopter with a winch: every one except the R44.'],
    ['Faster time', T ? 'Time button' : 'C', 'Runs time 4 or 8 times faster while the autopilot cruises.'],
    ['Tablet', T ? 'Menu button at the top right' : 'T or Escape, or the Menu button', 'The one menu for everything: Save, jobs, your planes, the shop, your airline, the map, lessons and settings. The world waits while it is open.'],
    ['Map and dispatch board', T ? 'Map and More buttons at the top' : 'M and N', 'Tap an airport on the map to set a marker.'],
    ['Emergency tow', T ? 'Button at the top left, tap twice' : 'H twice', 'Brings you and the plane back to the hangar for a fee.'],
    ['Finish a mission', T ? 'Finish button' : 'Enter', 'Stop at the end of the job, then claim your pay.']
  ];
};
/* one licence for each plane type. st = the lessons, flown in order in the first plane of that type */
const COURSES = {
  prop: { n: 'Private pilot licence', d: 'Take off, cruise, use your flaps, land, and handle a side wind.', st: ['takeoff', 'cruise', 'flaps', 'landing', 'wind'] },
  bush: { n: 'Bush pilot rating', d: 'Land short and stop fast.', st: ['short'] },
  sea: { n: 'Seaplane rating', d: 'Land on water.', st: ['water'] },
  reg: { n: 'Multi-engine rating', d: 'Keep flying when one engine stops.', st: ['engout', 'england'] },
  biz: { n: 'Business jet rating', d: 'Fly fast and land softly.', st: ['smooth'] },
  cargo: { n: 'Heavy cargo rating', d: 'Take off and land with a full hold.', st: ['heavy', 'heavyland'] },
  big: { n: 'Airline transport licence', d: 'Land a large airliner, then do it in a side wind.', st: ['landing', 'wind'] },
  mil: { n: 'Fast jet rating', d: 'Roll, loop and land fast.', st: ['stunts', 'landing'] },
  long: { n: 'Ocean rating', t: 'Long flights to lands far across the ocean', d: 'Use the autopilot, watch your fuel, and land across the ocean.', st: ['auto', 'ocean'], pl: 17, cost: 8000 }
};
/* secs: [heading, text] pairs, or html. s = the plane you are flying now */
const LESSONS = [
  { k: 'start', g: 'Start here', n: 'Your first flight', d: 'From flight school to your first pay.', v: 18, secs: () => [
    ['Before you start', 'Talk to the instructor at the airport and earn your private pilot licence. It takes five short lessons and is free.'],
    ['1. Pick a job', `Open the dispatch board (${hint('N', 'button at the top left')}). Choose a contract or a career mission, then file the flight plan.`],
    ['2. Check the plane', 'Walk round it and inspect five parts, or skip this and take the risk.'],
    ['3. Load up', `Carry everything from the orange pad to your plane (${hint('F', 'Pick up item')}). With an airliner or a freighter, ${hint('press 1', 'tap Load for me')} and the ground crew does it. With passengers, taxi to the yellow gate box and let them board (${hint('P', 'Pick up pax')}).`],
    ['4. Fly', 'Taxi to the runway, take off, follow the yellow marker and land. The box on the screen always says what to do next.'],
    ['5. Unload and get paid', `Deliver the load, clean the cabin after passengers, then finish the job (${hint('Enter', 'Finish')}).`],
    ['Forgot something?', `Open your tablet (${hint('T', 'Menu button')}) and tap Guidebook. Every lesson you finish adds a chapter to the guidebook, so you can read it again at any time.`],
    ['Next', 'Each new type of plane needs its own licence. The next chapter explains them.']] },
  { k: 'tablet', g: 'Start here', n: 'Your tablet', d: 'One button opens everything. Where to find what.', v: 86, secs: () => [
    ['One button', `${UI.touch ? 'Tap Menu at the top right' : 'Press T or Escape, or click Menu'}. The world stops while the tablet is open, also in the air. A red number on a button means that something waits for you.`],
    ['Save', 'The big green button at the top saves your game at once. Wait for "Safe to close" before you close the game. There is a Save button on the game screen too.'],
    ['Get a job', 'Opens the dispatch board. Pick a flight and earn money.'],
    ['My planes and Shop', 'My planes is for the ones you own: choose which one to fly, fix it, paint it or sell it. Shop is for new things: planes, your own runway and houses.'],
    ['My airline', 'Hire pilots, build plane parking, pay for repairs, see your stars, and change your name and colours.'],
    ['Map', 'Every airport, and the licences for new islands. The Map button on the screen opens a small map while you keep flying.'],
    ['Learn to fly', 'Flight school has lessons with a teacher. The guidebook explains how everything works.'],
    ['Explore', 'Get a car, visit the shops, drive for money, find cool places, see your badges and take photos.'],
    ['More', 'If you are stuck, tap "I am stuck" twice and you go home. Landing challenges, emergencies, your last landing, the save code for another device and the main menu are here too. Settings is at the top right of the tablet.'],
    ['Real life', 'Airline pilots carry a tablet too. It is called an electronic flight bag, and it replaced a case with about 18 kilograms of paper maps and manuals.']] },
  { k: 'city', g: 'For fun', n: 'City life', d: 'Cafes, clothes, games and your own car.', v: 91, secs: () => [
    ['Going in', `Walk up to a shop door and ${hint('press E', 'tap the button')}. The sign over the window says what it is. To leave, go back to the door.`],
    ['Finding a shop', `Open the tablet, then Explore, and tap City life. Show me puts a marker on the nearest one, and the taxi takes you there for ${fmt(Home.FARE)}.`],
    ['Eat and drink', 'Cafes, bakeries, noodle bars and pizza places have a table for you. Every city has one local dish that you can only get there. Fly around and taste them all.'],
    ['Clothes and hair', 'In the clothes shop you choose a top, trousers, a hat, shoes and glasses. You buy a thing once and can change its colour for free. Back to my uniform makes you a pilot again. The barber changes your hair.'],
    ['Arcade', `A game costs ${fmt(1)}. Beat the record of the house and you win ${fmt(50)}, once for each game.`],
    ['Your own car', `The showroom sells five kinds, in any colour. Your car is faster than a borrowed one. Tap Get a car under Explore and it comes to you, on every island.`],
    ['Little shops', 'Books, toys, flowers, records and more. What you buy stays in your collection, and each thing tells you something.'],
    ['Real life', 'Airline crews often stay one night in the city they fly to. Many pilots have a favourite cafe in every one.']] },
  { k: 'land', g: 'For fun', n: 'Cities and land', d: 'What you can see from the air, and how pilots use it.', v: 91, secs: () => [
    ['Big cities', 'The main airports have real city blocks with shops, flats, offices, parks and parked cars. Every region builds in its own way. Drive or walk in, and go into the shops.'],
    ['Around the city', 'A city thins out as you leave it: tall blocks, then rows of houses, then homes with gardens. Shops and warehouses stand along the main roads. Further out you find villages with a church, and farms. The map shows the small streets as thin lines.'],
    ['Flying over houses', 'Real pilots stay well above homes, because of the noise and so there is always room to glide to an open field if an engine stops. Before you fly over a town, pick a field you could reach. A good one is long, flat and near a farm track, away from hedges and wires. Land along the crop rows, not across them: the wheels roll much smoother.'],
    ['Woods, farms and water', 'Below you are forests, fields with hedges, lagoons and small islands. The desert has dunes and flat-topped rocks, and the jungle has tall towers of stone.'],
    ['Finding your way', 'Pilots call it pilotage: compare what is outside with the map. A lake, a coast or a town beside a runway tells you where you are, even when a screen fails.'],
    ['Watch the ground', 'Hills and ridges can rise faster than a small plane climbs. The land beside each runway is clear, but look at the map before you fly low anywhere else.'],
    ['If the game feels slow', 'Open Settings and set Graphics to Medium or Low. Shadows stay, light effects get simpler, and flying stays the same.']] },
  { k: 'light', g: 'For fun', n: 'Light, water and weather', d: 'Reflections, wet runways and the graphics settings.', v: 104, secs: () => [
    ['A real sky', 'The sky lights everything. Planes, windows and water mirror it, and it changes with the time of day and the weather.'],
    ['Wet runways', 'After rain the runway shines and has puddles. Real wheels grip less on water, so land at the right spot and brake early.'],
    ['Sun in your eyes', 'Low sun makes haze and glare. Real pilots wear sunglasses and trust their instruments when they cannot see well.'],
    ['Graphics settings', 'Settings has High, Medium and Low. All three have real shadows. Medium adds soft edges, shading in corners, mirrors in water and glass, sunbeams, dust and film colours. High shows the same, only sharper. Low is the fastest. If your device gets too slow, the game turns some effects off and tells you.'],
    ['Motion blur', 'Fast movement looks a little smeared, like in a film. If you do not like it, switch Motion blur off in Settings. It is there on High and Medium.']] },
  { k: 'radio', g: 'Start here', n: 'Learning on the radio', d: 'How your instructor explains each step.', v: 23, secs: () => [
    ['The radio', 'In every practice flight your instructor talks to you on the radio. The box in the corner shows the next step and a live number to watch.'],
    ['The first time', `When something is explained for the first time, the flight waits until you ${hint('press Enter', 'tap Got it')}. Take your time. Nothing moves.`],
    ['Later', `Next time you only get a short reminder and keep flying. ${hint('Press Enter', 'Tap the box')} to hear the full reason again.`],
    ['More', 'The More button adds the detail real pilots learn: rules, numbers and stories. You can always skip it.'],
    ['Why real radios sound like that', 'Aircraft radios use an old method called AM. If two people talk at once, everybody hears a squeal and knows that a message was lost. With newer methods, one call would vanish without anyone noticing.']] },
  { k: 'licence', g: 'Start here', n: 'Pilot licences', d: 'What you may fly, and how to earn more.', v: 19, secs: () => [
    ['How it works', 'You need a licence for each type of plane before you can buy one. The instructor stands beside the terminal at every airport.'],
    ['Training', 'The school lends you a plane. You pay the course fee once and can repeat a lesson as often as you like. Damage costs you nothing.'],
    ['The courses', Object.entries(COURSES).map(([k, c]) => `${c.t || TYPES[k][0]}: ${c.n}`).join('. ') + '.'],
    ['Real life', 'Pilots start with a private licence in a small plane. To be paid for flying they need a commercial licence. For each airliner they also need a type rating, with many hours in a simulator.']] },
  { k: 'isles', g: 'Start here', n: 'Opening new islands', d: 'How to get to the next island on the map.', v: 111, secs: () => [
    ['Look at the map', 'Open the tablet and tap Map. The yellow number is your next island. Green ones are open, and grey ones come later. You open them in order, from 1 to 9.'],
    ['Two things to do', 'Finish enough jobs and have enough money. The two bars beside the map show how far you are. When both are full, tap the yellow button to open the island.'],
    ['Every job counts', 'Contracts and career missions both count. You never lose a job you finished. Casual passengers and practice flights do not count.'],
    ['Faster', 'When people like your airline, islands need fewer jobs: 10% fewer at 60 stars, 20% fewer at 78 and 30% fewer at 92.'],
    ['Do not go too early', 'If you land on a closed island, you pay a fine. Jobs there only come after you open it.'],
    ['Across the ocean', `The six lands far away need something else: the ocean rating from the flight school. It costs ${fmt(COURSES.long.cost)} and opens all six at once. You also need a plane that can fly that far.`],
    ['Real life', 'Airlines cannot just fly anywhere either. They need permission for each country and a place to park at each airport, and they have to prove that they can do it safely.']] },
  { k: 'controls', g: 'Start here', n: 'What every control does', d: 'Flaps, gear, lights, throttle and the rest, and why real planes have them.', v: 61, html: () => `${UI.touch ? '<h3>The joystick</h3><p>Put your thumb down anywhere on the circle: that spot becomes the middle. How far you push sideways sets how far the plane leans, and letting go levels it. The middle is gentle and the edge is strong. Pull it down to climb and push it up to go down, like a real control stick. You can turn that around in Settings, and change the sensitivity and the size of the buttons there too. On a phone, More opens the other buttons.</p>' : ''}<table class="rec sm flt ctl">${CONTROLS().map(([n, k, t]) => `<tr><td><b>${n}</b><br><span>${esc(k)}</span></td><td>${esc(t)}</td></tr>`).join('')}</table>` },
  { k: 'dials', g: 'Start here', n: 'Reading the instruments', d: 'Speed, height, climb, heading and warnings.', v: 93, secs: s => [
    ['Speed, in knots', `One knot is 1.85 km/h. Your ${s.p.n} stalls at about ${kt(s.vs)} kt and can reach ${kt(s.vmax)} kt.`],
    ['Height', `Your screen shows the height above ${SET.sea ? 'the sea. Mountains can be closer than the number suggests' : 'the ground or water right below you, so it jumps when you fly over a hill'}. In Settings you can change between ground and sea, and between feet and metres. The autopilot, the flight plan and some jobs always count from the sea, and they say so.`],
    ['Real life', 'Pilots fly by the height above the sea, so that all planes in the air count from the same place. Close to the ground, a radio altimeter shows the real distance to the ground.'],
    ['Climb, in feet per minute', 'How fast you go up or down. Touch down at less than 700.'],
    ['Heading', 'The way the nose points: 000 is north, 090 east, 180 south, 270 west.'],
    ['Fuel', 'You get a warning at 20% and again at 10%. With an empty tank you become a glider.'],
    ['Red warnings', 'STALL means the wing has lost its lift: push the nose down and add power. GEAR UP means the wheels are not out and you are close to the ground.'],
    ['Reputation star', 'How much customers trust you. A higher number means better pay.']] },
  { k: 'takeoff', g: 'Flying', n: 'Takeoff', d: 'Flaps, full throttle, pull up at the right speed.', v: 62, drill: 'takeoff', secs: s => [
    ['How it works', 'A wing needs air rushing over it. The faster the air moves, the more lift you get. At takeoff speed the lift is stronger than the weight, and the plane flies.'],
    ['Before you roll', `Line up in the middle of the runway. ${s.p.noflap ? 'This plane has no flaps.' : 'Set flaps 1.'} A heavy load needs more runway.`],
    ['The whole runway', 'A bigger or fuller plane needs a longer run. Crews use only as much power as the runway asks for, to save the engines, so an airliner uses a large part of a long runway. Start at the beginning of the runway: the green arrows lead you there. If you start in the middle, there may not be enough left.'],
    ['Go', `Use full throttle and keep straight. In your ${s.p.n}, ${PULL()} gently at about ${kt(s.vr(1))} kt. Pilots call this rotating.`],
    ['Take off into the wind', 'The wing only feels the air. With wind blowing at you, air already moves over the wing before you roll, so you leave the ground sooner. Real airports choose the runway that faces the wind.'],
    ['Big planes lift the nose slowly', 'A small plane lifts its nose at once. A jumbo jet takes a few seconds, because so much weight has to swing round. Pull gently, hold it and wait.'],
    ['After takeoff', `When you are climbing, ${[s.p.fixed ? '' : 'raise the gear', s.p.noflap ? '' : 'set flaps 0'].filter(Boolean).join(', then ') || 'keep the nose steady'}. Do not climb too steeply, or you lose speed and stall.`],
    ['Real pilots', 'They call out V1, the last moment to stop safely, then "Rotate". After V1 they take off even if an engine fails.']] },
  { k: 'cruise', g: 'Flying', n: 'Cruising', d: 'Turn, hold your height and save fuel.', v: 67, drill: 'cruise', secs: s => [
    ['Turning', 'Lean the plane over and it turns. Keep under 40 degrees with passengers aboard. In a steep turn you need to pull up a little to stay level.'],
    ['Reading your bank angle', 'Bank on your panel shows how far you lean. 20 to 30 degrees is a normal turn. Airliners rarely go past 30. To roll out on time, start levelling the wings a little before you reach the new heading.'],
    ['Why steep turns are costly', 'In a turn the wing carries your weight and also pulls you round. At 60 degrees of bank it has to make twice the normal lift, and more lift means more drag. Watch the speed fall, and add power before a steep turn.'],
    ['Rudder in a turn', `When you roll, the rising wing drags a little and the nose swings the wrong way for a moment. ${UI.touch ? 'On touch screens this is corrected for you.' : 'A touch of rudder, Q or E, towards the turn keeps the ball in the turn dial centred.'}`],
    ['Why weight matters', `Your ${s.p.n} can weigh up to ${s.p.t < 10 ? s.p.t.toFixed(1) : Math.round(s.p.t)} tonnes. The heavier a plane is, the longer it needs to start turning, to stop turning, to speed up and to slow down. A Cessna leans into a turn in about 0.3 seconds. An An-225 needs almost 2.`],
    ['Flying a heavy plane', 'Start each turn early, and take the lean out before you reach the new heading. Give the engines time on the runway, because a full 747 needs far more room to take off than a small plane. Then make small movements and wait to see what they do.'],
    ['Holding your height', WIRE.has(s.p.i) ? `Your ${s.p.n} is flown by computers. Let go of the stick and they keep the path you chose. If you get too slow, they lower the nose before the wing stalls.` : `Your ${s.p.n} is trimmed for a speed. Let go of the stick and it holds its path while the speed stays the same. Slower, and the nose drops. Faster, and it rises.`],
    ['Power makes you climb', 'In most planes the throttle is also the height lever. Add power and the plane begins to climb by itself. Take some away and it settles into a descent. Set the power first, then use small touches of the stick.'],
    ['Rough air low down', 'Wind tumbles over hills and houses, so it is roughest near the ground. Rock with it and correct with small touches. If the plane moves around too much for you, turn on Gentle flying in Settings.'],
    ['Slow and fast', 'Rolling needs air over the wing tips. Close to the stall the plane leans slowly, so start turns earlier. At high speed it answers at once, so move the stick less.'],
    ['Too fast', 'Every plane has a highest speed. Past it the air hammers on the wings and the whole plane shakes. Close the throttle and raise the nose gently.'],
    ['Throttle', 'Full throttle burns a lot of fuel. About 65% is a good cruise setting. Flying at 60% of top speed instead of 95% takes you about a quarter further on the same tank.'],
    ['Filed height', 'Stay near the height in your flight plan. Control gives that height to you alone, so leaving it for long costs pay and reputation, and holding it earns a bonus.'],
    ['Mountains', 'Look ahead. If the ground is rising faster than you are, turn away early.'],
    ['Real pilots', 'Airliners cruise at about 35,000 ft, where the thin air has less drag. Planes going opposite ways use different heights to stay apart.']] },
  { k: 'landing', g: 'Flying', n: 'Landing', d: 'Line up, slow down, follow the lamps, touch down softly.', v: 65, drill: 'landing', secs: s => [
    ['Line up early', 'Start a few kilometres out, level with the runway line. Most bad landings begin with a rushed approach.'],
    ['Slow down', `Close the throttle partly${s.p.fixed ? '' : ', lower the gear'}${s.p.noflap ? '' : ', then set flaps 2'}. Aim for about ${kt(s.vs * 1.3)} kt in your ${s.p.n}.`],
    ['Plan the way down', s.jet ? `Your ${s.p.n} is smooth and heavy, so it keeps its speed for a long time. Close the throttle early. Flaps${s.p.fixed ? '' : ', wheels'}${s.p.sb ? ' and speedbrakes' : ''} are what really slow it down.` : 'A propeller with the engine idling is like a big round plate in the wind, so this plane slows down soon after you close the throttle. Airliners take much longer.'],
    ['Four lamps', 'They stand beside the runway and are called PAPI. Two white and two red means you are at the right height. All white is too high, all red is too low.'],
    ['Touch down', 'Just above the runway, close the throttle and raise the nose a little. This is the flare. The main wheels should touch first.'],
    ['Hold the nose up', 'After the main wheels touch, keep the stick back a little. The raised body catches the air like a sail and slows you down. Then the nose wheel drops with a thump, and you can brake.'],
    ['Springs and bounces', 'The wheels sit on springs. A soft touchdown just presses them in. Come down too fast and they throw the plane back up. If that happens, keep the nose where it is and let it settle, or go around.'],
    ['Ground effect', 'Within about half a wingspan of the ground the air cushions the wing, so the plane floats. If you come in too fast it floats a long way. Be patient and let the speed drop.'],
    ['Jet engines are slow to answer', 'A jet needs several seconds to build up power, because a heavy fan has to speed up. Keep some power on during the approach, so it is there if you must climb away.'],
    ['Stop', `Brake (${hint('B', 'hold the Brake button')}) and stay on the runway.`],
    ['Not right?', 'Use full throttle, climb away and try again. Real pilots do this too. It is called a go-around.']] },
  { k: 'flaps', g: 'Flying', n: 'Why flaps matter', d: 'Fly slowly without falling out of the sky.', v: 65, drill: 'flaps', secs: s => [
    ['The problem', 'A wing made for high speed is poor at low speed. But you want to land slowly, because a slow plane stops in less runway.'],
    ['The answer', 'Flaps slide out of the back of the wing and bend down. The wing gets bigger and more curved, so it makes more lift at the same speed.'],
    ['What you gain', s.p.noflap ? 'This plane has no flaps, so it must land fast.' : `Your ${s.p.n} stalls at about ${kt(s.vs)} kt with flaps 0, and at about ${kt(s.vs / Math.sqrt(1 + FLAP[2]))} kt with flaps 2.`],
    ['What it costs', 'Flaps also add drag. That helps you slow down and come down steeply, but it wastes fuel when you cruise.'],
    ['The plane rises', 'When flaps come out the wing suddenly lifts more, so the plane floats up for a few seconds. Push the stick forward a little. When they go in it sinks, so raise them one step at a time.'],
    ['When to use them', 'Flaps 1 for takeoff, 2 for landing, 0 for everything else.'],
    ['Real life', 'Listen for a whirring sound on an airliner before landing. That is the motor driving the flaps.']] },
  { k: 'wind', g: 'Flying', n: 'Crosswind landings', d: 'What to do when the wind blows from the side.', v: 65, drill: 'wind', secs: () => [
    ['Gentle hands', 'Use small movements and wait to see what they do. A plane answers late, so a big push followed by a big pull makes it bob up and down. Landing help in Settings softens the last few metres. Turn it off when you want the plane to follow you exactly.'],
    ['What the wind does', 'The air carries the plane along, like a river carries a boat. A wind from the left pushes you to the right, even when your nose points straight ahead.'],
    ['The crab', 'Turn the nose a little into the wind. Now the plane flies slightly sideways, like a crab, but its path over the ground is straight.'],
    ['Finding the angle', 'Watch the runway. If it slides to the left, turn a bit more to the left. When it stays still in front of you, hold that angle.'],
    ['Just before touchdown', `Turn the nose back in line with the runway${UI.touch ? ' with a gentle touch on the stick' : ' with the rudder, Q or E'}, so the wheels roll straight.`],
    ['If you land sideways', 'The tyres can only roll forwards. If the nose still points into the wind when they touch, they grip and kick the plane straight with a jolt. Airliners are built to survive that, but it is much smoother to straighten first.'],
    ['Rudder makes you lean', 'Swinging the nose with the rudder makes one wing move faster than the other. The faster wing lifts more, so the plane leans the same way. Hold it level with a little stick to the other side.'],
    ['On the ground too', 'A side wind pushes on the tail fin during takeoff and landing, and the nose slowly swings into the wind, like a weathervane. Steer gently against it.'],
    ['The windsock', 'The orange sock beside the runway points the way the wind is blowing. The straighter it stands out, the stronger the wind.'],
    ['Real life', 'Every airliner has a limit for side wind, often around 35 knots. Above it, the crew waits or picks another runway or airport.']] },
  { k: 'plan', g: 'Flying', n: 'Planning a flight', d: 'Cruising height, wind, ice, fuel and the backup airport.', v: 107, secs: s => [
    ['See your plan at a glance', `The picture at the top of the plan shows your flight from the side: up, along, down, and the dotted way to your backup. While you fly, the job box shows the plane moving from one airport to the other, what to do now and the time left. ${UI.touch ? 'Tap' : 'Click'} the box to see the whole plan with the fuel you will have when you land.`],
    ['Why pilots plan', 'Most of the hard decisions of a flight are easier at a desk than in the air. A plan makes sure you always have enough height, enough fuel and somewhere else to land.'],
    ['Wind and height', 'The wind is different at every height. A tailwind carries you along, so you arrive sooner and burn less. A headwind does the opposite. The plan shows both for your route.'],
    ['High or low', 'High up the air is thin, so there is less drag and cruising costs less fuel. But climbing costs extra. On a short trip you hardly cruise at all, so a low height wins. On a long trip a high one does.'],
    ['Rough air', 'Where layers of air slide over each other they tumble, like water over stones. The plane is safe, but it is hard work, and passengers want money back.'],
    ['Ice', `Tiny drops of water below freezing turn to ice when a wing hits them. Ice spoils the curve of the wing and adds weight, so you stall sooner. Jets heat their wings. ${s.jet ? `Your ${s.p.n} can do that, at the cost of some fuel.` : `Your ${s.p.n} cannot, so change height if ice builds up.`}`],
    ['Highest ground', 'Your height must clear the highest ground by at least 500 ft. Real rules ask for 1,000 ft, and 2,000 ft over mountains.'],
    ['The backup airport', 'Your destination can close while you are in the air because of fog, a storm or a blocked runway. Then you divert to the backup, or circle and wait if you have the fuel.'],
    ['Choosing a backup', 'A close one is cheap, because your passengers have only a short bus ride. But it often has the same weather. A far one has its own weather, but needs more fuel and costs more. Check that its runway is long enough.'],
    ['Fuel', 'You need enough for the trip, then on to the backup, plus a reserve. Airliners add 30 minutes of circling on top.'],
    ['Why high is cheaper', 'Thin air holds the plane back less, and the engines burn less in it too. A big plane at 6,000 ft uses over a quarter less fuel than one down low at the same speed. That is why airliners cruise so high.'],
    ['Thirsty and thrifty planes', `Range follows the real aircraft. An A350 or a Gulfstream crosses an ocean easily. Fighters, freighters and the SR-71 empty their tanks quickly, and in real life they often refuel in the air. Your ${s.p.n} ${s.p.heli ? 'is made for short trips' : `flies about ${Math.round(Ocean.range(s.p, s.own) / 1000)} km on a full tank`}. The plane shop shows it for every plane.`]] },
  { k: 'auto', g: 'Flying', n: 'The autopilot', d: 'Prepare it, select a heading and a height, or let it land the plane for you.', v: 106, drill: 'auto', secs: () => [
    ['What it is', 'The autopilot moves the controls to hold what you selected. It does not look outside, and it does not decide where to go. That is still your job.'],
    ['Preparation', 'Before a job it stays locked until four things are done: file the flight plan, walk round the plane and check all five parts, take the fuel in the plan, and test the autopilot on the ground.'],
    ['Why it is locked', 'An autopilot that is set wrongly will fly calmly into trouble. Real crews test it before every flight and set the first heading and height before they start to roll.'],
    ['The panel', `${hint('Press Z', 'Tap Autopilot')} to open it. Plus and minus change the heading in steps of 5 degrees and the height in steps of 100 ft. Hold the button to go faster.${UI.touch ? '' : ' Keys: comma and full stop for heading, [ and ] for height.'}`],
    ['Turning it on', 'It works above 300 ft. When you turn it on, it steers to your selections and handles the power for you.'],
    ['Heading or route', 'In heading mode it points the nose where you say, so a side wind still pushes you off line. In route mode it corrects for the wind, flies to your destination, lines up and hands over before landing.'],
    ['Land for me', 'Press Land for me while you fly. The blue button shows up when an airport that fits is near, and it is also in the autopilot panel. The autopilot asks the tower, lines up with the runway, puts the wheels and flaps down, glides to the ground and brakes. Without a destination it takes the nearest airport that fits. If the runway is not free or the plane is not in line, it climbs away and tries again.'],
    ['Where it works', 'It needs a landing beacon, so it lands at the big airports, not on small strips or on water. The runway must be long enough for your plane. Helicopters and seaplanes land by hand. When it cannot do it, it tells you why.'],
    ['Why real pilots use it', 'Airliners can land by themselves in thick fog, when the crew cannot see the runway. In good weather pilots mostly land by hand to stay in practice, and they always keep their hands near the controls.'],
    ['Taking over', 'Move the stick and you have control. It also lets go when something breaks.'],
    ['Real life', 'Airline crews say the new height out loud and point at the panel, so both pilots agree. Most mistakes come from selecting one thing and thinking another.']] },
  { k: 'ocean', g: 'Flying', n: 'Long flights', d: 'Crossing the ocean to the Halfway Isles, Meridia, the Albany Coast, Boreal Reach, the Amber Desert and Emerald River.', v: 77, drill: 'ocean', secs: s => [
    ['Where', 'Everything is on one map, to scale. The Halfway Isles are about 50 km east of the home islands. Meridia, the mainland, is about 100 km away: 10 to 15 minutes in an airliner, and nothing but water on the way. The Albany Coast, the second mainland, is just as far to the west, but there is no island to stop at.'],
    ['Range', `Range is how far a full tank takes you. Your ${s.p.n} can cross about ${Math.round(Ocean.range(s.p, s.own) / 1000)} km with some to spare. Fuel tank upgrades add more.`],
    ['Fuel first', 'There is nowhere to land on open water. Fill the tank before every crossing. If your range is short, stop at Halfway Field and refuel.'],
    ['The autopilot', 'In route mode it flies to your next airport or map marker at the height you selected, and hands over in line with the runway. You land. It must be prepared before takeoff.'],
    ['Faster time', `While the autopilot cruises, time can run 4 or 8 times faster. ${hint('Press C', 'Tap Time')} to change it. Fuel, deadlines and the sun run faster too.`],
    ['Real life', 'Airline pilots use the autopilot for most of a flight. A twin-engine airliner needs a special approval called ETOPS to fly far from any airport, in case one engine stops.']] },
  { k: 'arctic', g: 'Flying', n: 'The Arctic', d: 'Flying on ice, in snow and under the northern lights.', v: 74, secs: () => [
    ['Where', 'Boreal Reach lies about 80 km north of the home islands. You need the ocean rating. It has an international airport, a regional airport, a small field on the ice cap, and a camp with a snow runway that you can buy.'],
    ['Ice on the runway', 'Tyres grip much less on ice, so the brakes do about half of their usual work. Touch down slowly and near the start of the runway, brake early and gently, and use reverse thrust if your plane has it.'],
    ['Steering on ice', 'The plane keeps sliding the way it was going. Turn only when you are slow.'],
    ['Blizzards', 'Rain falls as a blizzard here. You see less than a kilometre, and the wind is strong. The landing needles show the way. If you do not see the runway at 200 feet, go around.'],
    ['Northern lights', 'On a clear night green and purple light moves across the sky. Tiny pieces from the sun hit the air about 100 km up and make it glow. Oxygen gives green, and nitrogen gives purple.'],
    ['Real life', 'Airports in the far north have friction cars that measure how slippery the runway is. Crews get the number on the radio before they land.']] },
  { k: 'desert', g: 'Flying', n: 'The desert', d: 'Hot air, sandstorms and a canyon to fly through.', v: 76, secs: () => [
    ['Where', 'The Amber Desert lies about 95 km south-east of the home islands. You need the ocean rating. It has an international airport, a regional airport, a small field on the edge of the canyon, and a sand strip that you can buy.'],
    ['Hot and high', 'At noon it is 45 degrees. Hot air is thin: the wings lift less and the engines push less. The takeoff run gets longer, most of all at Canyon Rim Airfield, which is also high up. Leave early in the morning or in the evening, or take less fuel.'],
    ['The canyon', 'It is about 13 km long and cuts through the plateau in the north. The floor is wide enough for a small plane that flies slowly. Know where you can climb out before you fly in.'],
    ['Sandstorms', 'Rain does not reach the ground here, but it brings storms full of sand. You see less than a kilometre. The dust is lower than you think, so climb above it and wait, or use the landing needles.'],
    ['Bumpy afternoons', 'The sun heats the ground, and warm air rises in columns called thermals. Glider pilots love them. In an airliner they feel like potholes.'],
    ['Real life', 'On very hot days airlines sometimes leave people or bags behind, or wait for the evening. In June 2017 Phoenix in Arizona reached about 48 degrees, and dozens of flights of smaller jets were cancelled.']] },
  { k: 'airports', g: 'Flying', n: 'Every airport is different', d: 'Learn to recognise each airport by its buildings.', v: 82, secs: () => [
    ['Terminals', 'Every airport has its own terminal. Whale International looks like a whale, Highmoor is a castle, Halfway Field is an ocean liner, and Goldplain is a red barn. A pilot who knows the building knows the airport.'],
    ['Towers', 'The controllers sit high up to see every plane on the ground. The tallest towers stand at the busiest airports.'],
    ['Landmarks', `Look for the big landmark beside the runway. ${AIRPORTS.filter(a => Mark.M[a.c] && !a.strip).map(a => a.n + ': ' + Mark.M[a.c].n).join('. ')}.`],
    ['Small fields', `Every strip has its own story too. ${AIRPORTS.filter(a => a.strip).map(a => a.n + ': ' + Mark.M[a.c].n).join('. ')}.`],
    ['Runway numbers', 'The big number at the end of a runway is its direction, without the last digit. Runway 09 points to 90 degrees, which is east. From the other end the same runway is 27.'],
    ['Crossing runways', 'Some airports have a second, shorter runway that crosses the first. When the wind blows hard from the side, pick the one that points into the wind. It is about 750 metres long, so leave it to small and medium planes.'],
    ['A taxiway to the end', 'At busy airports a long taxiway runs all the way to the start of the runway. You use the whole runway without turning round on it. Follow the green arrows as always.'],
    ['Same places inside', 'Both gates, the fuel pump, the flight school and the hangar with the plane shop are at every airport.'],
    ['Real life', 'Real airports tell you where you are too. Denver has a roof of white tents that look like snowy mountains, and in Bali the airport has temple gates.']] },
  { k: 'jungle', g: 'Flying', n: 'The jungle', d: 'Dirt strips, mud and a river for seaplanes.', v: 78, secs: () => [
    ['Where', 'Emerald River lies about 90 km south-west of the home islands. You need the ocean rating. It has an international airport, a regional airport, a small airfield, a lagoon for seaplanes, and two dirt strips that you can buy.'],
    ['Short dirt strips', 'Tall trees stand around River Camp and Temple Hill. Come in slowly with full flaps, touch down at the very start, and only bring a light plane.'],
    ['Mud', 'After heavy rain a dirt strip turns to mud. Mud holds the wheels back, so the takeoff gets longer. Wait two minutes after the rain, take less fuel, or buy the strip and pave it.'],
    ['Afternoon rain', 'A heavy shower comes almost every day between 14:00 and 16:30. Hot wet air rises all morning and falls as rain later. Plan your landing before it, or wait it out.'],
    ['The river', 'It runs from the mountains to the sea and is wide enough for a seaplane. Look for a straight part, and keep the wheels up.'],
    ['Real life', 'In the rainforest a small plane often replaces the road. It brings doctors, medicine and school books, and a pilot may fly over the strip first to chase animals away.']] },
  { k: 'water', g: 'Flying', n: 'Seaplanes and water', d: 'Landing between the buoys.', v: 17, drill: 'water', secs: () => [
    ['Which planes', `Only seaplanes can land on water: ${PLANES.filter(p => p.sea).map(p => p.n).join(', ')}. Any other plane can float after a gentle landing, but it cannot take off again and the repairs cost a lot.`],
    ['Gear up', 'Keep the wheels up when you land on water. A wheel that digs in can flip the plane.'],
    ['Landing', 'Come in flatter than on a runway, with little sink. Follow the line of buoys.'],
    ['On the water', 'There are no brakes. Close the throttle and let the water slow you.']] },
  { k: 'weather', g: 'Flying', n: 'Weather and night', d: 'Side winds, fog, storms, ice and darkness.', v: 59, secs: () => [
    ['Side wind', `Wind from the side pushes you off the runway line. Point the nose a little into the wind, then straighten just before you touch down${UI.touch ? '' : ' with Q or E'}. The crosswind chapter has a practice flight.`],
    ['Fog and rain', 'You see the runway late. In fog, rain and darkness two pink needles appear when you fly towards a runway. They have their own chapter: Landing in fog.'],
    ['Storms', 'Strong gusts throw the plane around. Fly a little faster than usual.'],
    ['Cold and damp', 'Frost on the wings and ice in the engine are more likely on icy islands and in rain. The pre-flight check finds both.'],
    ['Night', 'Turn on your lights. Lit flights earn a bonus and dark ones a fine.']] },
  { k: 'needles', g: 'Flying', n: 'Landing in fog', d: 'Two needles show the way when you see nothing.', v: 59, drill: 'needles', secs: () => [
    ['Why you need them', 'In thick fog you see only about a kilometre. At landing speed that is a few seconds. So the airport sends out two radio beams, and the plane shows them as two pink needles. Pilots call it the instrument landing system, or ILS.'],
    ['The upright needle', 'It shows where the line of the runway is. If it stands to the left, the runway line is to your left: turn a little that way. Make small turns of a few degrees and wait. The needle moves slowly far away and quickly when you are near.'],
    ['The flat needle', 'It shows the right path down. If it is above the middle, you are too low: go down less. If it is below, you are too high: go down a little faster, with less throttle.'],
    ['The cross in the middle', 'When both needles cross in the circle they turn green. Then you only have to keep it like that, all the way to the runway.'],
    ['Minimums', 'At 200 ft the voice says Minimums (an Airbus says Minimum). Now look up. If you can see the runway lights, land. If you cannot, use full throttle, climb away and try again. Real pilots do exactly this, and nobody calls it a mistake.'],
    ['In this game', 'The needles come by themselves in fog, rain and at night. In Settings you can also have them in clear weather. A landing in thick fog pays 10% extra.']] },
  { k: 'bumps', g: 'Flying', n: 'Bumpy air and seatbelts', d: 'Why the air shakes, and how to keep people safe.', v: 59, secs: () => [
    ['Why air is bumpy', 'Air flows like water in a river. Where fast air rubs against slow air, or flows over mountains, it makes whirls. A plane that flies through them is pushed up and down.'],
    ['Can it break the plane?', 'Hardly ever. Wings are built and tested for much more than this. People get hurt because they are not strapped in, and that is what the sign is for.'],
    ['What to do', `Another pilot warns you on the radio a few seconds before. ${UI.touch ? 'Tap Seatbelt sign' : 'Press I for the seatbelt sign'}. With passengers on board, a sign that comes too late means spilled drinks and less patience.`],
    ['Slower is softer', 'Fly slower and the bumps get weaker, but stay well above stall speed. Climbing or descending 500 ft usually takes you out of the rough air sooner. Real pilots do both.'],
    ['Do not fight it', 'Hold the nose roughly level and let the plane move. Pulling at every bump makes it worse.']] },
  { k: 'push', g: 'Flying', n: 'Ground crew and pushback', d: 'Hand signals at the gate and the tug that pushes you out.', v: 59, secs: () => [
    ['The marshaller', 'The person in the yellow vest with two orange sticks shows you the way to the gate. You sit high up and cannot see your own wheels, so they look for you.'],
    ['The signals', 'Both sticks waving towards the chest: come straight on. One arm held out and the other waving: turn to the side of the arm held out. Arms crossed above the head: stop.'],
    ['Pushback', `When you stand with the nose to the terminal, ${UI.touch ? 'tap Ask for pushback' : 'press I to ask for pushback'}. The yellow tug pushes you back and turns you, so that you can taxi forward. It is free.`],
    ['Why not drive backwards?', 'Most planes have no engine on the wheels. Reverse thrust could do it, but it blows stones and dust at people and into the engines. So airports use a tug.'],
    ['All clear', 'At the end the ground crew walks to the side and waves. Pilots wait for that wave, because then they know nobody is standing near the plane.']] },
  { k: 'cars', g: 'Flying', n: 'Suitcase train, fuel tanker and tug', d: 'The vehicles that get a big plane ready.', v: 116, secs: () => [
    ['Only for big planes', 'The suitcase train and the tanker come to airliners and freighters, from the ERJ-145 and the ATR 72 up. Light planes, private jets, fighters, flying boats and helicopters are loaded by hand and filled at the red pump. In real life a Cessna also gets its few bags from the pilot.'],
    ['Loading', `When a job has something to load, ${hint('press 1 for', 'tap')} Load for me. The little train picks everything up at the orange pad and drives to your plane. If the cargo door is high up, a belt loader lifts everything in. It is free, and unloading works the same way.`],
    ['All at once', `Park a big plane inside the yellow gate box first. Then ${hint('press 3 for', 'tap')} All at once: the suitcases, the passengers and the fuel come at the same time. You can also start them one by one, in any order. The job box shows how far each one is. Airlines do this too, because a plane only earns money when it flies.`],
    ['Who uses which side?', 'Passengers get in on the left side, near the nose. Suitcases go in on the right side. So the two never get in each other\'s way.'],
    ['Every time, by itself', 'Open Settings and turn on: Ground crew loads big planes by itself. The suitcases then come as soon as you stand at the gate. It unloads cargo too. Small planes you still load by hand.'],
    ['Do it yourself', `You can still carry things: ${hint('press F', 'tap Pick up item')} beside them. Just do not call the crew.`],
    ['The fuel tanker', `${hint('Press 2 for the', 'Tap')} Fuel tanker and it drives to your wing. The button shows the price for a full tank, the same as at the red pump. ${hint('Press 2', 'Tap the button')} again to stop early. Less fuel makes the plane lighter, but you need enough for the trip.`],
    ['Why under the wing?', 'Most planes keep their fuel inside the wings. The weight sits where the lift is made, so the wings bend less.'],
    ['Stay still', 'Do not move while they work. If the plane moves, they stop and drive away. Real ground crews put blocks in front of the wheels for the same reason.'],
    ['The pushback tug', `The yellow tug pushes you away from the gate. Stand with the nose to the terminal and ${hint('press I for', 'tap')} Ask for pushback. It waits until the suitcases, passengers and fuel are done.`],
    ['When they cannot come', 'The crew only drives on the apron, the big paved area in front of the terminal. At water airports, and when your plane stands in a tight spot, you load by hand and fill up at the pump.']] },
  { k: 'tower', g: 'Flying', n: 'Talking to the tower', d: 'Ask before you taxi, take off and land.', v: 61, secs: () => [
    ['What the tower does', 'People in the control tower see every plane at the airport. They decide who moves next, so that two planes never use the same runway.'],
    ['How to ask', `Look for the button with the orange dot at the top of the screen${hint(' (or press O)', '')}. It always offers the next call: Ask to taxi, Ask to take off or Ask to land. The land button appears about 5 km from an airport.`],
    ['What they may answer', 'Cleared means go. Hold position means stop and wait, because someone is landing or still on the runway. Number two means keep flying, another plane is before you. Go around means climb away and try again. Tap Why? to hear the reason, or the cross to close the message. If you close what another crew says, the others stay quiet for five minutes.'],
    ['The green arrows', 'After the answer, green arrows on the ground lead to the red line in front of the runway. Stop there and ask to take off. When the line turns green, the arrows show where your takeoff run begins. After landing they lead to your stand. You can turn them off in Settings.'],
    ['If you do not ask', 'The first time each day you only get a warning. After that, entering a runway without clearance costs half a point of reputation, and 1.5 if another plane was using it. A flight to another airport with every clearance earns 1 reputation.'],
    ['Mayday', 'If something breaks in flight, the button says Call Mayday. The tower then clears the runway for you at once and sends the other planes away.'],
    ['Helicopters and practice', 'Helicopters and practice flights do not need the tower. You can also turn tower talk off in Settings.']] },
  { k: 'voice', g: 'Flying', n: 'The cockpit voice', d: 'Airbus and Boeing voices, and what they mean.', v: 105, secs: () => [
    ['Why planes talk', 'Close to the ground a pilot looks outside, not at the dials. So the plane reads its height aloud. If the sound effects are off, the words show on the screen instead.'],
    ['Airbus or Boeing?', 'Each maker has its own voice and words. An Airbus says retard just above the runway. That is the real Airbus word, and here it means slow down: pull the throttle to idle. It repeats until you do. A Boeing only reads the heights. Close to a stall an Airbus says stall and chirps like a cricket, a Boeing rattles the control column, and a small plane sounds a horn. When the autopilot goes off, an Airbus plays a short trumpet call and a Boeing a siren. In this game all other planes use the Boeing voice.'],
    ['Going up', 'V one means there is no longer enough runway to stop, so you continue. Then the copilot speaks. Rotate means you are fast enough: pull back gently. Positive climb means the plane is really climbing. Only then do the wheels go up.'],
    ['Coming down', 'Airliners start at two thousand five hundred feet. Then you hear one thousand, five hundred, one hundred, fifty, forty, thirty, twenty, ten. They count the height above the ground, in feet or metres as you chose in Settings. The rhythm tells you how fast you sink. If the numbers come quickly, raise the nose a little. In fog you also hear approaching minimums, or hundred above in an Airbus: get ready to decide.'],
    ['Warnings', 'Sink rate: you go down too fast for this height. Too low, gear: the wheels are still up. Bank angle: an airliner leans too far. Stall: nose down and add power. Pull up: do it at once and ask later. The real system is called GPWS, and it has saved thousands of people.'],
    ['When it is quiet', 'With a dead generator the voice stops too, so watch your own height. You can turn it off in Settings.']] },
  { k: 'lively', g: 'Flying', n: 'Bending wings and white trails', d: 'What the shapes in the air tell you.', v: 106, secs: () => [
    ['Wings bend', 'In the air the wings carry the whole plane, so they bend up. In a steep turn or a gust they carry more and bend further. On the ground they hang down again. Long thin wings bend the most: the tips of a big airliner rise about 1 to 2 metres after takeoff, those of a 737 about half a metre, and a small plane hardly bends at all. They are built to do that, because something stiff would crack.'],
    ['Trails high up', 'Burnt fuel makes water vapour. High up it is so cold that the vapour freezes into a white line behind each engine. In this game that starts at about 4,000 ft. In the real world it is usually above 26,000 ft.'],
    ['Threads from the wing tips', 'Air slips around the end of the wing from below to above and spins like a small tornado. Pull hard, or fly in damp air, and the pressure inside drops so much that you can see it.'],
    ['Smoke from the tyres', 'In the air the wheels stand still. When they touch the runway they must spin up in a moment, and a little rubber burns away. A gentle landing makes less smoke.']] },
  { k: 'wreck', g: 'When things go wrong', n: 'Collisions and lost parts', d: 'Flying home with half a wing.', v: 50, secs: () => [
    ['What can break', 'Hit another plane or a building and a real part comes off: a wing tip, half a wing, the tail fin or half the tailplane. The nose can be smashed and the body torn open. Nose first into another plane at high speed is the end.'],
    ['Why it can still fly', 'Wings make lift in proportion to their size and to speed times speed. With less wing, more speed can make up for it. That is why every damaged plane should fly faster than normal, also when it lands.'],
    ['Half a wing gone', 'The healthy side lifts more, so the plane rolls towards the damage. Hold about half stick to the other side all the time. If you get slow, the stick runs out and the plane rolls over.'],
    ['Getting home', 'The panel tells you what broke and what to do. Call Mayday, take wide turns, and land on the longest runway. Mechanics repair the plane where it stops, and you pay. If you cannot hold it, jump out.'],
    ['The other plane', 'It may lose a wing tip and fly on, or go down. The people on board always get out by parachute. Every collision costs 2 reputation, so look around and listen to the tower.']] },
  { k: 'home', g: 'For fun', n: 'Your own house', d: 'Buy a house on any island and decorate it.', v: 54, secs: () => [
    ['Finding a house', 'Every island has one plot, and a road leads to it. Open Shop on the tablet and tap Houses to see the prices, set a marker or take a taxi. On the map, look for the little house.'],
    ['Decorating', 'Stand in the house or the garden and choose Decorate. You can change the walls, the roof, the furniture, the garden and more. What you have paid for stays yours, so you can switch back for free.'],
    ['Sleeping', 'Stand beside the bed to sleep until morning. A new day begins, so the daily bills are paid as well.'],
    ['Getting back', 'The post box by the road is the taxi stop. A taxi brings you back to your plane if it is on the same island.']] },
  { k: 'emerg', g: 'When things go wrong', n: 'Volcano and hurricane', d: 'Disasters that happen by themselves, and how you can help.', v: 55, secs: () => [
    ['When it happens', 'Every few minutes the volcano erupts or a hurricane forms over the sea. A siren tells you. Open More on the tablet and tap Emergencies. A borrowed rescue plane is waiting. Helping during a real emergency pays extra. You can also practise at any time.'],
    ['Evacuation', 'People run to your plane while rocks fall around you. Every person counts, but the longer you wait, the closer the rocks land. You decide when to go. Then fly around or below the dark clouds and land at Ashfield.'],
    ['Why ash is dangerous', 'Volcanic ash is powdered rock. It melts inside a hot engine and sticks to the blades, so the engine loses power. In 1982 a Boeing 747 lost all four engines that way. The crew glided out of the cloud and started them again.'],
    ['Into the hurricane', 'The wind runs in a circle around the eye and is strongest in the wall of cloud beside it. It pushes you sideways, so turn the nose into the wind and look at the marker. Hold your height with small, calm movements. Inside the eye it is suddenly quiet.'],
    ['Real life', 'Real crews fly into hurricanes in a Hercules and drop probes on small parachutes. The probes radio back the wind, the pressure and the temperature, and that makes the forecast much better.']] },
  { k: 'dares', g: 'Flying', n: 'Landing challenges', d: 'Thirteen tricky landings with stars and points.', v: 59, secs: () => [
    ['How they work', 'Open Fly on the tablet and tap Landing challenges. You start in the air with a borrowed plane, a few kilometres from the runway. Land in the orange box and stop. You can try as often as you like, and nothing you break costs money.'],
    ['Points', 'You can get 100 points: 40 for touching down near the middle of the box, 30 for a soft touch, 20 for the middle line and 10 for an undamaged plane. A safe landing is one star, 55 points are two stars and 80 points are three.'],
    ['How to hit the box', 'Your landing point is the spot that does not move up or down in the window. If the box moves up, you will land short, so add a little power. If it moves down, you will fly past it, so take some power away.'],
    ['New ones', 'More stars open harder challenges, with ice, ash, storms and a broken wing. Every new star also pays a little money.'],
    ['Real life', 'Pilots call this a spot landing, and flying clubs hold competitions in it. Test pilots and bush pilots train it for years.']] },
  { k: 'sizes', g: 'Running the airline', n: 'Airports, big and small', d: 'From a farm strip to an international airport, and a runway of your own.', v: 72, secs: () => [
    ['Sizes', 'Every airport has a size: private strip, small airfield, regional, city, international or mega hub. The Map page shows it with the runway length. Bigger airports charge more for landing.'],
    ['The mega hub', 'Queensgate International, on the Albany Coast, is as big as Heathrow in London: two long runways, three terminals and a tower 87 metres high. The airlines mostly use the far runway, so the tower gives you the one beside Terminal 1. There are more jobs on the board, but landing costs twice as much.'],
    ['Two runways', 'If you land on the far runway, follow the green arrows home. They cross between the runways and then the first runway. Real pilots need permission for every runway they cross. At an airport this big, the taxi can take longer than a short flight.'],
    ['Private strips', `A strip belongs to somebody, often a farmer. It has soft ground, a narrow runway and no tower. Look and listen, then go when it is clear. Only planes up to ${Strip.max({ strip: 1, i: -1 })} tonnes fit. A heavier one leaves ruts, and you pay to repair them.`],
    ['Landing on a short strip', 'Fly slowly with full flaps and aim for the very start of the runway. Metres behind you are no use. Real bush pilots say the same.'],
    ['Your own strip', 'Talk to the owner beside the barn, or open Shop on the tablet and tap My own runway. You get free landings, room for two more planes and rent from visitors. Later you can add lights and pave the runway.'],
    ['Real life', 'The United States alone has thousands of private runways. Most are grass, and many belong to farms.']] },
  { k: 'crew', g: 'Running the airline', n: 'Hired pilots', d: 'Let your spare planes earn money.', v: 66, secs: () => [
    ['What they do', 'A hired pilot flies one of the planes you are not using, back and forth between two airports. They fly while you play, and the money comes in after every flight.'],
    ['How to start', 'Open Airline on the tablet and tap Pilots. Hire someone, choose a spare plane and a route, and press Start flying. Every hub level has room for one pilot, up to twelve in all. Routes start at one of your hubs.'],
    ['Easy jobs', 'On the dispatch board you can give an easy contract to a pilot who has the right plane. You get a bit more than half of the pay without flying it. Big jobs, such as royal flights, medical runs and heavy freight, are only for you.'],
    ['Stars', 'More stars cost more, but the pilot earns a little more, wears the plane less and has fewer small accidents.'],
    ['Maintenance', 'Every flight wears the plane. When it needs a check, the pilot stops and waits until you pay for the service.'],
    ['Look up', 'When you are on one of their islands you can see your own plane come and go, in your own colours. If you want to fly it yourself, choose it in the hangar and the pilot gives it back.']] },
  { k: 'hubs', g: 'Running the airline', n: 'Hubs', d: 'Bases on the islands for more planes and pilots.', v: 66, secs: () => [
    ['Why you need them', 'Planes need somewhere to stand. Your first base has room for five planes and one pilot. When it is full, you cannot buy another plane until you build more space.'],
    ['Building', 'Open Airline on the tablet and tap Hubs. You can build on every island you have a licence for, and extend each base twice. Every level brings three parking spaces and room for one more pilot. The price grows with your airline.'],
    ['What a base saves you', 'Level 1 halves the landing and parking fees on that island. Level 2 makes fuel there 20% cheaper. Level 3 makes maintenance there 25% cheaper.'],
    ['Where to build', 'Choose an island you visit often, because the savings only count there. Bases on several islands also give your pilots more routes.'],
    ['Rent', 'Every level after the first adds a small rent to your daily bills.'],
    ['Real life', 'Airlines work the same way. Singapore Airlines has its hub in Singapore and Delta has its biggest one in Atlanta. Crews, mechanics and spare planes wait where most flights meet.']] },
  { k: 'ride', g: 'Running the airline', n: 'Flying as a passenger', d: 'Let another crew fly you to the next island.', v: 51, secs: () => [
    ['Buy a seat', `Walk or drive to a parked plane on the far side of the runway and choose Fly as a passenger. A round trip over the island costs $30. A ticket to another airport costs more the further it is.`],
    ['On board', `You get a window seat. Look around, stand up and walk through the cabin, or switch to the outside view${hint(' (U)', '')}. The Time button makes the taxi and the cruise go faster${hint(' (C)', '')}.`],
    ['When you land', 'Wait until the plane stands still, then leave. A ferry pilot has brought your own plane to the same airport, so you can go on from there.'],
    ['Why planes wait', 'Your crew also needs a clearance. If the runway is busy it holds, and if somebody is still on it before landing it goes around. That is normal and safe.']] },
  { k: 'traffic', g: 'Flying', n: 'Other planes', d: 'How to share an airport with other airlines.', v: 48, secs: () => [
    ['Who they are', 'Other airlines fly between the islands all day. They park on the far side of the runway, taxi out, take off, land and taxi in again. High above you, airliners cross the sky and leave white trails.'],
    ['One at a time', 'Only one plane may use a runway at once. The others wait at the edge for a gap, and for you. If you stop on the runway, the plane behind you cannot land and has to go around.'],
    ['Going around', 'A go-around means adding full power, climbing away and trying again. It is a normal and safe choice, not a mistake. Look along the approach before you enter a runway.'],
    ['White trails', 'Jet engines blow out water vapour. High up it is so cold that the vapour freezes into ice crystals at once, and makes a thin cloud behind the plane.'],
    ['Keep your distance', 'Planes are fragile and fast. Touching another one on the ground costs money and reputation, and in the air it can bring you down. If two planes meet head on, both turn right.']] },
  { k: 'drive', g: 'Running the airline', n: 'Cars, roads and sights', d: 'Drive anywhere, and find the landmarks on every island.', v: 69, secs: () => [
    ['Borrow a car', 'Five cars stand beside the hangar at every airport. Walk up to one and get in. They are free, and you can leave them anywhere.'],
    ['Driving', UI.touch ? 'Turn the steering wheel with your left thumb. It springs back when you let go. Hold the Gas pedal to go. Hold Brake to stop, and keep holding it to reverse. The Horn button is where Jump was.' : 'W goes, S brakes and then reverses, A and D steer. Space is the handbrake, for sliding round corners. F is the horn.'],
    ['The driver\'s seat', `${UI.touch ? 'Tap Inside view' : 'Press C'} to sit behind the wheel, and again to look from outside. The left clock shows your speed and the right one how fast the engine turns. Drag to look around the car.`],
    ['Lights', `${UI.touch ? 'Tap the Lights button' : 'Press L'} for lights on, high beam and off. High beam reaches about twice as far, but it dazzles others, so drivers dip it when somebody comes the other way. Your lights come on by themselves when you get in at night.`],
    ['Which car', 'The sports car is the fastest on roads and poor on grass. The buggy and the pickup are happy anywhere. The bus is slow, but it is a bus.'],
    ['Why cars slide', 'A tyre can only grip so hard. Ask it to turn and brake at the same time and there is not enough for both. Planes landing on a wet runway have the same problem.'],
    ['Roads', 'Every airport on an island is joined by road, with bridges over the water. Cars cannot swim: drive into the sea and you start again on the road.'],
    ['Sights', 'Stars on the map are places to find on every island. The first visit pays, and all of them on one island pay extra. The Sights page, under Explore on the tablet, keeps their stories.'],
    ['Far from a car?', 'Open the tablet, then Explore, and tap Get a car. If you bought your own, that one comes.']] },
  { k: 'gigs', g: 'Running the airline', n: 'Jobs by car', d: 'Parcels, passengers, hot food and road races between flights.', v: 37, secs: () => [
    ['Where to find them', `Open the tablet${UI.touch ? '' : ' with T'}, then Explore, and tap Jobs by car. They need no licence and no fuel, so they help when money is short after a bad flight.`],
    ['Parcels', 'Visit three addresses in order. Stop beside each customer, inside the ring of light. The less time you use, the bigger the tip.'],
    ['Taxi rides', 'Your passenger gives you stars. Hard braking, sliding round bends and jumping over hills all cost half a star. Brake early and gently, exactly as you would with a cabin full of people.'],
    ['Hot food', 'One long trip against a short clock. Take a fast car and stay on the road.'],
    ['Time trials', 'Every island has one timed route through gates. The clock starts at the first gate. Each medal pays once, and your best time is kept.'],
    ['Traffic', 'Other cars slow down for you, but they need room to stop. Drive on the right. A bus is heavier than you are.'],
    ['People', 'Walk up to somebody on the pavement and say hello. They know where the sights are.']] },
  { k: 'xmas', g: 'Running the airline', n: 'The Christmas event', d: 'Snow, lights, presents and a sleigh in the sky.', v: 44, secs: () => [
    ['When it runs', 'From 15 December to 6 January, by the clock of your device. In the settings you can switch it on all year, or off. The snow is only for the eyes: your brakes and runways work as always.'],
    ['Your present', `A big tree stands beside every terminal. Walk up to it and ${UI.touch ? 'tap Open your present' : 'press E'}. There is a new present every day, and the best one comes on 24 and 25 December.`],
    ['Christmas jobs', 'The dispatch board always holds one. Santa\'s helper is a load of presents for another island. For Presents from the sky you fly through five rings, and a present floats down on a parachute at each one.'],
    ['Find the sleigh', 'Santa circles the airport about 600 ft above the ground, with gold sparks behind the sleigh. Fly close beside it and Santa throws you a present, once a day.'],
    ['Real life', 'Every Christmas Eve, a real military radar centre in North America follows Santa for children who call and ask where the sleigh is. It began in 1955, when a child called the wrong number and reached an air defence colonel.']] },
  { k: 'saving', g: 'Start here', n: 'Saving your game', d: 'The Save button, save codes and older saves.', v: 84, secs: () => [
    ['It saves by itself', 'The game saves every 5 seconds, when you leave it, and when you switch to another app, also in the air and in the middle of a job. Press Continue on the main menu to go on where you were. The Save button does it right now, and says when it is safe to close the game. Practice flights and rides as a passenger are not kept, but your airline is.'],
    ...(RISK ? [['Safari forgets', 'On an iPhone or iPad, Safari can throw the save away when you close Safari completely or restart the device. Reloading the page is fine. So copy a save code each time you stop playing: Menu, then Save, then Copy save code. Paste it into Notes.']] : [['Moving to another device', 'A save stays in the browser where you made it. To play on somewhere else, copy a save code: Menu, then Save, then Copy save code. Load it there with Save slots and codes.']]),
    ['A code is like a photo', 'It is a short text that starts with S. Codes from every older version still work. It holds the moment you copied it. What you earn afterwards is not in it, so always use the newest one. Before you load a code, the game shows its date, cash and planes, and warns you if the save on the device is newer.'],
    ['Older saves', 'Choose Save slots and codes on the main menu, then Older saves. The game keeps up to three older saves of each airline on this device, so you can go back after a mistake.']] },
  { k: 'badges', g: 'Running the airline', n: 'Badges, photos and replays', d: 'Long-term goals, a camera you can fly around your plane, and your last landing again.', v: 39, secs: () => [
    ['Badges', `There are ${BADGES.length}, for flying, for your airline and for exploring. Each pays a bonus once. The Badges page, under Explore on the tablet, shows how far you are.`],
    ['Gentle landings', 'Feather touch wants ten landings in a row without any damage. One bump starts the count again, so take the safe approach every time.'],
    ['Landing replay', 'After every landing, open Fly on the tablet and tap Last landing. It shows how fast you came down, where you touched and one thing to try next time. Pilots call the last pull before touchdown the flare.'],
    ['Photo mode', `Open Explore on the tablet, in the air or on the ground. The world stops, so your flight is safe while you look around.`],
    ['A good photo', 'Move the time to early morning or evening for warm light and long shadows. A narrow lens from far away makes a plane look big. A wide lens close up makes it look fast.']] },
  { k: 'slow', g: 'Flying', n: 'Brakes, speedbrakes and reverse thrust', d: 'How a plane slows down, and which planes have what.', v: 41, secs: s => [
    ['Wheel brakes', `${UI.touch ? 'Hold the Brake button' : 'Hold B'} on the runway. A short squeeze slows you gently, and a long one brakes hard. Real pilots let the plane roll first and brake only as much as the runway needs, because passengers feel every jolt.`],
    ['Speedbrakes in the air', 'Panels open into the wind. They add drag, so you can come down steeply without speeding up. Gliding jets are so smooth that lowering the nose alone only makes them faster.'],
    ['On the ground', 'The same panels rise by themselves after you touch down. They spoil the lift of the wing, so the weight sits on the wheels and the brakes can grip.'],
    ['Reverse thrust', `${UI.touch ? 'Tap Reverse' : 'Press J'} after touchdown. Jets have doors that turn the air from the engine forwards. Propellers turn their blades so that they push air the other way. It works best when you are still fast, and it saves the brakes.`],
    ['Your plane', `The ${s.p.n} has ${s.p.sb ? 'speedbrakes' : 'no speedbrakes'} and ${s.p.rev ? 'reverse thrust' : 'no reverse thrust'}.`],
    ['Rolling backwards', `These can even drive backwards on their own engines: ${PLANES.filter(p => p.back).map(p => p.n).join(', ')}. Everyone else needs a tug.`],
    ['Real pilots', 'The Airbus A380 has reversers only on its two inner engines. The outer ones hang over the edge of the runway and would blow dust and stones about.'],
    ['Taxi mark', 'The line on the throttle holds about 15 knots on the ground. Real crews taxi at 10 to 20 knots and slow down for turns.']] },
  { k: 'ditch', g: 'When things go wrong', n: 'Landing on water', d: 'How an ordinary plane can float, and what it costs.', v: 32, secs: () => [
    ['It can work', 'In 2009 an Airbus A320 lost both engines over New York and landed on the Hudson River. All 155 people on board survived.'],
    ['How to do it', 'Fly level into the wind, with flaps out and the wheels up. Come in slowly, keep the wings level and hold the nose slightly up. Touch the water as softly as you can.'],
    ['If you hit hard', 'Water is as hard as a runway at speed. Too fast, too steep, or with a wing low, and the plane breaks up.'],
    ['Afterwards', 'The plane floats, but salt water ruins the engines, so it cannot take off again. Call the rescue boat to tow it in. The salt water repairs are expensive.'],
    ['Seaplanes', `These are built for water and can take off again: ${PLANES.filter(p => p.sea).map(p => p.n).join(', ')}.`]] },
  { k: 'cabin', g: 'Flying', n: 'Walking around on board', d: 'Leave the cockpit while the autopilot flies, and serve meals on long flights.', v: 32, secs: () => [
    ['Leaving your seat', `Climb to a safe height and switch the autopilot on. Then ${UI.touch ? 'tap Walk around' : 'press U'}. The first officer watches the instruments. In real life one pilot always stays at the controls too.`],
    ['Sit anywhere', 'Walk up to a free seat and sit down to look out of the window. If the autopilot switches off, you go straight back to the controls.'],
    ['Meal service', 'On long flights in a big passenger plane, walk to the front of the cabin and start the meal service. The plane keeps flying meanwhile. You can do it once on each flight.'],
    ['Heat the meal', 'Read the order, put that meal in an oven and take it out when it is ready. Too early is cold, too late is dry, and much too late is burnt.'],
    ['Pour the drink', 'Hold the button and let go at the green line. Turbulence makes it run unevenly.'],
    ['Why bother', 'Good service earns tips and reputation. Passengers who wait too long give you no stars.']] },
  { k: 'jobs', g: 'Running the airline', n: 'Jobs and contracts', d: 'The board, casual passengers, full planes, deadlines and hand work.', v: 115, secs: () => [
    ['Long haul', 'With the ocean rating, the board also shows contracts to the Halfway Isles, Meridia, the Albany Coast, Boreal Reach, the Amber Desert and Emerald River. They pay several times more, and only planes with enough range can take them.'],
    ['The board', 'Contracts come and go while you play. Each one shows how long the offer lasts. The 300 career missions wait for you.'],
    ['Casual passengers', `When you have no mission, people may wait at Gate A for a lift: one to three for a small plane, a whole group for a bigger one. Stop in the yellow box and ${UI.touch ? 'tap Pick up pax' : 'press P'}. They bring no bags, there is no deadline and nothing to clean. Fly them to their airport, stop at Gate A there and let them off. Each pays $50 to $100, and less after stunts or steep turns. It does not count as a mission or change your reputation. Contracts and career missions always pay more.`],
    ['How full the plane is', 'Every plane has the seats of the real one, from 3 in the Cessna to 525 in the A380. Walk through the cabin and count them. How many are sold depends on where you go. Big cities such as Central City fill nearly every seat. Popular beaches and mountains attract tourists. Far islands and lonely airfields, where few people live, fill only part of the plane. The board shows the seats sold before you accept. A full plane pays a little more and is heavier, so it needs more runway. Real airlines do the same sums: they need about four out of five seats filled to make money, and send small planes to small places.'],
    ['New islands', 'Every finished job, contract or career mission, counts towards the next island. Open Map on the tablet to see how many you still need.'],
    ['The right plane', `Most contracts ask for a type of plane, and some for one exact plane. The types are ${Object.values(TYPES).map(t => t[0].toLowerCase()).join(', ')}.`],
    ['Deadline', 'The clock starts when you sign. If you miss it, you can still deliver for half as long again, but the pay goes down by 10% to 35%. After that the customer cancels, and you lose 2 reputation. Dropping a job costs nothing before takeoff and 1 reputation after it.'],
    ['Flight plan', 'Choose a cruising height and a backup airport. Both change the flight. The chapter on planning explains how to choose.'],
    ['Passengers', 'Load bags, stop in the yellow gate box to board, fly smoothly, and clean the cabin at the end. Stunts and steep turns upset them, and they want refunds.'],
    ['Cleaning the cabin', `Passengers leave rubbish on the real seats of your plane. If the plane has a cabin you can walk in, ${UI.touch ? 'tap Clean the cabin' : 'press E'} after everybody has left, walk through all the rows and pick up each piece. The marker shows the nearest one. In a small plane you see its seats from above and tap the rubbish. Real cleaning crews have as little as 15 minutes for a whole airliner, so each person takes a few rows. On a plane with two decks you clean the upper one, and a crew does the one below.`],
    ['Two decks', 'The Boeing 747 and the Airbus A380 have two floors. Walk to the front of the cabin, stand at the stairs and choose Go downstairs or Go upstairs. In the 747 the pilots and 36 passengers sit on the small upper deck, and 380 more sit below. In the A380 188 sit upstairs and 337 on the main deck. Putting people on two floors is how a plane can carry 500 and still fit at the gate.'],
    ['Seeing your passengers', 'Every passenger walks to the plane and takes a seat, so the queue, the number on your screen and the cabin always match. From outside, look at the windows. From the cockpit, look back over your shoulder: in small aircraft they sit right beside and behind you, and in larger ones you see them through the cabin door. The cabin is as full as your flight: nearly every seat is taken on the way to a big city, and many stay empty on the way to a lonely island. Real pilots think of the people behind them on every turn: a smooth 20 degree bank feels gentle, and a sudden one frightens them.'],
    ['Research', 'Surveys: fly level through the blue circle. Weather readings: hold a height for 8 seconds. Rock samples: land and collect them on foot.']] },
  { k: 'money', g: 'Running the airline', n: 'Money and reputation', d: 'What you pay, what you owe, and how to be paid more.', v: 63, secs: () => [
    ['Every flight', 'You pay landing fees, handling and crew wages. Damage is added to the bill.'],
    ['Fuel', 'You pay for fuel by how much goes in. The red pump and the fuel tanker for big planes cost the same. A full tank costs about half of what an ordinary job pays, more for light planes because it lasts for several flights, and the button shows the price before you start. A smaller plane, a calmer height and a tailwind all save fuel. If you run out of money, your Cessna gets emergency fuel, so you can always earn more.'],
    ['Every day', 'A day lasts 10 minutes. Insurance, hangar rent and your loan payment are taken automatically.'],
    ['Reputation', 'On-time, smooth flights raise it. Late jobs, stunts, crashes and failures with passengers aboard lower it. The receipt after each job shows every reason. Below 50, finished jobs count double and you win one point back each day. The first steep turn on a flight is only a warning.'],
    ['Reviews', 'After each job the customer gives one to five stars. Three 5-star jobs in a row earn a bonus. You can read the reviews on the tablet: Airline, then Reputation.'],
    ['Levels', 'A good name brings better contracts, cheaper planes, better pilots at lower wages, and island licences sooner. The levels start at 60, 78 and 92. The same page lists every reward.'],
    ['The bank', 'Interest is 2% a day. Borrow to buy a better plane, not to pay daily bills.'],
    ['Crashes', 'Insurance pays 85% of a new plane, and then costs double for two days. A crash never takes more than a quarter of your cash. It costs 3 reputation, or 6 with passengers aboard.'],
    ['Emergency tow', 'The first tow each day is free. After that it costs a quarter of an ordinary job.']] },
  { k: 'check', g: 'Running the airline', n: 'Pre-flight check and maintenance', d: 'Find faults before they find you.', v: 64, secs: () => [
    ['Your choice', 'Before each job you can walk round the plane and inspect the nose, both wings, the tail and the wheels, or skip it. The check earns nothing, but the autopilot stays locked without it.'],
    ['What it finds', 'Any fault on a part you inspect. Many can be seen: puddles, ribbons, soot, frost or a bent panel.'],
    ['Fix it or risk it', 'Fixing on the ground is cheap. A fault you leave gets more likely to fail on every flight, and the repair then costs more.'],
    ['Broken stays broken', 'A part that has failed stays broken after you land, also when you save and come back. It fails again on every flight until you repair it: in the report after landing, or later in the airline office (My airline on the tablet, then Money and repairs). If you are short of cash, you can tape it up for free. Tape holds on about two flights out of three. Maintenance repairs everything, and if you cannot pay the whole bill, the rest goes on your bank loan. Hired pilots refuse a broken plane.'],
    ['Maintenance', 'Open Airline on the tablet, then Airline office. It clears every fault. The longer you wait, the more faults appear, and after 10 flights the plane is grounded.'],
    ['Real life', 'Pilots do this walk-round before every flight. Airliners also get bigger checks after set numbers of flying hours.']] },
  { k: 'hangar', g: 'Running the airline', n: 'Planes, upgrades and paint', d: 'How to buy, improve and paint planes, and fly several of one type.', v: 85, secs: () => [
    ['Buying', `There are ${PLANES.length} real aircraft. Choose a path in the plane shop: airliners, bush and water, private jets, cargo, military or helicopters. A plane opens when you have fully upgraded the one before it on its path. The first steps take a few jobs each, and the big jets take real saving up. You can switch paths at any time.`],
    ['Upgrades', 'Each plane has four parts to improve: engine, wings, fuel tank and brakes, three stars each.'],
    ['Several of the same type', 'Open Shop, then Plane shop, and buy a type you already own again. Or tap Buy another under My planes. Each one has its own upgrades, fuel, wear, faults, paint and pilot, and needs its own parking space.'],
    ['Names and homes', 'Under My planes you can give each plane a name and choose the hub where it parks when nobody flies it.'],
    ['Why airlines do this', 'Ryanair flies hundreds of Boeing 737s and almost nothing else. With one type, every pilot can fly every plane, and mechanics need only one set of spare parts.'],
    ['Selling', 'You get 75% of the price back.'],
    ['Paint', 'Tap Livery to change the colours. Real-life colours, The Lemon and The Whale work on every plane.'],
    ['Types', Object.entries(TYPES).map(([k, t]) => `${t[0]}: ${PLANES.filter(p => p.type === k).length}`).join('. ') + '.']] },
  { k: 'fail', g: 'When things go wrong', n: 'Failures and what they mean', d: `All ${FAULTS.length} faults explained. Practise each one.`, v: 14, html: () => `<p>Tap a fault to read how that part works and to practise it.</p>${[...new Set(FAULTS.map(f => f.g))].map(g => `<h3>${g}</h3><div class="grid">${FAULTS.filter(f => f.g === g).map(f => `<button data-a="flt" data-v="${f.k}">${f.n}</button>`).join('')}</div>`).join('')}` },
  { k: 'stall', g: 'When things go wrong', n: 'Stalls and other emergencies', d: 'Stall, angle of attack, no fuel, fire, birds and pirates.', v: 28, drill: 'stall', secs: () => [
    ['Stall', 'The wing meets the air at too steep an angle, the airflow breaks away and the lift disappears. Push the nose down, add power, then level off gently.'],
    ['Angle of attack', 'This is the angle between the wing and the air it meets. It is not the same as how high the nose points: a plane that sinks with its nose level can have a large angle. Pulling back, slowing down, turning steeply or carrying more weight all raise it. The wing stalls near 15°, at any speed.'],
    ['The warning', 'Just before a stall the smooth air over the wing breaks up and shakes the whole plane. When you feel the shaking, lower the nose at once.'],
    ['Wing drop', 'One wing usually stalls first, and the plane rolls towards it. Do not fight it with the stick alone. Lower the nose first. When air flows over the wing again, add power and level the wings.'],
    ['No fuel or no engine', 'Lower the nose to keep your speed. You can still glide several times further than you are high. Pick a runway or a flat field early.'],
    ['Engine fire', 'Dive for a few seconds to blow it out. Fires start only from a fault that was missed.'],
    ['Birds', 'Steer around the flock. Climbing often works, because birds usually dive.'],
    ['Pirates', 'Roll, turn hard or fly low to shake them off.']] },
  { k: 'jump', g: 'When things go wrong', n: 'Jumping out', d: 'When the plane cannot be saved.', v: 14, drill: 'jump', secs: () => [
    ['When', 'Three very rare failures cannot be survived in the plane. You have about 14 seconds.'],
    ['How', `${hint('Press Space twice', 'Tap Jump out twice')}, then open the parachute (${hint('Y', 'Parachute')}). You need at least about 300 ft.`],
    ['Steering', 'Aim for open ground. Landing on water is safe too.'],
    ['After', 'You lose the plane and the job. If you jump out of a healthy plane, insurance pays nothing. To jump for fun, take a second pilot along: see the chapter Skydiving.']] },
  { k: 'skydive', g: 'For fun', n: 'Skydiving', d: 'Jump out while a second pilot lands your plane.', v: 97, secs: () => [
    ['The second pilot', 'Open the tablet, then Explore, then Skydiving, and tap Take along while you stand on the ground. The pilot sits beside you and takes the controls when you jump. It costs a small fee, and only when you really jump. One of your own pilots with nothing to do comes for half. Fighter jets have no seat for a second pilot.'],
    ['Jumping', `Climb high enough, slow down and ${hint('press Space twice', 'tap Jump out twice')}. You keep the speed of the plane for a few seconds, so jump a little before you are over the circle. That is why real skydivers count the seconds before they leave.`],
    ['Falling', 'You speed up until the air pushes back as hard as gravity pulls. That is about 100 kt, and then you fall no faster. Steer with the stick. You can move a long way sideways, so begin early.'],
    ['The parachute', `Open it at about 1,300 ft above the ground (${hint('Y', 'Parachute')}). If you forget, a small safety computer opens it for you at the last moment. Real skydivers wear one too.`],
    ['The wind', 'Orange smoke beside the circle shows where the wind blows. Under the parachute it carries you along, so stay on the side the wind comes from.'],
    ['A soft landing', `When you are about as high as a house, ${hint('press Y again', 'tap Slow down')}. This pulls the back of the parachute down like flaps, and you nearly stop. It works for only two seconds. Too early, and you sink faster afterwards.`],
    ['Points', 'You can get 60 points for the middle of the circle, 20 for a soft landing, and 20 for the rings or for opening at a good height.'],
    ['Parachute jobs', 'The dispatch board always has one for your plane. In show jumps, sky rings and the doctor job, you jump. In the skydiving club and the supply drop you stay at the controls: the job box tells you when to drop, because everything keeps moving forwards after it leaves the plane.'],
    ['Getting back', `Your plane lands at the airport by itself. Walk there, or ${hint('press E', 'tap the green button')} to go straight to it.`]] },
  { k: 'stunts', g: 'For fun', n: 'Stunts, airshows and races', d: 'Rolls, loops, low passes and rings.', v: 14, drill: 'stunts', secs: () => [
    ['Barrel roll', `${hint('Press R', 'Tap Roll')} with some speed and height.`],
    ['Loop', `${PULLC()} and ${hint('press R', 'tap Roll')}. It needs more speed. You feel several times your weight, which pilots call G.`],
    ['Combos', 'Different stunts in a row score more. Repeating the same one scores less.'],
    ['Airshows', 'Stunts pay only when you are booked. You have 100 seconds to reach 600 points.'],
    ['Races', 'Start one from the dispatch board. Fly through the rings. Gold, silver and bronze pay once each.']] }
];
/* the guidebook on the pilot's tablet: a chapter opens once its lesson (or the licence named here) is finished */
const OPENS = { start: 0, bumps: 0, push: 0, needles: 'landing', voice: 0, lively: 0, saving: 0, traffic: 0, ride: 0, crew: 0, dares: 0, skydive: 0, home: 0, emerg: 0, tower: 0, wreck: 0, radio: 0, licence: 0, drive: 0, gigs: 0, xmas: 0, badges: 0, slow: 'takeoff', ditch: 'landing', cabin: 'prop!', controls: 0, dials: 'takeoff', weather: 'wind', plan: 'prop!', auto: 'prop!', jobs: 'prop!', money: 'prop!', check: 'prop!', hangar: 'prop!', fail: 'prop!' };
const EXTRA = ['stall', 'auto', 'jump', 'stunts'];                    // free lessons that no licence asks for
const PAGE = Object.fromEntries(LESSONS.map(l => [l.k, l]));

/* practice flights: go = set the scene, st = steps [what to do, why, done?] */
const DRILLS = {
  takeoff: { n: 'Takeoff practice', go: s => Learn.runway(s), st: [
    s => !s.p.noflap && [`Set flaps 1: ${hint('press V', 'tap Flaps')}`, 'More lift at low speed', s.flaps === 1],
    () => [`Full throttle: ${hint('hold Shift', 'push the slider')}`, 'The wing needs fast air', G.ship.thr > .95],
    s => [`Keep straight until ${kt(s.vr(1))} kt`, `Steer gently. Now ${kt(s.speed)} kt`, s.speed > s.vr() * .98],
    s => [`Pull up gently: ${hint(SET.invert ? 'W' : 'S', SET.stickUp ? 'stick up' : 'stick down')}`, 'Pilots say "Rotate"', s.air > 1.2],
    s => !s.p.fixed && [`Raise the gear: ${hint('press G', 'tap Gear')}`, 'Less drag', !s.gear && s.air > 1],
    s => !s.p.noflap && [`Flaps 0: ${hint('press V twice', 'tap Flaps twice')}`, 'You are fast enough without them', s.flaps === 0],
    s => ['Climb to 800 ft', 'Not too steep, or you stall', s.agl > 244]] },
  cruise: { n: 'Cruising practice', go: s => Learn.air(s, 330), st: [
    s => ['Lean left and hold the turn', 'A leaning wing pulls the plane round', Learn.hold(s.bank < -.25, 3)],
    s => ['Bring the wings level', 'Small touches are enough', Learn.hold(Math.abs(s.bank) < .1, 2)],
    s => { const h = (((-s.heading * 57.3) % 360) + 360) % 360; return ['Turn to heading 090, east', `Now ${String(Math.round(h)).padStart(3, '0')}`, Learn.hold(Math.abs(h - 90) < 9, 2)]; },
    s => ['Set the throttle to about 65%', `Now ${Math.round(s.thr * 100)}%. This saves fuel`, Learn.hold(s.thr > .55 && s.thr < .76, 3)],
    s => ['Climb to 1,500 ft above the sea', `Now ${ft(s.pos.y).toLocaleString('en-US')} ft`, s.pos.y > 450],
    s => ['Stay near 1,500 ft above the sea for 8 seconds', `Now ${ft(s.pos.y).toLocaleString('en-US')} ft. Up to 150 ft off is fine`, Learn.hold(Math.abs(s.pos.y - 457) < 47, 8)],
    s => ['Go down to 1,000 ft', 'Use less throttle and lower the nose a little', s.pos.y < 312]] },
  landing: { n: 'Landing practice', go: s => Learn.final(s), st: [
    s => [`Slow down below ${kt(s.vs * 1.75)} kt`, `Less throttle. Now ${kt(s.speed)} kt`, s.speed < s.vs * 1.75],
    s => !s.p.fixed && [`Gear down: ${hint('press G', 'tap Gear')}`, 'It also helps you slow down', s.gear],
    s => !s.p.noflap && [`Flaps 2: ${hint('press V twice', 'tap Flaps twice')}`, 'Now you can fly slower', s.flaps === 2 || s.onGround],
    s => [`Fly to the runway at about ${kt(s.vs * 1.3)} kt`, 'Two white and two red lamps is right', s.onGround || s.agl < 14 && s.gn?.type !== 'terrain'],
    s => ['Close the throttle, raise the nose a little', 'This is the flare', s.onGround],
    s => [`Brake: ${hint('hold B', 'hold the Brake button')}`, 'Stay on the runway', s.onGround && s.speed < 2]] },
  flaps: { n: 'Flaps practice', go: s => { Learn.air(s, 700); s.thr = 0; }, st: [
    s => ['Flaps 0. Close the throttle and hold the nose level', `Slow down until it stalls. Now ${kt(s.speed)} kt`, s.flaps === 0 && s.stall && (G.drill.a = s.speed)],
    s => ['Nose down and full throttle', `It stalled at ${kt(G.drill.a)} kt without flaps`, Learn.hold(!s.stall && s.speed > s.vs * 1.3, 1.5)],
    s => [`Flaps 2: ${hint('press V twice', 'tap Flaps twice')}`, 'The wing gets bigger and more curved', s.flaps === 2 && s.flapK > FLAP[2] * .85],
    s => ['Close the throttle and slow down again', `Without flaps it stalled at ${kt(G.drill.a)} kt. Now ${kt(s.speed)} kt`, s.flaps === 2 && s.stall && (G.drill.b = s.speed)],
    s => ['Nose down and full throttle', `It stalled at ${kt(G.drill.b)} kt with flaps 2`, Learn.hold(!s.stall && s.speed > s.vs * 1.15, 1.5)],
    () => [`Flaps let you fly ${Math.max(1, kt(G.drill.a) - kt(G.drill.b))} kt slower`, 'So you land slower and stop sooner', Learn.hold(true, 5)]] },
  wind: { n: 'Crosswind landing', wx: 'Crosswind', go: s => Learn.final(s, 1.15, 1.35), st: [
    () => [`The wind blows from the ${Learn.side()}`, `It pushes you to the ${Learn.side(1)}. Watch the runway slide`, Learn.hold(true, 5)],
    () => [`Turn the nose a little to the ${Learn.side()}`, `This is a crab. You drift ${Math.abs(Learn.drift()).toFixed(1)} m/s sideways, aim for under 2`, Learn.hold(Math.abs(Learn.drift()) < 2 && Math.abs(Learn.off()) < 90, 3)],
    s => [`${s.p.fixed ? '' : 'Gear down and '}${s.p.noflap ? 'slow down' : 'flaps 2'}`.replace(/^./, c => c.toUpperCase()), 'Keep the crab angle', s.gear && (s.flaps === 2 || s.p.noflap) || s.onGround],
    s => ['Keep the runway straight ahead', Math.abs(Learn.off()) < 14 ? 'You are on the line' : `You are ${Math.round(Math.abs(Learn.off()))} m to the ${Learn.off() > 0 ? 'right' : 'left'} of the line`, s.onGround || s.agl < 12 && s.gn?.type !== 'terrain'],
    s => [`Straighten the nose${UI.touch ? '' : ` with ${Learn.side() === 'left' ? 'E' : 'Q'}`}, then touch down`, 'So the wheels roll straight', s.onGround],
    s => [`Brake: ${hint('hold B', 'hold the Brake button')}`, 'Stay on the runway', s.onGround && s.speed < 2]] },
  short: { n: 'Short landing', go: s => Learn.final(s), st: [
    s => ['Flaps 2, and slow down', 'Come in as slowly as is safe', s.flaps === 2 || s.onGround],
    s => [`Touch down at about ${kt(s.vs * 1.15)} kt`, 'Bush strips are short', s.onGround && s.touched],
    s => { const D = s.touched ? Math.hypot(s.pos.x - s.touched.x, s.pos.z - s.touched.z) : 0; return [`${hint('Hold B', 'Hold the Brake button')} until you stop`, `${Math.round(D)} of 150 m used`, s.onGround && s.speed < 2, D > 150 && 'That took too long. Land slower and brake sooner']; }] },
  water: { n: 'Water landing', ap: LAGOON, go: s => Learn.final(s), st: [
    s => ['Keep the gear up and set flaps 2', 'Wheels would dig into the water', !s.gear && s.flaps === 2 || s.onGround],
    s => ['Come down gently between the buoys', 'Less than 400 fpm at the end', s.onGround, s.onGround && s.gearK > .5 && 'The wheels were down. Try again'],
    s => ['Close the throttle and let the water slow you', 'There are no brakes', s.onGround && s.speed < 9]] },
  engout: { n: 'Engine failure after takeoff', go: s => Learn.runway(s), st: [
    s => ['Take off: flaps 1, full throttle', `${PULLC()} at ${kt(s.vr(1))} kt`, s.air > 1.5 && s.agl > 25],
    s => { if (!s.fx.lost) Learn.one(s); return ['One engine stopped. Hold the wings level', 'The good engine pulls you to one side. Steer against it', Learn.hold(Math.abs(s.bank) < .3, 4)]; },
    s => [s.p.fixed ? 'Flaps 0' : 'Gear up and flaps 0', 'Less drag for the engine that is left', (!s.gear || s.p.fixed) && !s.flaps],
    s => ['Climb gently to 700 ft', 'A plane with two engines can fly on one', s.agl > 213]] },
  england: { n: 'Landing on one engine', go: s => { Learn.final(s); Learn.one(s); }, st: [
    s => ['Gear down and flaps 2', 'You need more throttle than usual', s.gear && s.flaps === 2 || s.onGround],
    s => [`Fly to the runway at about ${kt(s.vs * 1.35)} kt`, 'Closing the throttle also stops the pull to one side', s.onGround],
    s => [`${hint('Hold B', 'Hold the Brake button')} and stop`, 'Stay on the runway', s.onGround && s.speed < 2]] },
  smooth: { n: 'Smooth jet landing', go: s => Learn.final(s, 1, 1.25), st: [
    s => [`Slow down below ${kt(s.vs * 1.7)} kt`, 'Jets have little drag, so start early', s.speed < s.vs * 1.7],
    s => ['Gear down and flaps 2', 'More drag and more lift', s.gear && s.flaps === 2 || s.onGround],
    s => ['Touch down softer than 500 fpm', `Now ${Math.round(s.vel.y * 197 / 50) * 50} fpm`, s.onGround && s.touched, s.onGround && s.touched?.sink > 2.6 && `${Math.round(s.touched.sink * 197)} fpm was too hard. Try again`],
    s => [`${hint('Hold B', 'Hold the Brake button')} and stop`, 'Stay on the runway', s.onGround && s.speed < 2]] },
  heavy: { n: 'Heavy takeoff', load: 1, go: s => Learn.runway(s), st: [
    s => ['Flaps 1 and full throttle', 'The hold is full, so everything takes longer', s.flaps === 1 && s.thr > .95],
    s => [`Wait for ${kt(s.vr(1))} kt, then ${PULL()} gently`, `Now ${kt(s.speed)} kt. Too early and it will not climb`, s.air > 1.5],
    s => ['Gear up, and climb to 700 ft', 'Keep the nose low and the speed high', s.agl > 213 && !s.gear]] },
  heavyland: { n: 'Heavy landing', load: 1, go: s => Learn.final(s, 1, 1.2), st: [
    s => ['Gear down and flaps 2', 'A heavy plane stalls at a higher speed', s.gear && s.flaps === 2 || s.onGround],
    s => [`Fly to the runway at about ${kt(s.vs * 1.45)} kt`, 'Faster than when it is empty', s.onGround],
    s => [`${hint('Hold B', 'Hold the Brake button')} and stop`, 'Heavy planes need more runway', s.onGround && s.speed < 2]] },
  auto: { n: 'Autopilot practice', go: s => { Learn.runway(s); Auto.selH = 0; Auto.selY = 305; Auto.nav = false; Auto.pan = false; }, st: [
    () => [`Open the autopilot panel: ${hint('press Z', 'tap Autopilot')}`, 'You set it before you fly', Auto.pan],
    () => ['Select heading 090, east', `Use plus and minus. Now ${Auto.deg()}`, Auto.selH === 90],
    () => ['Select a height of 2,000 ft', `Now ${ft(Auto.selY).toLocaleString('en-US')} ft`, Math.abs(Auto.selY - 610) < 12],
    s => ['Press Test', 'It checks its own motors and sensors', s.apT],
    s => ['Take off and climb to 500 ft', `Flaps 1, full throttle, ${PULL()} at ${kt(s.vr(1))} kt`, s.agl > 152 && s.air > 1],
    s => [`Turn it on: ${hint('press Z', 'tap Turn on')}`, 'Then let go of the stick', Auto.on],
    s => ['Watch it turn and climb', `Heading ${String(Math.round(Auto.hdg(s))).padStart(3, '0')}, ${ft(s.pos.y).toLocaleString('en-US')} ft`, Auto.on && Math.abs(Auto.hdg(s) - 90) < 8 && Math.abs(s.pos.y - 610) < 45],
    s => ['Select heading 180, south', `Selected ${Auto.deg()}, flying ${String(Math.round(Auto.hdg(s))).padStart(3, '0')}`, Auto.on && Auto.selH === 180 && Math.abs(Auto.hdg(s) - 180) < 8],
    () => ['Take over: move the stick', 'You can always do this', !Auto.on]] },
  ocean: { n: 'Ocean crossing', ap: 19, to: 19, go: s => { Learn.put(s, 0, 900, 24000, s.vmax * .7); s.thr = .75; s.fuel = s.cap * .5; UI.way = null; }, st: [
    () => [`Turn on the autopilot: ${hint('press Z', 'tap Autopilot')}`, 'It flies to Halfway Field for you', Auto.on],
    () => [`Set the time to 4x or 8x: ${hint('press C', 'tap Time')}`, 'Only while the autopilot cruises', Auto.on && (SET.warp || 4) > 1 && Auto.rate > 1],
    s => { const D = Math.hypot(Learn.base().x - s.pos.x, Learn.base().z - s.pos.z); return ['Watch the fuel while you cross', `${(D / 1000).toFixed(0)} km to go needs ${Math.ceil(Ocean.fuel(D, s) * 100)}%. You have ${Math.floor(s.fuel / s.cap * 100)}%`, D < 6500]; },
    s => ['Take over and land', 'Gear down, flaps 2, follow the four lamps', s.onGround],
    s => [`${hint('Hold B', 'Hold the Brake button')} and stop`, 'Then refuel before the next crossing', s.onGround && s.speed < 2]] },
  stall: { n: 'Stall practice', go: s => Learn.air(s, 700), st: [
    s => ['Close the throttle and keep pulling the nose up', 'Wait for the shaking, then the stall', s.stall],
    s => ['Nose down and full throttle', 'Get the air flowing over the wing again', Learn.hold(!s.stall && s.speed > s.vs * 1.25, 2)],
    s => ['Level off gently', 'Pull too hard and it stalls again', Learn.hold(!s.stall && Math.abs(s.vel.y) < 5, 3)]] },
  jump: { n: 'Parachute practice', go: s => Learn.air(s, 700), st: [
    () => [hint('Press Space twice', 'Tap Jump out twice'), 'The plane keeps flying without you', !!G.bail],
    () => [hint('Press Y', 'Tap Parachute'), 'Do not wait too long', G.player.sky === 2 || !G.player.sky],
    () => ['Steer to open ground', 'You come down at about 5 metres a second', !G.player.sky]] },
  stunts: { n: 'Stunt practice', go: s => Learn.air(s, 700), st: [
    s => [`Barrel roll: ${hint('press R', 'tap Roll')}`, 'Be fast and high', s.trick && !s.trick.loop],
    s => ['Fly level again', '', !s.trick],
    s => [`Full throttle and pick up speed to ${kt(s.vs * 1.6)} kt`, `Now ${kt(s.speed)} kt`, s.speed > s.vs * 1.6],
    s => [`${PULLC()} and ${hint('press R', 'tap Roll')} for a loop`, 'Keep pulling while you do it', s.trick?.loop],
    s => ['Fly level again', '', !s.trick]] }
};

const Learn = {
  t: 0,
  /* the aircraft a chapter talks about: yours, or a typical one when yours is a helicopter and the chapter is about planes */
  craft: l => { const s = G.ship; return !!l.h === !!s.p.heli || !l.h && !/Flying|Start here/.test(l.g) ? s : new Ship(PLANES[l.h ? 34 : 0], null); },
  hold(ok, secs) { const d = G.drill; d.h = ok ? d.h + d.dt : 0; return d.h >= secs; },
  /* ---- starting places ---- */
  base: () => AIRPORTS[G.drill?.D.ap ?? 0], lane: a => a.water ? -80 : 0,
  put(s, x, y, z, v) { const a = Learn.base(), w = toWorld(a, x, 0, z); s.place(w.x, y, w.z, a.rot); s.onGround = false; s.air = 5; s.gear = false; s.gearK = 0; s.flaps = 0; s.flapK = 0; s.thr = .55; IN.thr = null; s.axes(); s.vel.copy(s.F).multiplyScalar(v); s.holdG = 0; s.q.normalize(); if (s.p.heli) { s.nr = 1; s.holdV = v; s.vrs = 0; } },
  runway(s) { const a = Learn.base(), w = toWorld(a, 0, 0, a.len / 2 - 15); s.place(w.x, w.y + s.p.gh, w.z, a.rot); },
  air(s, y) { Learn.put(s, 0, y, 500, s.vs * 2.1); },
  final(s, k = 1, far = 1) { const a = Learn.base(), D = clamp(s.vs * 72, 1300, 3200) * far; Learn.put(s, Learn.lane(a), a.el + s.p.gh + D * .066 * k + 8, a.len / 2 - 90 + D, s.vs * 2); s.thr = .4; s.holdG = -.05; },
  /* seen from the runway, landing on it: right is positive */
  off() { const s = G.ship, a = Learn.base(); return toLocal(a, s.pos.x, s.pos.z).x - Learn.lane(a); },
  drift() { const a = Learn.base(), v = G.ship.vel; return v.x * a.cos - v.z * a.sin; },
  side(to) { const a = Learn.base(); return (W.wind.x * a.cos - W.wind.z * a.sin > 0) === !!to ? 'right' : 'left'; },
  one(s) { Fault.kill(s); UI.explain(FK.oil); },
  /* ---- practising one failure ---- */
  fault(f) {
    const w = f.when, land = [`Land and stop on the runway`, 'The panel explains what to do']; return { n: `Practise: ${f.n}`, f,
      go: s => { if (/roll|up/.test(w)) Learn.runway(s); else if (/touch|hard/.test(w)) { Learn.final(s); s.gear = true; s.gearK = 1; s.flaps = 1; } else if (w === 'high') Learn.air(s, 820); else if (f.fatal) Learn.air(s, 700); else if (w === 'climb') Learn.air(s, 330); else Learn.final(s, 1.7); },
      st: f.fatal ? DRILLS.jump.st : [
        s => [w === 'roll' || w === 'up' ? 'Take off' : /touch|hard/.test(w) ? 'Land on the runway' : w === 'climb' ? 'Climb with full throttle' : 'Fly on', 'The fault shows up soon', s.fl.length > 0 || G.drill.was],
        ...(w === 'roll' || w === 'up' ? [s => ['Climb to 500 ft', 'Feel the difference', s.agl > 152]] : w === 'climb' ? [s => ['Level off and let it cool', 'Watch the power come back', Learn.hold((s.fl[0]?.h ?? 0) < .3, 2)]] : w === 'high' ? [s => ['Get below 2,000 ft', `Now ${ft(s.pos.y).toLocaleString('en-US')} ft`, s.pos.y < 600]] : [s => [...land, s.onGround && s.speed < 2.6]])] };
  },
  /* ---- running a practice flight ---- */
  start(k, f, c) { // c = the licence course this flight belongs to
    if (Missions.cur) return UI.toast('Finish or drop your job first', 'bad'); if (G.bail && !G.drill) return UI.toast('Go back to the hangar first'); if (!G.drill && !G.ship.onGround) return UI.toast('Land first', 'bad');
    const D = f ? Learn.fault(f) : DRILLS[k], home = G.drill?.home || { ap: S.ap, t: W.t, wx: W.wx }; G.drill = null; UI.leaveHangar(); Thrill.endRace(); Game.leaveSandbox(); G.sandbox = true; G.sbx = {}; W.freezeWx = W.freezeTime = true; W.t = 10; G.drill = { D, k, f, c, i: 0, h: 0, dt: 0, t: 0, home, was: 0 }; Learn.scene(); UI.show(null); UI.tracker();
  },
  plane({ D, k, f, c }) { if (D?.dare) return D.dare.pl; if (D?.leap) return D.leap.pl; if (D?.dis) return D.dis.pl; const own = PLANES[S.act], first = q => PLANES.findIndex(q); if (D?.win) return own.hoist ? S.act : 36; if (D?.h) return c || !own.heli ? 34 : S.act; if (own.heli && !c && !f) return D?.ap === LAGOON ? first(p => p.sea) : 0; if (c) return COURSES[c].pl ?? first(p => p.type === c); if (D?.ap === LAGOON) return own.sea ? S.act : first(p => p.sea); if (/flaps|short/.test(k) && own.noflap) return 0; return !f?.fit || f.fit(own) ? S.act : first(p => f.fit(p)); },
  /* set the weather at once, without the slow change; a crosswind blows straight across the practice runway */
  sky(k) { const q = WX[k]; setWeather(k); if (k === 'Crosswind') W.windAng = Learn.base().rot + (Math.random() < .5 ? 0 : Math.PI); for (const n of ['vis', 'wind', 'gust', 'rain', 'dark']) wxNow[n] = q[n]; },
  scene() { const d = G.drill; Dares.clear(); Dive.clear(); Dis.clear(); Auto.on = false; Auto.nav = true; Thrill.reset(); FX.clear(); G.crash = null; G.bail = null; G.player.sky = 0; Sar.clear(); UI.crash(false); UI.explain(null); Object.assign(d, { i: 0, h: 0, t: 0, was: 0, done: 0, lost: 0 }); Learn.sky(d.D.wx || 'Clear'); Game.spawnShip(Learn.plane(d), d.D.ap ?? 0); const s = G.ship; s.fuel = s.cap; s.load = d.D.load || 0; d.st = d.D.st.filter(f => f(s)); d.now = null; d.ri = -1; s.fl = []; s.fx = { ...FX0 }; d.D.go(s); s.gn = null; G.focus.copy(s.pos); G.cam.dir = null; Game.board(); G.acc = 0; },
  update(dt) {
    const d = G.drill; if (!d || G.mode === 'menu' || d.done) return; const s = G.ship; d.dt = dt; d.t += dt; if (Sar.x) Sar.tick(dt); if (G.crash) { d.lost = 1; return; } if (d.lost || G.mode === 'foot' && !G.bail) { d.lost = 0; Learn.scene(); UI.toast('Try again'); return; }
    if (d.f && !d.was && !G.bail) { const w = d.f.when, a = { f: { k: d.f.k, n: 0, at: '' } }, ok = w === 'roll' ? s.onGround && s.speed > 7 : w === 'up' ? s.air > 1.5 && !s.onGround : /touch|hard/.test(w) ? false : w === 'climb' ? d.t > 2 && s.vel.y > 2 : d.t > 4; if (ok) Learn.fire(a, s); }
    const st = d.st[d.i], r = st(s); d.now = r; if (d.ri !== d.i && !r[2] && d.t > .3) { d.ri = d.i; Radio.step(d); } if (r[3]) { Learn.scene(); return UI.toast(r[3], 'bad'); } if (r[2]) { d.i++; d.h = 0; SFX.coin(); if (d.i >= d.st.length) return Learn.pass(); UI.stunt('Good', '', 900); }
    if ((d.D.dare || /^(land|wind|short|smooth|water|ocean|england|heavyland)/.test(d.k)) && !s.onGround || d.f && !d.f.fatal && !/roll|up|climb|high/.test(d.f.when) && !s.onGround) { const l = toLocal(Learn.base(), s.pos.x, s.pos.z); if (l.z < -Learn.base().len / 2 - 500) { Learn.scene(); UI.toast('You flew past the runway. Try again'); } }
  },
  fire(a, s) { G.drill.was = 1; Fault.fire(a, s, {}); },
  touch(s) { const d = G.drill; if (d?.f && !d.was && /touch|hard/.test(d.f.when)) Learn.fire({ f: { k: d.f.k, n: 0, at: '' } }, s); },
  text() { const d = G.drill, r = d.now || d.st[d.i](G.ship); if (d.D.dare || d.D.dis || d.D.leap) return `<b>${esc(d.D.n)}</b>${esc(r[0])}<em>${esc(r[1])}</em>`; return `<b>${esc(d.D.n)} ${Math.min(d.i + 1, d.st.length)}/${d.st.length}</b>${esc(r[0])}<em>${esc(r[1])}</em><em class="rq">${UI.touch ? 'Tap for the reason' : 'Enter: hear the reason'}</em>`; },
  pass() {
    const d = G.drill; if (d.D.dare) return Dares.done(); if (d.D.leap) return Dive.done(); if (d.D.dis) return Dis.done(); d.done = 1; SFX.fanfare2(); let lic = 0; const was = LESSONS.filter(l => Learn.open(l.k)); if (!d.f) S.gb[d.k] = 1;
    if (d.c && !S.rat[d.c]) { const st = COURSES[d.c].st; S.trn[d.c] = Math.max(S.trn[d.c] || 0, st.indexOf(d.k) + 1); if (S.trn[d.c] >= st.length) { S.rat[d.c] = 1; lic = 1; Learn.airspace(S); } }
    if (!d.f) Learn.keep(); d.won = { won: 1, lic, add: LESSONS.filter(l => Learn.open(l.k) && !was.includes(l)).map(l => l.k) }; UI.show('drill', d.won);
  },
  /* a practice flight is never saved, but a passed lesson is */
  keep() { const h = G.drill.home, a = S.ap, t = W.t; S.ap = h.ap; W.t = h.t; G.sandbox = false; Game.save(); G.sandbox = true; S.ap = a; W.t = t; },
  /* back to where the player was */
  end() { Dares.clear(); Dive.clear(); Dis.clear(); const h = G.drill?.home; if (!h) return; Sar.clear(); G.drill = null; G.bail = null; UI.explain(null); UI.crack(UI.ck = 0); S.ap = h.ap; W.t = h.t; Game.leaveSandbox(); Learn.sky(h.wx); },
  quit(to, arg) { Learn.end(); G.crash = null; UI.crash(false); FX.clear(); Game.spawnShip(); Game.toFoot(); UI.show(to || null, arg); UI.tracker(); },
  /* ---- the guidebook ---- */
  open(k) { const o = OPENS[k] ?? PAGE[k].drill; return !o || G.sandbox && !G.drill || (o === 'prop!' ? !!S.rat.prop : !!S.gb[o]); },
  opens(k) { const o = OPENS[k] ?? PAGE[k].drill; return o === 'prop!' ? 'Earn your private pilot licence' : `Finish the lesson "${DRILLS[o].n}"`; },
  /* ---- licences ---- */
  first: () => !S.rat.prop && !G.sandbox,                    // still has to earn the first licence
  ok: i => G.sandbox || !!S.rat[PLANES[i].type],
  fee: c => c === 'prop' || S.paid[c] ? 0 : COURSES[c].cost || Math.max(50, Math.round(PLANES.find(p => p.type === c).price * .06 / 10) * 10),
  course(c) { const st = COURSES[c].st, f = Learn.fee(c); if (!S.rat.prop && c !== 'prop') return; if (f) { if (S.cash < f) return UI.toast('Not enough cash for this course', 'bad'); Game.pay(-f); Biz.log(COURSES[c].n, -f); S.paid[c] = 1; Game.save(); } Learn.start(st[S.rat[c] ? 0 : Math.min(S.trn[c] || 0, st.length - 1)], null, c); },
  /* saves from before Beta 0.17 keep every type they own, and the first licence if they ever worked */
  migrate(s) { s.trn ||= {}; s.paid ||= {}; if (s.rat) { Learn.airspace(s); return Learn.book(s); } s.rat = {}; const own = Object.keys(s.own).filter(i => s.own[i]); if (s.done.length || own.length > 1 || (s.biz?.day || 1) > 1) for (const i of [0, ...own]) s.rat[PLANES[i].type] = 1; Learn.book(s); },
  /* the ocean rating also opens the far airspace */
  airspace(s) { ISLANDS.forEach((I, i) => { if (I.reg) s.lic[i] = !!s.rat.long; }); },
  oceanTip() { const i = Biz.owned().find(i => Ocean.can(i, 52000)); return i === undefined || S.rat.long || G.sandbox ? '' : `<h4>Long haul</h4><p>Your ${esc(PLANES[i].n)} can cross the ocean. Earn the ocean rating to get long-haul contracts.</p><button data-a="sch">Open flight school</button>`; },
  /* chapters for lessons passed before the guidebook existed (Beta 0.18) */
  book(s) { if (s.gb) return; s.gb = {}; for (const c in COURSES) COURSES[c].st.forEach((k, i) => { if (s.rat[c] || i < (s.trn[c] || 0)) s.gb[k] = 1; }); for (const k of EXTRA) if (SET.les?.[k]) s.gb[k] = 1; },
  mark(k) { const L = SET.les ||= {}; if (L[k] === PAGE[k].v) return; L[k] = PAGE[k].v; saveSet(); }
};

Object.assign(UI.pages, {
  sights() {
    UI.act = { x: () => UI.back(), go: k => { const s = SIGHTS.find(q => q.k === k); Roads.get(s.i); UI.sight = UI.sight === s ? null : s; UI.show('sights'); if (UI.sight) UI.toast(`Marker: ${s.n}`); } }; const here = nearestAirport(G.focus.x, G.focus.z).a.isl, L = ISLANDS.map((_, i) => i).sort((a, b) => (b === here) - (a === here) || a - b);
    return `<div class="sheet"><header><div><h2>Sights</h2><p>${SIGHTS.filter(Sights.done).length} of ${SIGHTS.length} found. Fly to an island, borrow a car and look for the stars on the map</p></div><button data-a="x">Close</button></header><div>${L.map(i => { const q = SIGHTS.filter(s => s.i === i); return `<h3>${esc(ISLANDS[i].n)}, ${q.filter(Sights.done).length} of ${q.length}${G.sandbox ? '' : `: ${fmt(Sights.pay(i))} each`}</h3>${q.map(s => `<div class="isl"><div><h3>${esc(s.n)}</h3>${Sights.done(s) ? '<span class="ok">Found</span>' : i === here || S.lic[i] ? `<button data-a="go" data-v="${s.k}">${UI.sight === s ? 'Clear marker' : 'Set marker'}</button>` : '<span>Island licence needed</span>'}</div>${Sights.done(s) ? `<p>${esc(s.t)}</p>` : ''}</div>`).join('')}`; }).join('')}</div></div>`;
  },
  learn() {
    const L = SET.les || {}, n = LESSONS.filter(l => Learn.open(l.k)).length; UI.act = { x: () => UI.show('tablet'), les: k => UI.show('lesson', { k }) };
    return `<div class="sheet tab"><header><div><h2>Guidebook</h2><p>${n} of ${LESSONS.length} chapters. Finish a lesson at flight school to add its chapter.</p></div><button data-a="x">Back</button></header><div>${[...new Set(LESSONS.map(l => l.g))].map(g => `<h3>${g}</h3><div class="less">${LESSONS.filter(l => l.g === g).map(l => { const o = Learn.open(l.k); return `<button data-a="les" data-v="${l.k}" ${o ? '' : 'disabled'}><b>${l.n}${!o ? '<i class="k">Locked</i>' : L[l.k] === l.v ? '<i>Read</i>' : L[l.k] ? '<i class="u">Updated</i>' : '<i class="u n">New</i>'}</b><span>${o ? l.d : `${Learn.opens(l.k)} to read this.`}</span></button>`; }).join('')}</div>`).join('')}</div></div>`;
  },
  lesson({ k }) {
    const L = LESSONS.filter(l => Learn.open(l.k)), l = PAGE[k], n = L[L.indexOf(l) + 1]; Learn.mark(k); UI.act = { x: () => UI.show('learn'), nx: () => UI.show('lesson', { k: n.k }), go: () => Learn.start(l.drill), flt: f => UI.show('fdet', { f: FK[f] }) };
    return `<div class="sheet tab"><header><div><h2>${l.n}</h2><p>${l.d}</p></div><button data-a="x">All chapters</button></header><div class="lesson">${l.html ? l.html() : l.secs(Learn.craft(l)).map(([h, t]) => `<h3>${esc(h)}</h3><p>${esc(t)}</p>`).join('')}${Learn.deep(l)}</div><footer>${l.drill && !G.drill ? '<button data-a="go">Fly it again</button>' : ''}${n ? `<button class="go" data-a="nx">Next: ${n.n}</button>` : ''}</footer></div>`;
  },
  fdet({ f }) {
    const p = PLANES[Learn.plane({ f })]; UI.act = { x: () => UI.show('lesson', { k: 'fail' }), go: () => Learn.start('fault', f) };
    return `<div class="sheet tab"><header><div><h2>${f.n}</h2><p>${f.g}</p></div><button data-a="x">All failures</button></header><div class="lesson"><h3>How it works</h3><p>${esc(f.why)}</p><h3>What you see on the ground</h3><p>${esc(f.clue)}</p><h3>If you miss it</h3><p>${esc(f.miss)}.</p><h3>What to do</h3><p>${esc(f.fixit)}</p><details><summary>For pilots</summary><p>${esc(FMORE[f.k])}</p></details></div><footer>${f.when === 'never' ? '' : `<button class="go" data-a="go">Practise it in the ${esc(p.n)}</button>`}</footer></div>`;
  },
  drill(o = G.drill.won && G.drill.done ? G.drill.won : {}) { // in place of the sandbox page while practising
    if (G.drill.D.dare) return Dares.page(); if (G.drill.D.leap) return Dive.page(); if (G.drill.D.dis) return Dis.page(); const d = G.drill, C = COURSES[d.c], li = C ? C.st.indexOf(d.k) : -1, nk = C?.st[li + 1], L = LESSONS.find(l => l.drill === d.k), b = (a, t, on) => `<button data-a="${a}" class="${on ? 'on' : ''}">${t}</button>`;
    UI.act = { x: () => UI.show(null), re: () => { d.won = null; Learn.scene(); UI.show(null); }, nx: () => { Learn.start(nk, null, d.c); Learn.intro(); }, why: () => UI.show('brief', { k: d.k }), rd: () => UI.show('brief', { k: o.add[0], won: 1 }), q: () => C ? Learn.quit('school') : d.f ? Learn.quit('lesson', { k: 'fail' }) : Learn.quit('school'), g: () => Learn.quit() };
    return `<div class="sheet s"><header><div><h2>${o.lic ? 'You earned your licence' : o.won ? 'Well flown' : esc(d.D.n)}</h2><p>${C ? `${C.n}, lesson ${li + 1} of ${C.st.length}` : 'Practice flight. Nothing here is saved.'}</p></div></header><div>${o.lic ? Learn.card(d.c) : ''}${o.add?.length ? `<p class="added"><b>New in your guidebook:</b> ${o.add.map(k => PAGE[k].n).join(', ')}</p>` : ''}<div class="grid">${o.won ? '' : b('x', 'Keep flying', 1)}${o.won && nk ? b('nx', `Next: ${DRILLS[nk].n}`, 1) : ''}${o.lic ? b('g', d.c === 'prop' ? 'Start your airline' : 'Back to the airport', 1) : ''}${b('re', o.won ? 'Fly it again' : 'Start again')}${L && !o.won ? b('why', 'Explain this') : ''}${o.add?.length ? b('rd', 'Read it now') : ''}${b('q', C ? 'All licences' : d.f ? 'All failures' : 'Flight school')}${o.lic ? '' : b('g', 'Back to the airport')}</div></div></div>`;
  },
  brief({ k, won }) { // the instructor explains, or the new chapter right after the lesson
    const l = PAGE[k] || LESSONS.find(l => l.drill === k); if (won) Learn.mark(l.k); UI.act = { ok: () => won ? UI.show('drill') : UI.show(null) };
    const all = l.html ? [] : l.secs(Learn.craft(l)), part = L => L.map(([h, t]) => `<h3>${esc(h)}</h3><p>${esc(t)}</p>`).join(''); if (!won) return `<div class="sheet rsheet">${Radio.face('Instructor', l.n)}<div class="lesson"><p class="rint">${l.d} I will tell you each step on the radio, and why it matters.</p>${part(all.slice(0, 3))}${all.length > 3 ? `<details><summary>More</summary>${part(all.slice(3))}</details>` : ''}</div><footer><button class="go" data-a="ok">${G.drill?.t > 1 ? 'Back to flying' : 'Start flying'}</button></footer></div>`; return `<div class="sheet tab"><header><div><h2>${l.n}</h2><p>${l.d}</p></div></header><div class="lesson">${l.html ? l.html() : part(all)}${Learn.deep(l)}</div><footer><button class="go" data-a="ok">${won ? 'Done' : G.drill.t > 1 ? 'Back to flying' : 'Start flying'}</button></footer></div>`;
  },
  school() {
    const cur = Missions.cur, first = !S.rat.prop, n = Object.values(S.rat).filter(Boolean).length; UI.act = { x: () => UI.show(null), go: c => { Learn.course(c); Learn.intro(); }, ex: k => { Learn.start(k); Learn.intro(); }, hb: () => UI.show('learn') };
    return `<div class="sheet"><header><div><h2>Flight school</h2><p>${first ? 'Earn your private pilot licence to start your airline' : `You hold ${plural(n, 'licence')}. Each type of plane needs its own.`}</p></div><button data-a="hb">Guidebook</button><button data-a="x">Close</button></header><div>${first ? `<p class="hi">Welcome to ${esc(S.name)}. I'm your instructor. Before you carry anyone, you will learn to take off, cruise, use your flaps, land, and handle a side wind. That is five short flights. They are free, and you can't lose your plane.</p>` : ''}${cur ? '<p class="warnp">Finish or drop your job before you train.</p>' : ''}${Object.entries(COURSES).map(([k, c]) => { const n = S.trn[k] || 0, ok = S.rat[k], f = Learn.fee(k), lock = first && k !== 'prop'; return `<div class="li ${lock ? 'lock' : ''}"><div><h3>${ok ? '<u class="lic">Licensed</u> ' : ''}${c.n}</h3><p>${c.t || TYPES[k][0]}. ${c.d}</p><p>${c.st.map((q, i) => `${ok || i < n ? '✓ ' : ''}${DRILLS[q].n}`).join(' · ')}</p></div><div class="pay">${ok ? '' : f ? fmt(f) : k === 'prop' ? 'Free' : 'Paid'}</div><button class="${ok ? '' : 'go'}" data-a="go" data-v="${k}" ${lock || cur || S.cash < f ? 'disabled' : ''}>${ok ? 'Fly it again' : lock ? 'Private licence first' : n ? 'Continue' : 'Start'}</button></div>`; }).join('')}<h4>Extra lessons, free</h4>${EXTRA.map(k => `<div class="li ${first ? 'lock' : ''}"><div><h3>${S.gb[k] ? '<u class="lic">Done</u> ' : ''}${DRILLS[k].n}</h3><p>${PAGE[k].d}</p></div><button data-a="ex" data-v="${k}" ${first || cur ? 'disabled' : ''}>${S.gb[k] ? 'Fly it again' : first ? 'Private licence first' : 'Start'}</button></div>`).join('')}</div></div>`;
  }
});
/* before a lesson is flown for the first time, the instructor explains it */
Learn.intro = () => { const d = G.drill, l = d && LESSONS.find(l => l.drill === d.k); if (l && !S.gb[d.k]) UI.show('brief', { k: d.k }); };
/* everything the instructor says in that lesson, at the end of its chapter */
Learn.deep = l => { const K = [...new Set((RADIO[l.drill] || '').split(' '))].filter(k => SAY[k]); return K.length ? `<h3>What the instructor explained</h3>${K.map(k => `<details><summary>${esc(SAY[k][0])}</summary><p>${esc(Radio.text(SAY[k][1]))}</p><p class="rm"><b>For pilots</b>${esc(Radio.text(SAY[k][2]))}</p></details>`).join('')}` : ''; };
Learn.card = c => `<div class="card"><small>Pilot licence</small><b>${COURSES[c].n}</b><span>${esc(S.name)}</span><span>${COURSES[c].t || `May fly: ${TYPES[c][0].toLowerCase()}`}</span></div>`;
