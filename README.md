# Flaplist

Flaplist turns what a family says is in the box into a customs list. A pack-and-ship store types or pastes the contents in English, Spanish or Tagalog. Each thing gets a plain description, a six-digit tariff code, a weight and a value, and is checked against the postal rules of the country it goes to. It isn't a postal form, and it can't promise that a box will pass. The sender signs, and customs decides.

![One box](docs/screenshots/box.png)

Six countries: Philippines, Mexico, Guatemala, Dominican Republic, Jamaica and Ghana. Sent from the United States by US mail.

## Run it
Needs Node 24 or newer.

```sh
npm ci
npm run dev          # http://127.0.0.1:5236
```

The database is made on first start. "Try it with sample data" on the home page opens a made-up store without an account. `npm run seed` makes a sample account you can sign in to.

For production: copy `.env.example` to `.env`, fill in what you need, then run `npm run build && npm start`, or `docker compose up --build`. `GET /api/health` answers 200 when the app and database work.

| Without this | What happens |
|---|---|
| `npm run reference` | Codes come from our own 248 goods only. With it, the store can also search the official export codes by everyday words. It downloads about 4 MB of public lists into your data folder. With Docker: `docker compose exec app npm run reference` |
| `SMTP_URL` | Messages stay in an outbox: `npm run outbox` |
| Stripe keys | Everyone is on the free trial, and no payment page is shown |
| `CONTACT_EMAIL` | Contact page messages go to the outbox |

## Tests
```sh
npm run typecheck
npm test                       # engine, papers, API, isolation between stores
npx playwright install chromium
npm run test:e2e               # laptop and phone, with accessibility checks. PW_CHANNEL=chrome uses installed Chrome
npm run eval                   # the 40 boxes below
```

## Does it work?
**40 boxes worked by hand.** We wrote 40 made-up boxes with 118 things in them, and wrote down from the postal rules whether each thing may go before running the program (`eval/boxes.ts`). Flaplist gave the same answer for all 118. The same person wrote the boxes and the program, so this shows that the rules are applied as we read them, not that we read them right.

**Finding a tariff heading.** The UK tariff publishes everyday words with the heading each belongs to. We kept half of the list aside and used that half once, 2,862 words.

| Way of finding it | Right heading first | Right heading in the first five | No answer |
|---|---|---|---|
| Our goods, then the optional index | 1,436 (50%) | 2,133 (75%) | 151 |
| The optional index alone | 1,420 (50%) | 2,106 (74%) | 163 |
| Plain word search in the official text | 1,145 (40%) | 1,742 (61%) | 208 |
| Our goods alone, which is what you get without the index | 309 (11%) | 337 (12%) | 1,754 |

Read this with care. Most of the test words are things no family sends. Half the first answers are wrong, so a person reads the description before saving a code. The list has changed by a few goods since that test.

## Changing a rule
Each country has a file in `rules/`, with the official words, the link and the day we read them. Change the record, set `checked` to today, run `npm test`, then build and restart. A new country is a new file with the same fields, plus its line in `src/engine/rules.ts`.

## Where things are
| Folder | What |
|---|---|
| `src/engine` | Reading a list, goods, checks, papers. Plain TypeScript, no framework |
| `src/product`, `src/client`, `src/app` | Screens and API |
| `src/server` | Accounts, stores, plans, mail, files |
| `rules` | Dated postal rules |
| `migrations` | Database changes, run on start |
| `eval` | The 40 boxes and the heading test |
| `brand` | Logo and colours |

## Backup and restore
`npm run backup` copies the database, files and secret to `backups/<time>`. It is safe while the app runs. To restore, stop the app, put those files in `DATA_DIR`, and start it again. Test a restore before you have customers.

See `STATUS.md` for what is proven and what isn't, `docs/PRODUCT.md`, `docs/MARKET.md` and `DATA_LICENSES.md`.

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
