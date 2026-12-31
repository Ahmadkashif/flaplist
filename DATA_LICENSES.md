# Data, fonts and code we use

## In this repository
| What | Where | Licence | Words of the licence |
|---|---|---|---|
| USPS International Mail Manual | Short quotes with links and the day we read them, in `rules/` | US postal rules, quoted briefly as the source of each check | We show the official words so a person can check ours. Flaplist has no tie to the postal service |
| Layout of PS Form 2976-R | Block numbers and names only, in `src/engine/papers.ts` | Facts. The form isn't copied or printed | |
| Our list of 248 goods, with questions in three languages | `src/engine/goods.ts`, `src/engine/asks.ts` | Written for this product | |
| Atkinson Hyperlegible Next and Allerta Stencil fonts | `public/fonts/`, cut down to the letters we use | SIL Open Font License 1.1 | "The OFL allows the licensed fonts to be used, studied, modified and redistributed freely as long as they are not sold by themselves." Full text in `public/fonts/` |
| Families, boxes and stores in samples, tests and pictures | `src/product/seed.ts`, `eval/`, `tests/` | Made up for this product | |
| Drawings | `src/product/goods-art.tsx`, `brand/` | Drawn for this product | |

## Not in this repository
`npm run reference` downloads two public lists and builds a search file in your own data folder. The product works without it.

| What | From | Licence | Words of the licence |
|---|---|---|---|
| Schedule B, 2026: official export codes and their text | [US Census Bureau](https://www.census.gov/foreign-trade/schedules/b/) | US government work | 17 U.S.C. 105(a): "Copyright protection under this title is not available for any work of the United States Government" |
| Search references: everyday words and the heading each belongs to | [UK Trade Tariff](https://www.trade-tariff.service.gov.uk/api/v2/search_references) | [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) | "You are free to: copy, publish, distribute and transmit the Information; adapt the Information; exploit the Information commercially and non-commercially" |

Contains public sector information licensed under the Open Government Licence v3.0. The method page credits both lists.

**Code packages.** Next.js, React, better-auth, better-sqlite3, pdf-lib, fflate, nodemailer, stripe, zod and what they need. Licences are MIT, Apache-2.0, ISC, BSD, 0BSD, MIT-0, MPL-2.0 (lightningcss), LGPL-3.0-or-later (the libvips library inside sharp, used unchanged) and CC-BY-4.0 (caniuse-lite data). No package is limited to non-commercial use.
