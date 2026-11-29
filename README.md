# makefun-news-20261128

[![make.fun](https://make.fun/badge/news-image-20261128.svg)](https://make.fun/bounty/news-image-20261128)
[![Rank](https://make.fun/badge/news-image-20261128/dinhtruyenhcmna9xari/makefun-news-20261128/rank.svg)](https://make.fun/bounty/news-image-20261128#leaderboard)
[![Reward](https://make.fun/badge/news-image-20261128/dinhtruyenhcmna9xari/makefun-news-20261128/reward.svg)](https://make.fun/bounty/news-image-20261128#leaderboard)

The World in One Day: a program that draws one image summing up world news on Saturday 28 November 2026. Entry for make.fun bounty news-image-20261128.

## What it does

`main.ts` (Node.js, standard library only) draws a 1024x1024 newspaper front page and writes it to `/output/entry.png`. No network, no dependencies, deterministic: the same input always produces the same bytes.

The page covers 11 stories from 10 regions: elections in Taiwan and Victoria, the Falklands oil ruling, the Kunar school blast, the Ukraine war, a cyberattack on Britain's welfare services, Gaza, the California quake, Albania, OpenAI vs Apple, the Dimorphos crater, and the 100th Thanksgiving parade.

## Run it

```sh
node main.ts
```

It writes `entry.png` to `$MAKEFUN_OUTPUT_DIR` (default `/output`, falling back to `out/entry.png`).

---
Built for [make.fun](https://make.fun/?ref=3kmyt5xq&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
