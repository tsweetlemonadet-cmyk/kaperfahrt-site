# Kleinod Games website

English studio homepage and three game pages. No build step or runtime dependencies.

| Route | Content |
| --- | --- |
| `/` | One evening, three games: a full-screen scene per game, then studio and news |
| `/kaperfahrt/` | Kaperfahrt with trailer, the 23 captains, roadmap and Steam links |
| `/infect-everything/` | Infect Everything, with a small browser toy on the illustrated map |
| `/nobody-survives-midnight/` | Nobody Survives Midnight and the three Endstation 04 captures |
| `/launch-check/` | Launch Check service page with example report, terms and privacy. Adds `assets/launch-check.css` to the shared stylesheet |
| `/press.html` | Kaperfahrt press kit, retained at its existing address |
| `/games-like-sid-meiers-pirates.html` | Kaperfahrt comparison article, retained at its existing address |
| `/impressum.html` | Legal and privacy notice |

All pages share `assets/site.css`. Fonts are self-hosted in `assets/fonts`, so no page
calls a third party. Scripts are optional: without them, without WebGL or with
reduced motion the pages show still pictures.

| Script | Does |
| --- | --- |
| `assets/js/world.js` | Paints the living scenes on one WebGL canvas. Sections marked `data-scene` are the scenes; append `?t=6` to freeze time for screenshots |
| `assets/js/home.js` | The evening line at the bottom of the homepage |
| `assets/js/game.js` | Looping clips and the captain picker on the Kaperfahrt page |
| `assets/js/outbreak.js` | The outbreak toy: people walk the streets, one click bites the first |
| `assets/js/lamp.js` | The lantern on the Endstation 04 pictures |

To add news to the homepage, copy one of the three entries under "Fresh from the
shipyard" in `index.html` and drop the oldest.

Run `python -m http.server 8000` from the repository root and open
`http://localhost:8000` to test links and pages locally. The legacy homepage
anchors `/#launch` and `/#trailer` redirect to their Kaperfahrt sections in
JavaScript. The same content remains available from the Kaperfahrt page
without JavaScript.

GitHub Pages publishes from the root of `main` to `kleinodgames.com`. Keep
`CNAME`, `robots.txt`, and the existing public paths intact. When adding a
game page, update its listing on the homepage and add its URL to `sitemap.xml`.
Do not add Steam buttons for a game until its store page is publicly reachable.
The Infect Everything title art, illustrated map, and case photo are not gameplay.
The three Endstation 04 views on Nobody Survives Midnight are in-game captures.
