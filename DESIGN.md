# Design style

The look is a quiet instrument panel in front of a night sky. The controls are light, plain and small. The sky is dark and holds nearly all the color.

Follow this file for each new screen or control. The values live in `:root` in `css/style.css`. If you change one, change it here too.

## Principles

1. **The sky is always dark.** It does not follow the device's light or dark setting.
2. **One accent: navy.** Use it for the main button, the selected state and focus. Nothing else in the interface is colored.
3. **Bright color means a firework.** Spark colors appear only in the sky, the swatches and the timeline.
4. **Dots are the motif.** Spark icons, the timeline, city windows and drone letters are all made of round dots. Draw new graphics the same way.
5. **Leave things out.** One main button and short labels per card. No icons where a word works.
6. **One panel, one order.** All controls live in one panel, read from top to bottom: design a firework, your show, drone message, save and share, play. Do not split it.

## Color

### Interface

The panel has a light and a dark mode, and follows the phone or computer. The sky is always dark. Use the tokens, never a plain color, so that both modes stay right.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--card` | `#f5f6f7` | `#141a2a` | Card background |
| `--field` | `#ffffff` | `#1f273b` | Buttons, text field |
| `--ink` | `#14161b` | `#eef1f8` | Main text, selected option |
| `--muted` | `#5f646e` | `#a5aec2` | Secondary text, options not selected |
| `--line` | `#dfe2e7` | `#323c55` | Hairlines and field borders |
| `--main` | `#14275a` | `#3157c4` | Main button, with white text |
| `--mark` | `#14275a` | `#9db6ff` | Underlines, small icons, focus ring, selected marks |
| `--pick` | `#1f52e0` | `#7f9fff` | Icon and border of the selected spark or sequence |
| `--pick-bg` | `#e3ebff` | `#22315f` | Its tile |
| `--empty`, `--full` | `#e1e4e9`, `#6b717d` | `#2b3449`, `#98a2b8` | Empty and filled dots of the icons |
| `--red` | `#c0263a` | `#ff8a98` | Errors and the remove button |

### Sky

| Token | Value | Use |
|---|---|---|
| `--sky-top` | `#04070f` | Top of the sky, page background |
| middle | `#081028` | Middle of the gradient |
| `--sky-low` | `#10204a` | Horizon |
| city, dark to lit | `#060b1c` to `#38559c` | Building faces, from shadow to light |
| window lights | `#ffdc9e`, `#a6c3ff` | Small dots on the buildings |
| drone light | `#a9c8ff` | Drone glow, with a white center |

### Sparks

| Name | Value |
|---|---|
| White (default) | `#fff4e0` |
| Red | `#f4707f` |
| Blue | `#82b1f8` |
| Green | `#80dba0` |
| Purple | `#c096f2` |

- A firework takes one to three colors. The first color goes on the outside. White is the default, and it comes back when the last color goes.
- Every firework has the medium size. There is no size option. Older shows and links keep their sizes.
- These five are `PICKS` in `js/engine.js`. `COLORS` also keeps the older colors, because old share links use them.
- Share links store a color by its place in `COLORS`. Add new ones at the end, and never reorder or remove one.
- After any change to the share code, old versions must still open.
- Share links use the short form 6 (`pack` in `js/app.js`): letters and digits only, and the whole show is in the link, so a link never expires. Form 5 had the sender's name in a longer code.

## Type

One family: **Geist Mono**, served from `fonts/`.

| Role | Size | Weight | Letter spacing |
|---|---|---|---|
| Large number | 36px | 300 | -0.05em |
| Card title | 20px | 400 | -0.03em |
| Labels, buttons, body | 14px | 400 | 0 |
| Small notes, icon names | 13px | 400 | 0 |
| Text field | 16px | 400 | 0 |

- Nothing is smaller than 13px. Text fields stay at 16px, because iPhones zoom in on smaller ones.
- Show importance with size and ink, not bold.
- Use sentence case. Only the drones write in capitals.

## Shape and space

- Floating card: 24px corners, 20px padding, no border or shadow. The dark sky separates it.
- Inner parts (tiles, field, button): 12px corners. Floating bar and notes: 16px.
- A full-width hairline separates groups, with 14px above and below.
- Gap between cards and screen edges: 16px.
- Touch targets are 44px high or more, even when the mark inside is small.

## Components

| Component | Rule |
|---|---|
| Main button | Navy, white text, full width, 48px high. One per card. |
| Text button | Muted text that turns ink on hover. For secondary actions. |
| Option row | Words side by side. The selected word is ink with a 2px navy underline. |
| Spark or sequence tile | A 9 × 9 dot icon over its name. Selected: pale blue tile, blue dots and a 2px blue border. |
| Color button | "Reset", to the right of the swatches. It brings the color back to white only, and is off when that is so. Every visit starts with white. |
| Swatch | A 20px circle. Selected: 2px navy ring with a 3px gap. |
| Step heading | A muted number, then the name in ink. Labels inside a step are muted. |
| City picker | A white menu button with a hairline border, to the right of the title. 40px high on a computer. On phones it looks 30px high with 13px text, but the area that takes the tap is 44px. |
| Step links | Phones only. Text links in muted ink. The current step is ink with a navy underline. |
| Timeline tiles | 32px with a mouse, 40px with touch. |
| Color picker | The label counts: "Color (2/3)". Tap to add, tap again to remove. At three, the others fade. |
| Timeline | In the panel bar, always in view: one row of tiles in playing order, then the word "Drones" as plain muted text, because it is not a button. Each tile is sky-colored, with the firework's dot icon in its own colors. A larger firework has a larger icon. The row scrolls sideways. |
| Timeline marks | A navy bar joins fireworks that start together. |
| Timeline line | A thin ink line that goes from tile to tile during a preview. |
| Small choice buttons | White with a hairline border, side by side and equal in width. Used for Video, GIF and Copy link. |
| Export window | A floating card over a dimmed page: title, the show itself, a 4px navy progress bar, then one main button. Cancel is plain text, with no box. |
| Selected tile | Navy outline and a red ×. Drag it to move it; with a mouse, any tile can be dragged. The arrow keys move it too. Together, Next and Done show in the bar as white buttons. The chosen timing has a navy border. On phones they take the place of Preview and Reset, and Undo stays. |
| Remove | Red (`#c0263a`), and only for removing and errors. A round × on the selected timeline tile. Undo is always offered. |
| Title row | Always in view at the top of the panel: the name, the city menu and the sound icon. Sound is on until the visitor turns it off, and the site remembers that. It starts at the first click, because browsers do not allow it earlier. |
| Panel bar | Always in view under the steps: the timeline, then one slim row with the count (0/20), Preview (navy), Undo and Reset. 40px buttons with a mouse, 44px with touch. Preview plays the show beside the panel, and turns into Stop. Undo goes back one step at a time, and it can bring back the show from before a reset. |
| Note | A small card at the top center that slides in, and slides out after 3 seconds. Taps go through it to the sky, except on its button. "Choose a firework first" replaces the hint in the sky, and closes at the next tap or when a firework is chosen. |
| End buttons | Three separate cards over the water, 16px apart: Play again, Copy link, Make your own. Each has a navy line icon and ink text, 52px high. On phones they share the width, with the icon above the name. |
| Copy link window | Asks for the recipient's name and your name (both optional, 24 characters) and shows the message to paste in a dashed box: "Dear Mum,", "Sam has made you a fireworks show", then the link. With no name it says "Here is a fireworks show for you". The browser remembers your name, never the recipient's. |
| Link preview | In a chat, the link shows `share-peony.jpg` (1200 x 630, three white peonies) and "A fireworks show for you". It is the same for every link. A new picture needs a new file name, because chat apps keep the old one. |
| Gift card | "Sam has made you a fireworks show", or "Someone" with no name. Then Play the show, and the sound button with its icon. |
| Firework selected | It goes off at its own place in the sky, and a dashed ring marks the place. A tap on the sky moves it there. The tap does not add a new one until Done. |
| No firework chosen | A visit and a reset start with no spark selected. The sky, the small preview and the timeline say to choose one first. |

## Layout

| Width | Layout |
|---|---|
| 760px and up | The panel is 380px wide on the left, full height, with square corners. The sky has all the space on the right, and nothing covers it. The steps scroll between the title row and the panel bar, which both stay. |
| Under 760px, upright | Sky on top (38%), the same panel below it, in the same order. Step links (Design, Message, Save) stay at the top of the panel. A small arrow button (36px, touch area 48px) hides the whole panel, so the sky fills the screen, and shows it again. |
| Phone on its side | The panel is on the left (up to 48% of the width), and the sky is on the right. |

During the finale the panel leaves and the sky fills the screen. Nothing covers it while it plays. A tap or a key shows the skip button for four seconds, and three buttons show when the message is complete.

## Skylines

| City | Landmarks, left to right |
|---|---|
| Singapore (default) | Supertrees, Marina Bay Sands, ArtScience Museum, business district, Esplanade, Singapore Flyer |
| Tokyo | Mount Fuji, a pagoda, Shinjuku, Tokyo Tower, Rainbow Bridge, Skytree |
| New York | A suspension bridge, Empire State Building, One World Trade Center, Chrysler Building, Statue of Liberty |
| Sydney | City centre, Sydney Tower, Opera House, Harbour Bridge |
| Abu Dhabi | Sheikh Zayed Grand Mosque, Aldar building, Capital Gate, city towers, Etihad Towers, Emirates Palace |
| Jakarta | Istiqlal Mosque, Monas with its golden flame, BNI 46 (Wisma 46) with its pen-nib crown, Autograph Tower, Gama Tower, Gelora Bung Karno stadium |

- The picker sits beside the title, because the city belongs to the whole show. Share links, videos and GIFs keep it.
- Every city stands across water, and its tallest point stays in the lower half of the sky.
- Add a city at the end of `CITIES` in `js/city.js`. Share links store its place in that list. The menu sorts the names from A to Z by itself. Singapore is the default.
- Buildings are solid shapes in real perspective, in `js/city.js`. Sizes there are in metres.
- Keep the drawing simple: flat faces with no outlines, and small window lights that get fewer and fainter with distance. Each city has a few clear landmarks and some plain buildings.
- Light comes from the left: a bright side, a middle front and a dark side. The farther back a building is, the darker it is, so the front row stands out. Marina Bay Sands keeps its full light, because it leads the Singapore skyline.
- Buildings never cut into each other. Plain ones use `plain` or `block`, which keep clear of the landmarks.
- Marina Bay Sands and Jakarta have the most window lights. To add life to a city, add more lights (`lit`, `dense`), not brighter ones.
- City lights stay dim (`GLOW` in `js/city.js`, 45%), so that the fireworks and drones are the brightest things on screen.
- Keep every city navy. Only window lights, the Statue of Liberty's torch and Tokyo Tower are warm.
- The water reflects the city, the fireworks and the drones.

## Motion

- Movement belongs to the sky. The interface only fades, in 0.4s.
- Drones take off from the ground and the sides at different times, drift apart all over the sky, then gather into the letters. Each stage starts before the last one ends, so nothing stops or snaps.
- The message is always in capitals, in the sky and in its text box. Letters always use the 5x7 dots. An emoji or a letter from another alphabet is drawn beside them, about as tall, with smaller dots.
- The letters are complete five seconds after takeoff.
- A Fan is random: five large bursts close together (62 to 80% of a Single), with uneven sizes, heights and gaps. Every second one hangs lower and tucks in between its neighbours. They open one at a time, about 0.16 seconds apart, from the middle outward. Hearts take about 0.26 seconds.
- An Echo is random too: one burst as large as a Single, then four smaller ones (50 to 64%) close around it at random places and times.
- Sweep is no longer on offer, but older shows and links still play it. It is random: its sizes, heights, gaps and timing all differ, and it can start on either side.
- The place of the tap decides a random pattern, so the finale and shared links repeat it.
- A show holds up to 20 fireworks. The count shows it, as in 5/20. At 20 the count turns red, and a tap on the sky shows a red error in place of a firework.
- Fireworks play one after another: each one waits until the one before has nearly faded. After Bees the next one starts after 1.8 seconds, while the bees still fly. After a Willow it starts after 2.4 seconds, while the last trails fall. Taps are never timed. A show longer than a minute closes up.
- Start places and times are scattered, but every path is smooth. A drone never jumps, and never moves at a constant speed.
- The drone message takes at most 42% of the width of a wide sky, and 60% on a phone. Its dots are at most 6.6px apart. Long messages get more room, so that they stay readable.
- The bursts of a Fan or an Echo may overlap a little at the edges, so that each one is large. On a narrow sky the whole sequence shrinks.
- The finished message floats as one sheet, so the letters keep their shape.
- Hearts open in three layers, one after another from the outside in.
- A Crackle starts to snap 0.3 seconds after it bursts. Tiny snaps jump around each spark, and a few flash as small stars.
- Bees pop into 48 points of light that fly off in all directions. Each one draws a long curved line, wanders on its own way and sinks.
- Crosses are no longer on offer, but older links still play them.
- With reduced motion on, sparks and drones fade in and out in place.

## Sound

- Sound is on from the first click, until the visitor turns it off. It is made in the browser, with no audio files. It plays on an iPhone in silent mode too, and it starts again at the next tap after a call, a lock or another app.
- Each firework has a launch thump, a rising hiss, then a soft pop and a warm boom that comes just after the light. Faint echoes from the buildings follow.
- Keep it soft, as if heard from across the water: no sharp clicks, few high tones, and a long gentle tail.
- Bigger fireworks are louder and deeper. The sound comes from the side of the sky where the firework opens.
- Sparks add their own sound: Crackle snaps, Willow sizzles, Bees hum as they fly off, and Heart pops once for each layer.
- A phone that can vibrate gives one soft bump (10 to 18 ms) with each burst, and Crackle adds two tiny ticks. Keep it soft. It stops when the sound is off, and with reduced motion. An iPhone does not let a website vibrate.

## Words

- Short, plain and friendly. Name the action: "Preview", "Copy link".
- Spark names are one word: Peony, Willow, Heart, Crackle, Bees.
- Sequence names are one word: Single, Fan, Echo. Timing is Together or Next. An older link can still hold a pause.
- Say "firework", "show" and "drone message" everywhere. Do not swap in other words.
- No exclamation marks and no emoji in the interface.
