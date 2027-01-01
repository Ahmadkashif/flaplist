import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { pdfText } from "../unit/engine/pdf-text";
import { checkPage, lastMail, linkIn, newEmail, openMenu, password, signIn, signUp } from "./helpers";

type Start = { to: string; lang?: string; kind?: string; service?: string; text?: string; names?: boolean };
async function startBox(page: Page, b: Start) {
  await page.goto("/app/new");
  await page.getByLabel("Where is it going?").selectOption(b.to);
  await page.getByLabel("The family's language").selectOption(b.lang ?? "English");
  await page.getByLabel("Is it a gift or a sale?").selectOption(b.kind ?? "Gift");
  await page.getByLabel("Service").selectOption(b.service ?? "Priority Mail International");
  await page.getByLabel("What is in it?").fill(b.text ?? "");
  if (b.names !== false) {
    await page.getByText("Add names and addresses now").click();
    for (const [who, first, city, phone] of [["Who is sending", "Ana", "Los Angeles", "213-555-0100"], ["Who gets it", "Benjamín", "Cobán", "213-555-0101"]]) {
      const g = page.getByRole("group", { name: who });
      await g.getByLabel("Last name").fill("Núñez"); await g.getByLabel("First name").fill(first); await g.getByLabel("Telephone").fill(phone);
      await g.getByLabel("Address", { exact: true }).fill("1 Example St"); await g.getByLabel("City").fill(city);
    }
  }
  await page.getByRole("button", { name: "Start the box" }).click();
  await page.waitForURL(/\/app\/b\/.+/);
}
const stands = (page: Page) => page.locator(".stand h2");
async function made(page: Page, where: string) { const f = page.getByLabel("Made in").first(); await f.fill(where); await f.press("Enter"); }
async function fetched(page: Page, link: string | RegExp) {
  const got = page.waitForEvent("download");
  await page.getByRole("link", { name: link }).first().click();
  const d = await got;
  return { name: d.suggestedFilename(), bytes: readFileSync(await d.path()) };
}
async function printed(page: Page, button: string) {
  const at = page.locator(".paper", { has: page.getByRole("button", { name: button }) });
  await at.getByRole("button").click();
  const href = await at.getByRole("link", { name: "Open it" }).getAttribute("href"), res = await page.request.get(href!);
  expect(res.status()).toBe(200);
  return pdfText(await res.body()).replace(/\s+/g, " ");
}

test("from sign-up to a box that came back, then invite, reset, export and delete", async ({ page, browser }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  const email = await signUp(page);
  await expect(page.getByRole("heading", { name: "Start your first box" })).toBeVisible();
  await startBox(page, { to: "Philippines", lang: "Tagalog", text: "3 camisetas $8\n1 shampoo $4", names: false });
  await expect(stands(page)).toHaveText("1 can't go");
  await checkPage(page);

  // The family finishes the list on its own phone, without an account.
  await page.getByRole("button", { name: "Make a link" }).click();
  const link = (await page.locator("[data-part=share] code").textContent())!, other = await browser.newContext(), theirs = await other.newPage();
  await theirs.goto(link);
  await expect(theirs.getByRole("heading", { level: 1 })).toHaveText("Ang kahon mo papuntang Pilipinas");
  await expect(theirs.getByText("Bawal ipadala.")).toBeVisible();
  await checkPage(theirs);
  for (const [name, title] of [["English", "Your box to the Philippines"], ["Español", "Su caja para Filipinas"]]) {
    await theirs.getByRole("button", { name, exact: true }).click();
    await expect(theirs.getByRole("heading", { level: 1 })).toHaveText(title);
  }
  await theirs.getByRole("button", { name: "Sacar: 1 shampoo" }).click();
  await expect(theirs.locator(".line")).toHaveCount(1);
  await theirs.getByLabel("¿Qué hay en la caja?").fill("2 toallas de algodón $6");
  await theirs.getByRole("button", { name: "Añadir a mi lista" }).click();
  await expect(theirs.locator(".line")).toHaveCount(2);
  for (let i = 0; i < 6; i++) {
    const q = theirs.locator(".line").first().locator(".ask .picks").first();
    if (!(await q.isVisible())) break;
    const before = await theirs.locator(".line").first().innerText();
    await q.getByRole("button").first().click();
    await expect.poll(() => theirs.locator(".line").first().innerText()).not.toBe(before);
  }
  await theirs.getByRole("button", { name: "Enviar mi lista a la tienda" }).click();
  await expect(theirs.getByText("La tienda ya tiene su lista.")).toBeVisible();
  await checkPage(theirs);

  // Back at the counter: the country of origin for all, names, then ready.
  await page.reload();
  await expect(page.getByText(/^They finished on/)).toBeVisible();
  await page.getByLabel(/no country yet/).fill("Mexico");
  await page.getByRole("button", { name: "Fill them in" }).click();
  await expect(stands(page)).toHaveText(/to answer|Names and addresses/);
  for (const [who, first] of [["Who is sending", "Ana"], ["Who gets it", "Ben"]]) {
    const g = page.getByRole("group", { name: who });
    await g.getByLabel("Last name").fill("Núñez"); await g.getByLabel("First name").fill(first); await g.getByLabel("Telephone").fill("213-555-0100"); await g.getByLabel("Address", { exact: true }).fill("1 Example St"); await g.getByLabel("City").fill("Manila");
  }
  await page.getByRole("button", { name: "Save names and addresses" }).click();
  await expect(stands(page)).toHaveText("Read it back, then mark ready");
  await page.getByText("Weight, size and service").click();
  await page.getByLabel("Weight of the packed box").fill("12 lb 4 oz");
  await page.getByLabel("Size in inches").fill("18 x 14 x 12");
  await page.getByRole("button", { name: "Save box details" }).click();
  await expect(page.locator(".stand dl")).toContainText("12 lb 4 oz");
  await page.getByRole("button", { name: "Mark ready" }).click();
  await expect(stands(page)).toHaveText("Ready to go");
  const sheet = await printed(page, "Counter sheet");
  for (const w of ["Núñez", "$8.00", "$6.00", "$36.00", "12 lb 4 oz", "Cotton terry towels"]) expect(sheet).toContain(w);
  expect(await printed(page, "List to sign")).toContain("Mi lista de la caja 1");
  expect(await printed(page, "Courier invoice")).toContain("Pro forma invoice");
  expect((await fetched(page, "File for shipping software")).bytes.toString()).toContain("Mexico");

  // Sent, then sent back. The next box with the same thing is warned.
  await page.getByRole("button", { name: "Mark as sent" }).click();
  await expect(stands(page)).toHaveText(/^Sent 2/);
  expect((await theirs.goto(link))!.status()).toBe(200);
  await expect(theirs.getByRole("button", { name: /Sacar/ })).toHaveCount(0);
  await page.getByRole("button", { name: "It came back" }).click();
  await page.getByLabel("What did customs say?").fill("Towels were not on the list");
  await page.getByLabel("Cotton terry towels").check();
  await page.getByRole("button", { name: "Save what happened" }).click();
  await expect(stands(page)).toHaveText("Sent back");
  await checkPage(page);
  await page.getByRole("button", { name: "Copy for a new box" }).click();
  await expect(page.getByText("Box 1 was sent back over this")).toBeVisible();
  await page.goto("/app/came-back");
  await expect(page.getByText("Towels were not on the list")).toBeVisible();
  await checkPage(page);
  await page.goto("/app/papers");
  await expect(page.locator(".plainlist li")).toHaveCount(3);
  await checkPage(page);

  await openMenu(page);
  await page.getByRole("link", { name: "Files" }).click();
  await page.waitForURL("**/app/files");
  await page.getByLabel("File").setInputFiles({ name: "permit.csv", mimeType: "text/csv", buffer: Buffer.from("item,number\npermit,12\n") });
  await page.getByRole("button", { name: "Upload" }).click();
  expect((await fetched(page, "permit.csv")).name).toBe("permit.csv");
  await checkPage(page);

  // Invite a colleague, who joins from the link in the message.
  const guest = newEmail("guest");
  await openMenu(page);
  await page.getByRole("link", { name: "Store", exact: true }).click();
  await page.getByLabel("Email of the person to invite").fill(guest);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(guest)).toBeVisible();
  await theirs.goto(linkIn(lastMail(guest)));
  await expect(theirs.getByRole("heading", { name: "Join Corner Shop" })).toBeVisible();
  await theirs.getByLabel("Your name").fill("Guest");
  await theirs.getByLabel("Password").fill(password);
  await theirs.getByRole("button", { name: "Create account and join" }).click();
  await expect(theirs.getByRole("heading", { name: "1 box being listed" })).toBeVisible();
  await theirs.goto("/app/settings");
  await expect(theirs.getByRole("button", { name: "Delete workspace" })).toHaveCount(0); await expect(theirs.getByText("An owner can change it.")).toBeVisible();
  await other.close();

  // Forget the password, reset it from the message, and find the work still there.
  await openMenu(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");
  await page.goto("/forgot");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email)));
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password");
  await expect(page.getByRole("heading", { name: "1 box being listed" })).toBeVisible();
  await page.goto("/app/history");
  await checkPage(page);
  // The zone came from the browser when the workspace was made.
  await page.goto("/app/settings"); const zone = page.getByRole("combobox", { name: "Time zone" }); await expect(zone).toHaveValue(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone));
  await zone.selectOption("America/Los_Angeles"); await page.getByRole("button", { name: "Save time zone" }).click(); await expect(page.getByText("Saved.")).toBeVisible(); await page.reload(); await expect(zone).toHaveValue("America/Los_Angeles");
  expect((await fetched(page, "Download everything")).name).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete workspace" }).click();
  await page.getByRole("button", { name: "Yes, delete workspace" }).click();
  await page.waitForURL("**/welcome");
  expect((await page.goto(link))!.status()).toBe(404);
  // The browser reports that last 404 itself.
  expect(errors.filter((e) => !/404/.test(e))).toEqual([]);
});

// Between them these take every country, language, kind, service and outcome through an ordinary box.
const trips = [
  { to: "Philippines", lang: "Tagalog", good: "2 tuwalya na koton $5", bad: "1 shampoo $4", why: "Liquids can't go to the Philippines", list: "Listahan ko ng kahon 1, papuntang Pilipinas", end: "It arrived", word: "Delivered" },
  { to: "Mexico", lang: "Español", good: "2 toallas de algodón $5", bad: "1 beef jerky $4", why: "Meat and anything made from pork", list: "Mi lista de la caja 2, a México", end: "Customs held it", word: "Held by customs" },
  { to: "Guatemala", lang: "Español", service: "First-Class small packet, up to 4 lb", good: "2 toallas de algodón $5", bad: "2 biberones $4", why: "Baby bottles can't go", list: "Mi lista de la caja 3, a Guatemala", end: "It came back", word: "Sent back" },
  { to: "Dominican Republic", lang: "Español", kind: "Goods sold", good: "2 toallas de algodón $5", bad: "1 gold necklace $90", why: "Cash, gold, silver", list: "Mi lista de la caja 4, a República Dominicana", end: "It arrived", word: "Delivered" },
  { to: "Jamaica", lang: "English", good: "2 cotton bath towels $5", bad: "1 honey $4", why: "can't go to Jamaica by mail", list: "My list for box 5, to Jamaica", end: "It arrived", word: "Delivered" },
  { to: "Ghana", lang: "English", kind: "Goods sold", good: "2 cotton bath towels $5", bad: "1 used phone $40", why: "used phone, tablet or other device", list: "My list for box 6, to Ghana", end: "It came back", word: "Sent back" },
];
test("an ordinary box to each country", async ({ page }) => {
  test.setTimeout(180_000);
  await signUp(page);
  for (const t of trips) {
    await startBox(page, { ...t, text: `${t.bad}\n${t.good}` });
    const bad = page.locator(".line").first();
    await expect(bad.locator(".flag.stop").first(), t.to).toContainText(t.why);
    await bad.getByRole("button", { name: /^Take out/ }).click();
    await expect(page.locator(".line")).toHaveCount(1);
    await expect(page.locator(".line")).toContainText("Cotton terry towels");
    await made(page, "India");
    await expect(stands(page), t.to).toHaveText("Read it back, then mark ready");
    await page.getByRole("button", { name: "Mark ready" }).click();
    await expect(stands(page)).toHaveText("Ready to go");
    const sheet = await printed(page, "Counter sheet");
    for (const w of [t.to, "Benjamín", "Cobán", "$10.00", t.kind ? "Merchandise" : "Gift"]) expect(sheet, `${t.to}: ${w}`).toContain(w);
    expect(await printed(page, "List to sign")).toContain(t.list);
    expect(await printed(page, "Courier invoice")).toContain(t.kind ? "Commercial invoice" : "Pro forma invoice");
    await page.getByRole("button", { name: "Mark as sent" }).click();
    await expect(stands(page)).toHaveText(/^Sent 2/);
    await page.getByRole("button", { name: t.end }).click();
    if (t.end !== "It arrived") { await page.getByLabel("What did customs say?").fill("Opened and checked"); await page.getByLabel("Cotton terry towels").check(); }
    await page.getByRole("button", { name: "Save what happened" }).click();
    await expect(stands(page)).toHaveText(t.word);
  }
  await page.goto("/app");
  await expect(page.locator(".shelf li")).toHaveCount(6);
  await page.getByLabel("Find a family, city or box number").fill("Ghana");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await expect(page.locator(".shelf li")).toHaveCount(1);
});

test("a thing we don't know, a paper, and a rule that doesn't fit", async ({ page }) => {
  await signUp(page);
  await startBox(page, { to: "Mexico", text: "1 zorbleflux $12\nclothes $5" });
  const odd = page.locator(".line").first(), vague = page.locator(".line").nth(1);
  await expect(vague).toContainText("too wide for customs");
  await odd.getByLabel("Your own words, in English").fill("Plastic measuring scoop");
  await odd.getByLabel("Tariff code, six digits").fill("392410");
  await odd.getByRole("button", { name: "Save these words" }).click();
  await expect(odd.getByRole("heading")).toHaveText("Plastic measuring scoop");
  await vague.getByLabel("Find it in our list").fill("toalla");
  await vague.getByRole("button", { name: /towel/i }).first().click();
  await expect(vague.getByRole("heading")).toHaveText(/towel/i);
  await page.getByLabel("Add more things").fill("1 beef jerky $4");
  await page.getByRole("button", { name: "Add to the box" }).click();
  const jerky = page.locator(".line").nth(2);
  await jerky.getByRole("button", { name: "This rule doesn't fit" }).first().click();
  await jerky.getByLabel("Why it doesn't fit").fill("It is a toy shaped like jerky");
  await checkPage(page);
  await jerky.getByRole("button", { name: "Save with my name" }).click();
  await expect(jerky.locator(".flag.done")).toContainText("It is a toy shaped like jerky");
  await jerky.getByRole("button", { name: "Decide again" }).click();
  await expect(jerky.locator(".flag.stop").first()).toBeVisible();
  await jerky.getByRole("button", { name: /^Take out/ }).click();
  await page.getByText("1 taken out").click();
  await page.getByRole("button", { name: "Put it back" }).click();
  await expect(page.locator(".line")).toHaveCount(3);
});

test("try the sample without an account", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await page.getByRole("button", { name: "Try it with sample data" }).click();
  await page.waitForURL("**/app");
  await expect(page.getByText("This is a sample store")).toBeVisible();
  const all = await page.locator(".shelf li > a").evaluateAll((a) => a.map((x) => x.getAttribute("href")!));
  expect(all.length).toBeGreaterThan(4);
  for (const path of ["/app", ...all, "/app/new", "/app/came-back", "/app/papers", "/app/files", "/app/history", "/app/settings"]) { await page.goto(path); await checkPage(page); }
  await page.goto("/app/papers");
  const href = await page.locator(".plainlist a").first().getAttribute("href");
  expect(pdfText(await (await page.request.get(href!)).body())).toMatch(/SAMPLE|MUESTRA/);
});

test("the carton on the home page answers for each country, and the typed list is checked", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "List a box free" }).first()).toBeInViewport({ ratio: 1 });
  const said = new Set<string>();
  for (const to of ["Philippines", "Mexico", "Guatemala", "Dominican Republic", "Jamaica", "Ghana"]) {
    const place = page.getByRole("radio", { name: to });
    await place.check({ force: true });
    await expect(place).toBeChecked();
    said.add((await page.locator(".thing .name").allInnerTexts()).join("|"));
    await expect(page.locator(".shipto .count")).toContainText("can't go");
  }
  expect(said.size).toBeGreaterThan(3);
  await page.getByRole("button", { name: /^Honey/ }).click();
  await expect(page.locator(".because")).toContainText("Honey.");
  await page.getByLabel("What is in the box?").fill("2 toallas de algodón\n1 honey");
  await page.getByLabel("Going to").selectOption("Jamaica");
  await expect(page.locator(".read li")).toHaveCount(2);
  await expect(page.locator(".read li").nth(0)).toContainText("6302.60");
  await expect(page.locator(".read li").nth(1)).toContainText("Can't go.");
  await checkPage(page);
});

test("the menu takes one row", async ({ page }) => {
  for (const path of ["/", "/app"]) {
    await page.goto("/");
    if (path === "/app") { await page.getByRole("button", { name: "Try it with sample data" }).click(); await page.waitForURL("**/app"); }
    expect((await page.locator("header").first().boundingBox())!.height).toBeLessThan(80);
    await openMenu(page);
    await checkPage(page);
  }
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("a visitor can send a message", async ({ page }) => {
  await page.goto("/contact");
  await page.getByLabel(/name/i).first().fill("Visitor");
  await page.getByLabel(/email/i).first().fill("visitor@example.com");
  await page.locator("textarea").fill("Will you add El Salvador?");
  await page.locator("form button[type=submit]").click();
  await expect(page.getByRole("status")).not.toHaveText("");
});

test("every page is accessible and fits the screen, and its links work", async ({ page, request }) => {
  test.setTimeout(150_000);
  const links = new Set<string>();
  for (const path of ["/", "/how-it-works", "/countries", "/pricing", "/method", "/help", "/contact", "/privacy", "/terms", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"]) {
    await page.goto(path); await checkPage(page);
    expect(await page.locator("body").textContent(), path).not.toMatch(/gambl|lotter|poker|casino/i);
    for (const h of await page.locator("a[href^='/']").evaluateAll((a) => a.map((x) => x.getAttribute("href")!))) links.add(h.split("#")[0]);
  }
  for (const l of [...links, "/sitemap.xml", "/robots.txt", "/share.png"].filter(Boolean)) expect((await request.get(l)).status(), l).toBeLessThan(400);
  await signUp(page);
  for (const path of ["/app", "/app/new", "/app/came-back", "/app/papers", "/app/files", "/app/history", "/app/settings", "/app/account"]) { await page.goto(path); await checkPage(page); }
});
