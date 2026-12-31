# Design style

The look is a quiet instrument panel in front of a night sky. The controls are light, plain and small. The sky is dark and holds nearly all the color.

Follow this file for each new screen or control. The values live in `:root` in `css/style.css`. If you change one, change it here too.

## Principles

1. **The sky is always dark.** It does not follow the device's light or dark setting.
2. **One accent: navy.** Use it for the main button, the selected state and focus. Nothing else in the interface is colored.
3. **Bright color means a firework.** Spark colors appear only in the sky, the swatches and the show chart.
4. **Dots are the motif.** Spark icons, the show chart, city windows and drone letters are all made of round dots. Draw new graphics the same way.
5. **Leave things out.** One main button and short labels per card. No icons where a word works.
6. **One panel, one order.** All controls live in one panel, read from top to bottom: design a firework, your show, drone message, play. Do not split it.

## Color

### Interface

| Token | Value | Use |
|---|---|---|
| `--card` | `#f5f6f7` | Card background |
| white | `#ffffff` | Selected tile, text field |
| `--ink` | `#14161b` | Main text, large number, selected option |
| `--muted` | `#5f646e` | Secondary text, options not selected |
| `--line` | `#dfe2e7` | Hairlines and field borders |
| `--dot` | `#d3d7de` | Empty dots in the chart |
| `--navy` | `#14275a` | Main button, selected marks, focus ring |
| `--navy-press` | `#0c1a40` | Main button on hover |

Spark icons use `#e1e4e9` for empty dots and `#6b717d` for filled dots. Filled dots turn navy when the icon is selected.

### Sky

| Token | Value | Use |
|---|---|---|
| `--sky-top` | `#04070f` | Top of the sky, page background |
| middle | `#081028` | Middle of the gradient |
| `--sky-low` | `#10204a` | Horizon |
| city, far and near | `#0b1838`, `#050a18` | Skyline layers |
| drone light | `#a9c8ff` | Drone glow, with a white center |

### Sparks

| Name | Value | Name | Value |
|---|---|---|---|
| Gold | `#ffc65c` | Violet | `#a98bff` |
| Coral | `#ff7a59` | Blue | `#5b9dff` |
| Red | `#ff4560` | Mint | `#5fe0b5` |
| Pink | `#ff8fc7` | White | `#fff4e0` |

These live in `COLORS` in `js/engine.js`. Share links store a color by its position, so do not reorder or remove one. A new color also needs a new version of the share code, and old versions must still open.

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

- Card: 24px corners, 20px padding, no border or shadow. The dark sky separates it.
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
| Spark or sequence tile | A 9 × 9 dot icon over its name. Selected: white tile, navy dots. |
| Swatch | A 20px circle. Selected: 2px navy ring with a 3px gap. |
| Step heading | A muted number, then the name in ink. Labels inside a step are muted. |
| Show strip | Each firework is a pair of dot columns, 7 high. Small fills 3, medium 5, large 7. The second color sits on top. Selected: white with a navy ring. |
| Timing marks | A navy line under two fireworks means they go together. A gap before one means a pause. |
| Edit box | A white box under the strip, shown only while a firework is selected. |
| Panel footer | Always visible: the main button, then text buttons, in one row. |
| Note | A small card at the top center that leaves after 6 seconds. |

## Layout

| Width | Layout |
|---|---|
| 760px and up | Sky fills the page. The panel is 380px wide on the left, full height. Its steps scroll and its footer stays. |
| Under 760px | Sky on top (42%), the same panel below it, in the same order. |

During the finale the panel leaves and the sky fills the screen. Only one small bar stays at the bottom.

## Motion

- Movement belongs to the sky. The interface only fades, in 0.4s.
- Drones move as one flock. They lift off in a wave, fly as a ribbon, then turn into the letters. Each stage starts before the last one ends, so nothing stops or snaps.
- Drone paths start and end gently. Never use linear or random movement for a drone.
- The finished message floats as one sheet, so the letters keep their shape.
- With reduced motion on, sparks and drones fade in and out in place.

## Words

- Short, plain and friendly. Name the action: "Play the finale", "Copy link".
- Sequence names are one word: Single, Sweep, Fan, Rise, Echo. Timing is Together, Next, Pause.
- Say "firework", "show" and "drone message" everywhere. Do not swap in other words.
- No exclamation marks and no emoji in the interface.
