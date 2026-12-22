# Kleinod Games website

Static English studio homepage and three separate game pages. No build step or runtime dependencies.

| Route | Content |
| --- | --- |
| `/` | Studio and game directory |
| `/kaperfahrt/` | Existing Kaperfahrt landing page, trailer and Steam links |
| `/infect-everything/` | Infect Everything introduction |
| `/nobody-survives-midnight/` | Nobody Survives Midnight introduction |
| `/launch-check/` | Launch Check service page with example report, terms and privacy |
| `/press.html` | Kaperfahrt press kit, retained at its existing address |
| `/games-like-sid-meiers-pirates.html` | Kaperfahrt comparison article, retained at its existing address |
| `/impressum.html` | Existing legal and privacy notice |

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
