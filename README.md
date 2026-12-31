# 1-New-Year-Fireworks

Design your own fireworks, launch them over a night sky, and finish with a message written in drones.

Open `index.html` in a browser. There is nothing to install or build, and any static host can serve the folder.

- `index.html`, `css/style.css`: the page and its look. Read [DESIGN.md](DESIGN.md) before you change either.
- `js/dots.js`: the spark icons and the drone letters.
- `js/engine.js`: fireworks, launch sequences, drones, sky and sound.
- `js/city.js`: the 3D skylines (Singapore, Tokyo, New York, Sydney, Abu Dhabi, Jakarta) and the water.
- `js/export.js`: saves a show as a video or a GIF, in the browser.
- `js/mp4.js`: builds the MP4 file. The browser's own recorder is only the backup, because it can get stuck in Safari.
- `js/count.js`: counts visits and fireworks (see below).
- `js/aac/`: a sound encoder for videos, for browsers that have none (see its README).
- `js/app.js`: controls, the show editor, the finale, saving and share links.

A share link holds the whole show, with the message and the sender's name if there is one, so anyone with the link can read them. The visitor's own show is saved only in their browser.

The font is Geist Mono, under the license in `fonts/LICENSE.txt`.

## Counting

The live site counts visits and fireworks in a Supabase project named `fireworks-maker`. It stores a random ID for each visit, the start time and the number of fireworks made. It stores no name, message, location or device. A visit is one browser tab, and a reload is the same visit. Undo does not lower the number.

The site can only add to the count. Only the owner of the project can read it, in the Supabase SQL editor:

```sql
select * from stats.totals;
select * from stats.daily;
```
