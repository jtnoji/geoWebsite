import type { IconName } from "@/components/Icon";
import { LEAD_LIMITS } from "./leads";
import {
  AUDIT_TITLE,
  AUDIT_TURNAROUND,
  CAL_LINK,
  CALL_LENGTH,
  CALL_MINUTES,
  CONTACT_SOURCE_PREFIX,
  PRICING,
} from "./site";

/**
 * /contact's copy and its contract with the leads queue.
 *
 * The page is three choices under one set of tabs (2026-12-04, Josh picked
 * "Pick a time on the page" from the round-2 mockups): Book a call, Start
 * the audit, Ask a question. Each choice is a panel with what it is on the
 * left, set out the way a booking page sets out a meeting, and the way to do
 * it on the right: Cal.com's calendar for a call (CalEmbed, while CAL_LINK
 * is set), a short form for the rest. Both conversion buttons land here
 * (`/contact/#call`, `/contact/#audit` until a checkout exists), and the hash
 * picks the tab (ContactIntent).
 *
 * Every panel is in the raw HTML and the tabs switch them with CSS, the way
 * the /how-it-works console does, so each choice's copy ships without
 * JavaScript. Only sending a form and the calendar need it.
 *
 * Since 2026-12-10 (round 3, website-plan §6 "Pay and book flows") the audit's
 * panel is an order summary with a pay button (AuditOrder), a booked call
 * turns the call's panel into what to do before it (CallBooked), and Stripe
 * returns a buyer to /paid (PAID).
 *
 * This file is imported by client islands, so it never imports lib/home.ts:
 * that would pull the sample data into the bundle. The server pieces read the
 * home's approved copy (PRICE, STEPS) themselves.
 *
 * NEW COPY for Josh's sign-off (CLAUDE.md copy rule): the facts beside each
 * choice, the call's video line, AUDIT_ORDER, CALL_BOOKED and PAID. The forms'
 * labels, buttons and confirmations are the 2026-11-30 copy.
 */

export type Intent = "audit" | "call" | "question";

/** A line beside a choice: a small icon and one fact. */
export type Fact = { icon: IconName; text: string };

type Option = {
  id: Intent;
  /** The tab. */
  label: string;
  /** The panel's head: what this choice is. */
  heading: string;
  blurb?: string;
  facts: readonly Fact[];
  /** The form's button, and its note field. A question needs its question. */
  submit: string;
  noteLabel: string;
  notePlaceholder: string;
  noteRequired: boolean;
  /** How the row reads in the queue: "Contact form: wants to book a call." */
  summary: string;
  done: { heading: string; body: string };
};

/**
 * The call's facts depend on how it is booked: with the calendar, a real time
 * and an invite now; without it, a request we answer by email.
 */
const CALL_FACTS: readonly Fact[] = CAL_LINK
  ? [
      { icon: "clock", text: `${CALL_MINUTES} minutes` },
      { icon: "video", text: "Video call, the link comes with the invite" },
      { icon: "globe", text: "Times are in your time zone" },
    ]
  : [
      { icon: "clock", text: `${CALL_MINUTES} minutes` },
      { icon: "mail", text: "We email you within one business day to set a time" },
    ];

/** In tab order: the call first, since it is the smallest step. */
export const INTENTS: readonly Option[] = [
  {
    id: "call",
    label: "Book a call",
    heading: `${CALL_LENGTH} call`,
    blurb: "With a founder, about your business and the audit.",
    facts: CALL_FACTS,
    submit: "Request a call",
    noteLabel: "Anything we should know?",
    notePlaceholder: "What you'd like to cover, and times that suit you.",
    noteRequired: false,
    summary: "wants to book a call",
    done: {
      heading: "Got it. We'll find a time.",
      body: "We'll email you within one business day to set up the call.",
    },
  },
  {
    id: "audit",
    label: "Start the audit",
    heading: AUDIT_TITLE,
    /* The blurb is the home's PRICE.body, set by the page (see the header). */
    facts: [
      { icon: "report", text: "A PDF report and a walkthrough call" },
      /* The /pricing FAQ's "30 minutes to approve it". */
      { icon: "clock", text: "About 30 minutes of your time" },
    ],
    submit: "Request the audit",
    noteLabel: "Anything we should know?",
    /* The Sable design's own example for this field (mockup/sable-site.dc.html). */
    notePlaceholder: "Where you want to show up, and who's beating you there.",
    noteRequired: false,
    summary: "wants to start the audit",
    /* The form is the invoice path in both states: the only way to buy until
       a checkout exists, then "Need an invoice instead?". */
    done: {
      heading: "Got it. Your invoice is next.",
      body: "We'll email the invoice and the fact-sheet template within one business day.",
    },
  },
  {
    id: "question",
    label: "Ask a question",
    heading: "Ask a question",
    facts: [{ icon: "mail", text: "We reply by email within one business day" }],
    submit: "Send my question",
    noteLabel: "Your question",
    notePlaceholder: "Ask about the audit, the method or your results.",
    noteRequired: true,
    summary: "has a question",
    done: {
      heading: "Got it. Your question is with us.",
      body: "We reply within one business day.",
    },
  },
];

/**
 * The tab when the URL names none (the footer's Contact link, a typed URL).
 * A call is the smallest step, so it is the default; "Get your audit"
 * arrives as `#audit` and picks the audit.
 */
export const DEFAULT_INTENT: Intent = "call";

export function intentById(id: Intent): Option {
  return INTENTS.find((o) => o.id === id) ?? INTENTS[0];
}

/** `#audit`, `#call` or `#question` to its choice; anything else to null. */
export function intentFromHash(hash: string): Intent | null {
  const id = hash.replace(/^#/, "");
  return INTENTS.some((o) => o.id === id) ? (id as Intent) : null;
}

/**
 * The leads table was built for the free check, so `area` (city or service
 * area) is NOT NULL. The contact form does not ask for it, because a reply
 * does not need it and every field costs replies; the audit's fact sheet
 * collects it later. The row says so in words rather than carrying a guess.
 */
export const CONTACT_AREA = "Not asked (contact form)";

/**
 * Room the description's first line needs, so a note at its own limit still
 * fits the 2,000-character bound on `description`.
 */
export const NOTE_MAX = LEAD_LIMITS.description - 100;

/** The row's `description`: what they chose, then their note in their words. */
export function inquiryDescription(intent: Intent, note: string): string {
  const head = `Contact form: ${intentById(intent).summary}.`;
  return note ? `${head}\n\n${note}` : `${head} No note.`;
}

/**
 * The row's `source`: `contact:<choice>`, then `:<campaign code>` when the
 * visitor arrived with `?src=`, so a cold-email link to /contact keeps its
 * attribution. scripts/contact-inquiries.sql matches the prefix.
 */
export function inquirySource(intent: Intent, campaign: string | null): string {
  const base = `${CONTACT_SOURCE_PREFIX}${intent}`;
  const code = campaign?.trim();
  return (code ? `${base}:${code}` : base).slice(0, LEAD_LIMITS.source);
}

/**
 * The audit's order summary on /contact (AuditOrder, 2026-12-10): what's
 * included (the home's PRICE.audit.includes, read by the component), the
 * total, and the pay button beside "Talk to us first". The refund line is a
 * fit refund, never a promise about results, so it sits inside the copy rules.
 */
export const AUDIT_ORDER = {
  includes: "What's included",
  total: "Total",
  terms: "one-time",
  pay: `Pay ${PRICING.audit} by card`,
  talk: "Talk to us first",
  finePrint:
    "Secure payment by Stripe. We review your site before we start, and if the audit can't help you, we refund you in full.",
  /* Plain labels, not questions: the page had five question lead-ins ("Want
     to talk first?", "Need an invoice instead?" ...), the stock CTA shape
     (website-plan §6, "The tells pass", 2026-12-10). */
  invoice: "Pay by invoice instead",
  /* Until a checkout exists, the form is the way to buy. */
  invoiceNote: "We email the invoice and the fact-sheet template within one business day.",
  talkLead: "To talk it through first,",
  talkLink: "book a call",
} as const;

/**
 * What the call's panel says once Cal.com confirms a booking (CallBooked).
 * Rendered by the island after the booking, never in the raw HTML: it is a
 * state of the page, like a form's confirmation, not something a crawler
 * should read as the page saying "You're booked".
 */
/**
 * The window event CalEmbed fires when Cal.com confirms a booking, and the
 * one CallBooked listens for. A plain DOM event keeps the two islands apart:
 * the calendar knows nothing of the panel beside it.
 */
export const CALL_BOOKED_EVENT = "sable:call-booked";

export const CALL_BOOKED = {
  heading: "You're booked",
  body: "The invite is in your inbox, with the video link. To move the call, use the link in the invite.",
  before: "Before the call",
  report: { lead: "Skim", link: "the sample report", rest: ", so you know what the audit covers." },
  questions: "Note two or three questions your customers ask AI about businesses like yours.",
  sure: {
    lead: "If you're already sure, you can",
    link: "start the audit now",
    rest: ", and we'll use the call to walk through your fact sheet.",
  },
} as const;

/**
 * /paid, where Stripe returns a buyer (2026-12-10). The steps after "Paid" are
 * the home's STEPS 02 to 04, with when each happens; the last one says how the
 * walkthrough gets booked. AUDIT_TURNAROUND stays empty until decided, and
 * then the run has no timing rather than an invented one.
 */
export const PAID = {
  eyebrow: "Payment received",
  heading: "What happens next",
  /* The receipt is the first step's line, so the lede does not say it too. */
  lede: "From here, the audit takes about 30 minutes of your time.",
  paid: { name: "Paid", when: "Today", body: "Your receipt comes from Stripe. Keep it for your records." },
  when: {
    facts: "Within one business day",
    run: AUDIT_TURNAROUND,
    walk: "When the report is ready",
  },
  walkBody:
    "We email the PDF with a link to book your walkthrough call, then take you through the report and the ranked fix list.",
  factSheet: {
    heading: "Send us a fact sheet or a price list",
    lead: "Email it to",
    rest: "and we'll check every answer against it.",
  },
  talk: {
    heading: "Talk to us before we start",
    body: `Book a ${CALL_LENGTH} call with a founder.`,
  },
} as const;
