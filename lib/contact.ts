import type { IconName } from "@/components/Icon";
import { LEAD_LIMITS } from "./leads";
import {
  AUDIT_CHECKOUT_URL,
  AUDIT_TITLE,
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
 * NEW COPY for Josh's sign-off (CLAUDE.md copy rule): the facts beside each
 * choice, the call's video line and the steps' new wording, in this file and
 * app/contact/page.tsx. The forms' labels, buttons and confirmations are the
 * 2026-11-30 copy.
 */

export type Intent = "audit" | "call" | "question";

/** A line beside a choice: a small icon and one fact. */
export type Fact = { icon: IconName; text: string };

type Option = {
  id: Intent;
  /** The tab. */
  label: string;
  /** The panel's head: what this choice is, and the one figure it has. */
  heading: string;
  price?: { figure: string; terms: string };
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
    blurb: "With a founder, about your business and the audit. Bring your questions.",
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
    price: { figure: PRICING.audit, terms: "one-time" },
    facts: [
      { icon: "report", text: "A PDF report and a walkthrough call" },
      AUDIT_CHECKOUT_URL
        ? { icon: "mail", text: "We reply within one business day" }
        : {
            icon: "mail",
            text: "We email the invoice and the fact-sheet template within one business day",
          },
    ],
    submit: "Request the audit",
    noteLabel: "Anything we should know?",
    /* The Sable design's own example for this field (mockup/sable-site.dc.html). */
    notePlaceholder: "Where you want to show up, and who's beating you there.",
    noteRequired: false,
    summary: "wants to start the audit",
    /* With a checkout link the invoice step goes away, so the promise changes
       with it. The panel then offers the link (app/contact/page.tsx). */
    done: AUDIT_CHECKOUT_URL
      ? {
          heading: "Got it. We'll be in touch.",
          body: "We reply within one business day. If you're ready now, you can pay by card.",
        }
      : {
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
