import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PAGES } from "./pages";
import { CALL_BOOKED_EVENT, CONTACT_AREA } from "../lib/contact";
import { PRICE } from "../lib/home";
import {
  AUDIT_CHECKOUT_URL,
  AUDIT_HREF,
  AUDIT_PAID_PATH,
  CAL_LINK,
  CALL_HREF,
  EMAIL,
  PRICING,
} from "../lib/site";

/**
 * The funnel rule (website-plan.md §1): every page reaches the sale in one
 * click, and the free check's form still submits through to its confirmation.
 *
 * REPOINTED 2026-11-29 with the conversion redesign. The rule used to be
 * "one click to /free-check"; the sale is now the audit, with a call as the
 * alternative, so the test asks for a visible link to either. The hrefs come
 * from lib/site.ts, so this keeps passing, and keeps meaning the same thing,
 * on the day a checkout or booking link replaces the /contact fallbacks.
 */

const SALE_LINKS = `a[href="${AUDIT_HREF}"], a[href="${CALL_HREF}"]`;

for (const page of PAGES) {
  test(`${page.path} reaches the audit or a call in one click`, async ({ page: pw }) => {
    await pw.goto(page.path);
    // Filter to visible BEFORE .first(): the header's desktop pair is hidden
    // at phone width while the pill beside the menu button is showing. Any
    // visible link satisfies the rule; zero visible links is the regression.
    const links = pw.locator(SALE_LINKS).filter({ visible: true });
    await expect(
      links.first(),
      `${page.path} should have a visible link to the audit or a call`
    ).toBeVisible();
  });
}

test("the home fold asks for the audit and offers a call", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator("main section").first();
  await expect(hero.locator(`a[href="${AUDIT_HREF}"]`)).toBeVisible();
  await expect(hero.locator(`a[href="${CALL_HREF}"]`)).toBeVisible();
  await expect(hero).toContainText("one-time");
});

test("the free-check form prefills its website field from ?site=", async ({ page }) => {
  // The home hero handed its domain over this way until 2026-11-29. The fold
  // no longer takes a domain, but the param is still how a link (an email, an
  // ad) hands one to the form, so the prefill keeps its test.
  await page.goto("/free-check/?site=bluequarrygrowth.example.com");
  // Normalised on arrival: people type a bare hostname, and the field it lands
  // in is type=url.
  await expect(page.locator("#website")).toHaveValue(
    "https://bluequarrygrowth.example.com"
  );
});

test("a ?site= value that is not a domain never reaches the field", async ({
  page,
}) => {
  await page.goto('/free-check/?site="><script>alert(1)</script>');
  await expect(page.locator("#website")).toHaveValue("");
  // The honeypot stays empty too: prefill must never trip our own bot trap.
  await expect(page.locator("#company_website")).toHaveValue("");
});

test("free-check form fills, submits, and confirms", async ({ page }) => {
  // Stub the Supabase insert so CI runs never write real rows to the leads
  // queue; the form's real submit path is still exercised.
  await page.route("**/rest/v1/leads", (route) =>
    route.fulfill({ status: 201, body: "" })
  );
  await page.goto("/free-check/");

  await page.fill("#business", "Bluequarry Growth (test)");
  await page.fill("#website", "https://bluequarry-test.example.com");
  await page.fill("#area", "Oakland, CA");
  await page.fill("#description", "B2B marketing for seed-stage startups.");
  await page.fill("#email", "founder@bluequarry-test.example.com");
  await page.getByRole("button", { name: "Run my free AI visibility check" }).click();

  const confirmation = page.getByTestId("free-check-confirmation");
  await expect(confirmation).toBeVisible();
  await expect(confirmation).toContainText("running your check");
  await expect(confirmation).toContainText("1–2 business days");
});

/* ---- /contact (rebuilt 2026-11-30) ---------------------------------------
   Both conversion buttons land on its form while their real destinations do
   not exist, so the form is now the sale's last step. These pin the three
   things that would lose a request without anyone noticing: the choice the
   button asked for, the row the queue will accept, and a failure that says
   so. Every submit is stubbed, so CI never writes to the live queue. */

/**
 * The anon INSERT grant, read from the SQL that sets it. A column outside it
 * fails the whole insert with 42501 and the visitor sees "That didn't send",
 * so the form may post only these. Reading the file rather than retyping the
 * list means the two cannot drift.
 */
const ANON_INSERT_COLUMNS = (() => {
  const sql = readFileSync(join(__dirname, "..", "scripts", "harden-leads-rls.sql"), "utf8");
  const grant = sql.match(/grant insert \(([^)]+)\)\s+on public\.leads to anon/i);
  if (!grant) throw new Error("no anon INSERT grant found in scripts/harden-leads-rls.sql");
  return grant[1].split(",").map((c) => c.trim());
})();

const choice = (page: Page, id: string) => page.locator(`input[name="intent"][value="${id}"]`);
/* Each choice has its own form (2026-12-04), so its fields carry its name. */
const field = (page: Page, intent: string, name: string) => page.locator(`#${intent}-${name}`);

/**
 * The audit's request form. Until a checkout exists it is the way to buy and
 * stands open; after, it waits under "Need an invoice instead?" (2026-12-10).
 */
async function openAuditForm(page: Page) {
  if (AUDIT_CHECKOUT_URL) await page.locator(".invoice > summary").click();
}

test("the contact form opens on the choice the button asked for", async ({ page }) => {
  await page.goto("/contact/#audit");
  await expect(choice(page, "audit")).toBeChecked();
  if (AUDIT_CHECKOUT_URL) {
    await expect(page.locator('[data-intent="audit"] a[data-checkout]')).toBeVisible();
  } else {
    await expect(page.getByRole("button", { name: "Request the audit" })).toBeEnabled();
  }

  await page.goto("/contact/#call");
  await expect(choice(page, "call")).toBeChecked();

  // The footer's plain Contact link names no choice: a call, the smallest step.
  await page.goto("/contact/");
  await expect(choice(page, "call")).toBeChecked();
});

test("the header's pair re-chooses while already on /contact", async ({ page }) => {
  // Next moves the hash with pushState on a same-page link, which fires no
  // hashchange, so the form has to read the click itself.
  await page.goto("/contact/#call");
  await expect(choice(page, "call")).toBeChecked();
  await page.locator(`header a[href="${AUDIT_HREF}"]`).filter({ visible: true }).first().click();
  await expect(choice(page, "audit")).toBeChecked();
});

test("the contact form sends one row the queue accepts, then confirms", async ({ page }) => {
  const posts: Record<string, unknown>[] = [];
  await page.route("**/rest/v1/leads", async (route) => {
    posts.push(route.request().postDataJSON());
    await route.fulfill({ status: 201, body: "" });
  });
  await page.goto("/contact/?src=test-campaign#audit");
  await openAuditForm(page);

  await field(page, "audit", "business").fill("Bluequarry Growth (test)");
  // A bare hostname, the way people type it: the row needs the scheme.
  await field(page, "audit", "website").fill("bluequarry-test.example.com");
  await field(page, "audit", "email").fill("founder@bluequarry-test.example.com");
  await field(page, "audit", "note").fill("Mostly Oakland. Competing with two agencies.");
  await page.getByRole("button", { name: "Request the audit" }).click();

  const confirmation = page.getByTestId("contact-confirmation");
  await expect(confirmation).toBeVisible();
  await expect(confirmation).toContainText("Your invoice is next");
  await expect(confirmation).toContainText("founder@bluequarry-test.example.com");

  expect(posts).toHaveLength(1);
  const row = posts[0];
  for (const column of Object.keys(row)) {
    expect(ANON_INSERT_COLUMNS, `"${column}" is outside the anon INSERT grant`).toContain(column);
  }
  expect(row).toMatchObject({
    business: "Bluequarry Growth (test)",
    website: "https://bluequarry-test.example.com",
    area: CONTACT_AREA,
    email: "founder@bluequarry-test.example.com",
    // The marker scripts/contact-inquiries.sql routes on, with the campaign kept.
    source: "contact:audit:test-campaign",
  });
  expect(row.description).toBe(
    "Contact form: wants to start the audit.\n\nMostly Oakland. Competing with two agencies."
  );

  // A typo in the address is the quiet way a request is lost. The visitor
  // sees the address and can go back with everything still filled in.
  await page.getByRole("button", { name: /Edit and resend/ }).click();
  await expect(field(page, "audit", "email")).toHaveValue("founder@bluequarry-test.example.com");
  await expect(choice(page, "audit")).toBeChecked();
});

test("a question cannot be sent without the question", async ({ page }) => {
  let posted = false;
  await page.route("**/rest/v1/leads", (route) => {
    posted = true;
    return route.fulfill({ status: 201, body: "" });
  });
  await page.goto("/contact/");
  await page.locator('label:has(input[value="question"])').click();
  await field(page, "question", "business").fill("Bluequarry Growth (test)");
  await field(page, "question", "website").fill("bluequarry-test.example.com");
  await field(page, "question", "email").fill("founder@bluequarry-test.example.com");
  await page.getByRole("button", { name: "Send my question" }).click();

  await expect(page.getByTestId("contact-confirmation")).toHaveCount(0);
  expect(
    await field(page, "question", "note").evaluate((el: HTMLTextAreaElement) => el.validity.valid)
  ).toBe(false);
  expect(posted).toBe(false);
});

test("a failed send says so and gives the address", async ({ page }) => {
  // The 2026-07 failure mode: a dead key returns 401 and nothing else happens.
  // The form must say it did not send, never confirm.
  await page.route("**/rest/v1/leads", (route) => route.fulfill({ status: 401, body: "" }));
  // The audit's form: the call's panel holds the calendar once CAL_LINK is set.
  await page.goto("/contact/#audit");
  await openAuditForm(page);
  await field(page, "audit", "business").fill("Bluequarry Growth (test)");
  await field(page, "audit", "website").fill("https://bluequarry-test.example.com");
  await field(page, "audit", "email").fill("founder@bluequarry-test.example.com");
  await page.getByRole("button", { name: "Request the audit" }).click();

  // Scoped to the form: Next's route announcer is a role=alert too.
  const alert = page.getByTestId("contact-form-audit").getByRole("alert");
  await expect(alert).toContainText("didn’t send");
  await expect(alert).toContainText(EMAIL);
  await expect(page.getByTestId("contact-confirmation")).toHaveCount(0);
  // Nothing typed is lost: they can retry or copy it into an email.
  await expect(field(page, "audit", "email")).toHaveValue("founder@bluequarry-test.example.com");
});

test("the tabs switch the panels with no script", async ({ browser }) => {
  // The console's pattern: radio inputs and :has(), so every choice's copy is
  // in the raw HTML and the tabs work with JavaScript off.
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/contact/");
  await expect(page.locator('[data-intent="call"]')).toBeVisible();
  await expect(page.locator('[data-intent="audit"]')).toBeHidden();
  await page.locator('label:has(input[value="audit"])').click();
  await expect(page.locator('[data-intent="audit"]')).toBeVisible();
  await expect(page.locator('[data-intent="call"]')).toBeHidden();
  await expect(page.locator('[data-intent="audit"]')).toContainText("one-time");
  await ctx.close();
});

test("a call is booked in the calendar once it exists, and requested until then", async ({ page }) => {
  await page.goto("/contact/#call");
  const panel = page.locator('[data-intent="call"]');
  if (CAL_LINK) {
    await expect(panel.getByTestId("cal-embed")).toBeVisible();
    await expect(panel.getByTestId("contact-form-call")).toHaveCount(0);
  } else {
    await expect(panel.getByTestId("cal-embed")).toHaveCount(0);
    await expect(panel.getByRole("button", { name: "Request a call" })).toBeEnabled();
  }
});

/* ---- The buying flows (round 3, 2026-12-10) --------------------------------
   "Get your audit" lands on an order summary, a booked call turns its panel
   into what to do before the call, and Stripe returns a buyer to /paid. */

test("the audit's tab is an order summary that can switch to a call", async ({ page }) => {
  await page.goto("/contact/#audit");
  const panel = page.locator('[data-intent="audit"]');
  for (const item of PRICE.audit.includes) await expect(panel).toContainText(item);
  await expect(panel).toContainText("Total");
  await expect(panel).toContainText(PRICING.audit);
  if (AUDIT_CHECKOUT_URL) {
    await expect(panel.locator("a[data-checkout]")).toHaveAttribute("href", AUDIT_CHECKOUT_URL);
  }
  // "Talk to us first", or "Want to talk first? Book a call" before a checkout.
  await panel.locator('a[href="#call"]').first().click();
  await expect(choice(page, "call")).toBeChecked();
});

test("a cold email's campaign code rides to Stripe, and nothing else does", async ({ page }) => {
  test.skip(!AUDIT_CHECKOUT_URL, "no checkout link yet");
  await page.goto("/contact/?src=spring-oakland_2#audit");
  await expect(page.locator("a[data-checkout]")).toHaveAttribute(
    "href",
    /client_reference_id=spring-oakland_2/
  );
  // A code Stripe would refuse is left off rather than cleaned up.
  await page.goto("/contact/?src=bad%20code!#audit");
  await expect(page.locator("a[data-checkout]")).toHaveAttribute("href", AUDIT_CHECKOUT_URL);
});

test("a booking turns the call's panel into what to do before it", async ({ page }) => {
  test.skip(!CAL_LINK, "no calendar yet");
  await page.goto("/contact/#call");
  const panel = page.locator('[data-intent="call"]');
  await expect(panel.getByRole("heading", { name: "20-minute call" })).toBeVisible();
  await expect(page.getByTestId("call-booked")).toBeEmpty();
  // What CalEmbed fires on Cal's booking events.
  await page.evaluate((name) => window.dispatchEvent(new CustomEvent(name)), CALL_BOOKED_EVENT);
  await expect(panel.getByRole("heading", { name: "You're booked" })).toBeVisible();
  await expect(panel.getByRole("heading", { name: "20-minute call" })).toBeHidden();
  await panel.getByRole("link", { name: "Start the audit now" }).click();
  await expect(choice(page, "audit")).toBeChecked();
});

test("the paid page says what happens next, and stays out of search", async ({ page, request }) => {
  const res = await page.goto(AUDIT_PAID_PATH);
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Here's what happens next");
  for (const step of ["Paid", "Approve the facts", "We run it", "Walk through it"]) {
    await expect(page.locator("ol")).toContainText(step);
  }
  // It cannot know anyone paid, so search engines and the sitemap never get it.
  expect(await page.locator('meta[name="robots"]').first().getAttribute("content")).toContain("noindex");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).not.toContain(AUDIT_PAID_PATH);
  await expect(page.locator(`main a[href="${CALL_HREF}"]`)).toBeVisible();
});
