# Figure H8

A figure skating fighting game, and the sequel to *Hey, Hey, Hockey Fight!*, built on the [Madness Engine](https://github.com/h1ddenpr0cess20/madness-engine): its figure skaters, their costumes and their tricks, in a full arena.

It is the nineties, there is one spot on the podium, and nobody is speaking to anybody. Spinning blade kicks, sit-spin sweeps, death spirals with a bad ending, five judges with opinions, and a man in black with a baton. There is no blood: sequins fly instead. The winner gets roses and teddy bears. The loser sits down on the ice and asks why.

```bash
npm install
```

```bash
npm run dev
```

## Modes

- **Grand Prix**: pick a skater and fight eight, the seventh of them hired and the last of them the head judge. Winning it lets someone new into the cast.
- **Exhibition**: you against anyone you like.
- **Versus**: two players, on two controllers, a controller and the keyboard, or one keyboard with a side each (see below).
- **Warm-Up Group**: all of them, one at a time, until you go down.
- **The Choreographer**: finishers, paid for in roses.
- **Options**: difficulty, periods to win, period length, volume, sequins, screen shake and graphics.

Medium and High add color grading, bloom and sharpening. High adds contact shadows. Low skips those effects. Slaps, blade kicks and landings move with the skaters in the stereo field as you turn the camera.

137 recorded calls cover all 15 skaters, from the opening glide to the judges’ decision. The announcer can call a blade clash, a death spiral, a lace repair or a specific finisher. Calls rotate across rematches. In Options, set **Announcer** to zero to keep just the rink sounds and music. **Effects** controls the crowd and rink sounds independently of the announcer. The crowd and music dip briefly during calls. The master mute silences all three.

## The cast

Twelve of the fifteen skaters are available from the start.

| Skater | Title | Club | Standing still | At speed | Big number |
| --- | --- | --- | --- | --- | --- |
| Dixie Kowalczyk | The Blue-Collar Axel | Rust Belt SC | Spinning Blade Kick | Triple Axe Kick | Third Shift |
| Blair Van Alstyne | The Ice Princess | Greenwich FSC | Spinning Blade Kick | Butterfly Blades | Swan Lake Effect |
| Zoya Belladonskaya | The Black Swan | Nevsky Ice | Illusion Kick | Butterfly Blades | Swan Lake of Fire |
| Mimi Valcour | The Avant-Garde | Club Zéro | Illusion Kick | Butterfly Blades | Toaster, Movement III |
| Hana Tsukino | The Quad Squad | Moonlight Rink | Spinning Blade Kick | Triple Axe Kick | Quadruple Apology |
| Temi Blackwood | Thunderclap | Peckham Ice | Spinning Blade Kick | Triple Axe Kick | Standing Ovation |
| Hildy Eisenhauer | The Resurfacer | Alpenglühen | Spinning Blade Kick | Snowplow | Edelweiss, Reprise |
| Lupe Santacruz | La Cuchilla | Club Relámpago | Spinning Blade Kick | Butterfly Blades | La Última Función |
| Lance Fontaine | Showtime | Las Vegas On Ice | Spinning Blade Kick | Butterfly Blades | Viva Las Twizzles |
| Odette Baptiste | The Second Line | Crescent City Ice | Illusion Kick | Triple Axe Kick | Parade Route |
| Kit Kerr | The B-Side | Sideways SC | Illusion Kick | Butterfly Blades | Tape Hiss |
| Rafa Vega | The Catch | Pacific Pairs | Spinning Blade Kick | Snowplow | Plus One |

Met by winning the Grand Prix:

| Wins | Skater | Title | Standing still | At speed | Big number |
| --- | --- | --- | --- | --- | --- |
| 2 | Priya Razdan | Subsection Nine | Illusion Kick | Snowplow | Closing Argument |
| 1 | Duane Pipkin | The Associate | The Knee | Snowplow | Plausible Deniability |
| 1 | Vivienne Frost | The Head Judge (boss) | Illusion Kick | Triple Axe Kick | Mandatory Deduction |

## Fighting

Near the other skater you square up and circle; further off you are on open ice, and it takes room to stop. You have wind as well as health: throw too much and your legs go.

| Action | Keyboard | Controller (by position) |
| --- | --- | --- |
| Skate | WASD or arrows | Left stick |
| Slap; three in a row ends with your skater's own | J (or Z) | West |
| Blade kick; which one depends on the way you push | K (or X) | North |
| Grab a wrist: the death spiral | L (or V) | East |
| Dodge; a burst of speed in the open | Space | South |
| Guard (hold) | Shift | Right bumper or trigger |
| Your big number, with the crowd on its feet | U | Left trigger |
| Skate for the judges | T | Left bumper |
| Camera | Q / E turn, right-drag turn and tilt, wheel or + / − zoom, C reset | Right stick turn and tilt, click to reset, d-pad up / down zoom |
| Pause | Esc or P | Start |
| Moves | Tab | Back / Select |
| Mute | M | |

The blade kicks:

- **Standing still**: your skater's own: the spinning blade kick for most of them, the illusion kick for some, and something low with a baton for one.
- **Toward**: the split-jump kick, a long way in and over anything low.
- **Away**: the sit-spin sweep, under a high kick. Jump it.
- **Across**: the illusion kick, which comes down through a guard.
- **At speed**: an axel kick, a butterfly kick or a snowplow, which stops short and leaves them blinking.

A guard put up just as a blow comes slips it, and leaves them wide open. A grab goes through a guard; **Dodge**, quickly, gets a hand back. The knockout that settles it leaves the loser only just standing: **Blade** ends it your way, **Grab** leaves them the silver.

If the music stops first, the judges settle it, out of six, for technical merit (what you did to the other one) and artistic impression (jumps, spins, and landing a kick they have not seen yet). The same thing twice in a period is worth half. **Skate for the judges** is a jump at speed, a spin standing off, and a curtsy up close. Badly hurt, standing still and well clear, it is a broken lace: once a period, if nobody interrupts, you get some health back.

Finishers:

| Finisher | Roses | |
| --- | --- | --- |
| Toe Pick | Free | Everybody forgets it is there. Once. |
| Take the Silver | Free | Let her have second place. Wave. She will think about it for the rest of her life. |
| Slap Heard Round the Rink | 60 | It is five slaps. The last one is the one they heard. |
| Spin Cycle | 90 | Wash, rinse, and a blade to the jaw on tumble dry. |
| Eye of the Camel | 150 | One camel spin, four times round. She is standing in all four of them. |
| Triple Axe | 220 | A full lap for speed, three turns in the air, and the heel first. |
| Phone a Friend | 260 | You have never met this baton before in your life, Your Honor. |
| The Free Skate | 400 | Four and a half minutes of choreography, all of it on one person. |

Versus on one keyboard:

| Action | Player one | Player two |
| --- | --- | --- |
| Skate | WASD | Arrows |
| Slap | F | , |
| Blade kick | G | . |
| Grab | H | / |
| Dodge | Space | Right Ctrl |
| Guard (hold) | Left Shift | Right Shift |
| Big number | R | ' |
| Skate for the judges | T | ; |

On a phone or tablet there is a stick and buttons on the screen.

## Development

```bash
npm test
```

```bash
npm run build
```

- `npm test` runs the unit tests: the cast and the save, the judges, the rules of a bout, whole bouts headless, posing two skaters together, keeping two bodies out of each other, and keeping a costume on the outside of whoever is in it.
- `node tools/sim.mjs random random 300 senior` plays computer-controlled bouts headless and reports how they went.
- `node tools/portraits.mjs` takes the cast's portraits again, from a running dev server.
- `node tools/bake-crowd.mjs` regenerates the animated spectators, judges and coaches from the skater models.
- `?renderer=webgl` forces WebGL 2; `?lowres` draws at one pixel per CSS pixel.

Each skater is posed in a worker of her own. Within reach of each other the two workers trade poses first, and both work out how two bodies can stand there without either being in the other (`src/apart.js`).

The engine is pinned to a commit in `package.json`. Progress is kept in one browser save slot. The skaters, the clubs, the judges and the Federation are all made up.
