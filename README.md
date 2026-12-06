# news-image-20261206

[![make.fun](https://make.fun/badge/news-image-20261206.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)

The world's news of Sunday 6 December 2026 as one 1024×1024 picture: six stories of 5–6 December set
as an editorial front page, drawn from scratch by `main.ts` — a 5×7 bitmap font, raster primitives and
`zlib.deflateSync`. No network, no image files, no dependencies, one file.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# -> out/entry.png  (25,608 bytes, 1024x1024, byte-identical on every run)
```

## The stories on the page

| # | Panel | Headline | Reported by | Date |
|---|-------|----------|-------------|------|
| 1 | Kyiv and Kaniv, Ukraine | Ballistic barrage kills four | Al Jazeera / Reuters | 5 Dec 2026 |
| 2 | Strait of Hormuz | US F-16 downed over Hormuz | AP / CBS News | 4–5 Dec 2026 |
| 3 | Farasan, Saudi Arabia | Houthi missile hits Saudi port | AP | 5 Dec 2026 |
| 4 | Reko Diq, Pakistan | Eight hostages slain at mine | AP / BBC / Reuters | 5 Dec 2026 |
| 5 | Greenbelt, Maryland | Bolton gets six months in prison | NBC News / PBS / Euronews | 4–5 Dec 2026 |
| 6 | Doha, Qatar | MI6 chief warns on AI catastrophe | CBS News / AP / PBS | 5 Dec 2026 |

## Why the layout cannot break

The renderer treats the page as a contract, not a hope:

* every string is wrapped by `block()`, which **throws** if it needs more lines than its box allows,
  if any single line is wider than its box, or if a character is missing from the font table;
* every primitive honours a clip rectangle, so a pictogram physically cannot bleed into a neighbour;
* each panel recomputes where its last line of ink lands and throws if it passes the card's padding
  (`ink-bottom 236 of 256` for all six panels);
* the masthead asserts that the title, dateline and edition line do not share a pixel;
* the PNG encoder refuses to emit anything over the 1 MiB cap.

A green run is therefore a proof of fit, not an eyeball.

## Layout

```
1024 x 1024
  y   0..182   masthead: THE WORLD / SUNDAY 6 DECEMBER 2026 / 6 DECEMBER 2026 / kicker
  y 196..452   panels 1, 2     (452x256 cards, 16px gutter)
  y 462..718   panels 3, 4
  y 728..984   panels 5, 6
  y 990..1024  rule, sources, wordmark
```

Type: tags 2×, headlines 4× (28px caps), detail 2×, masthead 9× / 6×.
