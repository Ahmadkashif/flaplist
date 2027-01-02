# Status

Flaplist, first version. Checked December 31, 2026. Port 5236.

## Tests
- Unit and API: 141 passed, 20 files.
- Browser: 18 passed, 9 journeys on laptop and phone.
- `npm audit`: 0 known problems.

## Acceptance criteria
| # | Criterion (full text in `docs/PRODUCT.md`) | State | Proof |
|---|---|---|---|
| 1 | Sign-up to printed counter sheet without help | Met | `tests/e2e/journey.spec.ts`, laptop and 360 px |
| 2 | Lists in three languages become lines, unknown words stay | Met | `tests/unit/engine/list.test.ts`, browser test with an unknown thing |
| 3 | A line needs description, code, quantity, weight and value | Met | `tests/unit/engine/check.test.ts` |
| 4 | Code suggestions measured and published | Met | `README.md`, "Does it work?". Half the first answers are wrong, and the page says so |
| 5 | 40 hand-worked boxes | Met | `npm run eval`: 40 of 40 boxes, 118 of 118 lines |
| 6 | Official words, link and date beside each stop | Met | `rules/*.json`, box page, "What each country refuses" |
| 7 | Limits by weight, service and value | Met | `check.test.ts` |
| 8 | Family lists a box by phone from a link | Met | `tests/api/share.test.ts`, browser test |
| 9 | Correct, copy, delete, put back, history | Met | `tests/api/boxes.test.ts`, browser test |
| 10 | What happened warns on the next box | Met | `boxes.test.ts`, browser test |
| 11 | Isolation for every address with an id | Met | `tests/api/isolation.test.ts` |
| 12 | axe WCAG 2.1 AA at 360 and 1280 px, no outside key | Met | Browser tests visit every page. All tests run without keys |

The 40 boxes and the program have the same author. They show that the program follows the lists as we read them, not that we read them right.

On January 2, 2027 we opened the twelve postal pages behind `rules/` again. All 76 sentences we quote are on them. We could not open the export rule behind the $2,500 line (15 CFR 30.37) with our tools, so check that one by hand.

## Check before launch
- **Spanish and Tagalog.** We wrote them. A native speaker must read `rules/`, `src/engine/goods.ts` and the family's page.
- **The rules in force.** Compare `rules/*.json` with the postal service's pages on the day of launch, and after each change it announces.
- **One postal clerk's view** of the counter sheet, with a real form beside it.

## Not proven
- We don't print the postal customs form or send data to the postal service. The clerk copies from our sheet.
- Courier rules are not checked. Only the invoice is made for them.
- A country's own customs office can refuse more than the postal list. The product says so.
- The Philippine tax-free limit is left out, because we only found it second-hand.
- Stripe: the tests use a stand-in. No real payment was made.
- Mail: messages go to the outbox. No mail server was tried.
- No store or family has used it.

## Needs a lawyer
- `src/app/privacy/page.tsx` and `src/app/terms/page.tsx` are drafts and say so in the code.
- What a store owes a sender when a box is refused after our check.

## The owner must supply
Web address, mail server, contact address, Stripe keys and two prices ($49 and $99 a month), a lawyer's review, a trademark search for the name, and the three checks above.

## Sample workspace
Every screen has something in it, and the store, senders and receivers are made up. `tests/api/sample.test.ts` checks this. `tests/api/sample-days.test.ts` opens it on five days and checks that finished work falls in shop hours on days the post is open, that a packed box weighs 400 g to 1 kg more than its contents, and that no phone number can be a real one.

## Speed
Lighthouse on the production build, on one computer busy with other work. Desktop: 99 or 100 for performance on five pages. Phone setting, one run each: home 94, how it works 98, countries 92, pricing 97, method 84. The method page sends the least of the five, so its score most likely shows how busy the computer was. Accessibility, best practices and search are 100 on each page.
