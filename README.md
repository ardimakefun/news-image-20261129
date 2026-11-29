[![make.fun · news-image-20261129](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/ardimakefun/news-image-20261129/rank.svg)](https://make.fun/bounty/news-image-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/ardimakefun/news-image-20261129/reward.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)

# The World in One Day — Sunday 29 November 2026

A one-image world newspaper for the [news-image-20261129](https://make.fun/bounty/news-image-20261129) bounty on make.fun: "Sum up 29 November's world news in one image".

## What it is

A procedurally rendered 1024×1024 PNG front page covering **13 stories**
first reported on **Sunday 29 November 2026**:

- **Lead:** Spain votes in a snap election — PP leads the polls, Vox eyes a first government role since Franco
- **Europe:** Swiss vote on easing arms exports (polls 49% yes, 48% no)
- **Middle East:** Israel unity talks begin (Netanyahu offers Eisenkot first turn as PM) · 8 nations urge a Palestine vote in early 2027 · tanker burns after a mine strike east of the Strait of Hormuz
- **Asia:** Philippines challenges a Chinese research ship in its northern EEZ · Taiwan: KMT holds Taipei, DPP doubles to 10 seats
- **Oceania:** NZ PM Luxon in coalition talks with the Opportunity Party · Victoria: Coalition ends 12 years of Labor, Jess Wilson to be first elected woman premier
- **Americas:** Magnitude 5.0 quake hits Los Angeles · Honduras bus crash kills 9 · Beach Boys' Mike Love dies at 85 · Minnesota Uber driver Mohamed Yusuf dies of attack injuries

## Date honesty

Stories 1–5 happened on 29 November itself; stories 6–13 report events of
Saturday 28 November that were first reported on 29 November — which the
rules count as the day's news. No winner is claimed for the Spanish election
or the Swiss referendum: the research was done before polls closed, so the
page reports only that voting took place and what was at stake. Victoria
uses the early ABC projection (Coalition at least 49 of 88 seats), not
later tallies. All facts come from `research-20261129.md` in the work
directory (AP, Reuters, BBC, Al Jazeera, ABC, Xinhua, USGS).

## How it is built

`main.ts` (TypeScript, Node 22, standard library only) draws everything
itself: its own PNG encoder (raw scanlines + `node:zlib` deflate + a
hand-written CRC32 table), its own 5×7 bitmap font, a procedural RGB
canvas, and one small pictogram per story. No network, no clock, no
unseeded randomness — the output is fully deterministic (three runs produce
identical sha256).

Run it:

```
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

## Sources

AP, Reuters, BBC, Al Jazeera, ABC, Xinhua, USGS.

## License

MIT — see `LICENSE`.
