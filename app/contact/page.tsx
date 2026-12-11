import type { Metadata } from "next";
import Link from "next/link";
import CalEmbed from "@/components/CalEmbed";
import ContactForm from "@/components/ContactForm";
import ContactIntent from "@/components/ContactIntent";
import Eyebrow from "@/components/Eyebrow";
import Icon from "@/components/Icon";
import PageSchema from "@/components/PageSchema";
import { DEFAULT_INTENT, INTENTS, type Intent } from "@/lib/contact";
import { EYEBROW_GAP, SECTION_X } from "@/lib/layout";
import { crumb } from "@/lib/schema";
import {
  AUDIT_CHECKOUT_URL,
  AUDIT_TITLE,
  BOOKING_URL,
  CAL_LINK,
  CALL_LENGTH,
  EMAIL,
  OFFER,
  PRICING,
} from "@/lib/site";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Contact: start your audit or book a call",
  description: `Book a ${CALL_LENGTH} call, start the ${AUDIT_TITLE}, or ask a question. We reply within one business day.`,
  path: "/contact/",
});

const LINK_CLASS =
  "font-semibold text-ink underline decoration-line-dark underline-offset-4 transition-colors hover:decoration-ink";

/**
 * What follows a request, in order (a sequence, so it is numbered). The call's
 * length is kept on one line: a browser may break after a hyphen, which set
 * "20-" and "minute call" on two lines at phone width.
 */
const NEXT_STEPS: { key: string; text: React.ReactNode }[] = [
  { key: "reply", text: "We reply within one business day." },
  {
    key: "call",
    text: CAL_LINK ? (
      <>
        If you&rsquo;d like to talk first, pick a time for a{" "}
        <span className="whitespace-nowrap">{`${CALL_LENGTH} call`}</span> above.
      </>
    ) : (
      <>
        If you&rsquo;d like to talk first, we set up a{" "}
        <span className="whitespace-nowrap">{`${CALL_LENGTH} call`}</span>.
      </>
    ),
  },
  { key: "pay", text: "You pay for the audit and approve a short fact sheet." },
  { key: "run", text: "We run the audit and walk you through the report on a call." },
];

/** Without JavaScript a form cannot send and the calendar cannot load. */
function NoScript({ intent }: { intent: Intent }) {
  return (
    <noscript>
      <p className="mt-4 max-w-[52ch] text-sm font-medium leading-6 text-ink">
        {intent === "call" && BOOKING_URL ? (
          <>
            The calendar needs JavaScript.{" "}
            <a href={BOOKING_URL} className={LINK_CLASS}>
              Pick a time on cal.com
            </a>
            , or email{" "}
          </>
        ) : (
          <>This form needs JavaScript. Email </>
        )}
        <a href={`mailto:${EMAIL}`} className={LINK_CLASS}>
          {EMAIL}
        </a>{" "}
        instead, and we&rsquo;ll reply within one business day.
      </p>
    </noscript>
  );
}

/** The way to act on each choice: the calendar for a call, else its form. */
function Action({ intent }: { intent: Intent }) {
  return (
    <>
      {intent === "call" && CAL_LINK ? <CalEmbed /> : <ContactForm intent={intent} />}
      <NoScript intent={intent} />
    </>
  );
}

/** The line under each choice's facts, where it has one. */
function Aside({ intent }: { intent: Intent }) {
  const line = "mt-8 max-w-[40ch] text-sm leading-6 text-ink-faint";
  if (intent === "call" && CAL_LINK) {
    return (
      <p className={line}>
        No time that suits you? Email{" "}
        <a href={`mailto:${EMAIL}`} className={LINK_CLASS}>
          {EMAIL}
        </a>{" "}
        and we&rsquo;ll find one.
      </p>
    );
  }
  if (intent === "audit") {
    return AUDIT_CHECKOUT_URL ? (
      <p className={line}>
        Ready now?{" "}
        <a href={AUDIT_CHECKOUT_URL} className={LINK_CLASS}>
          {`Pay ${PRICING.audit} by card`}
        </a>
      </p>
    ) : (
      <p className={line}>
        Want to see it first?{" "}
        <Link href="/sample-report/" className={LINK_CLASS}>
          Read the sample report
        </Link>
        .
      </p>
    );
  }
  return null;
}

/**
 * Rebuilt 2026-11-30 as one form (Josh: "it should be a lot more streamlined
 * ... an integrated form / booking link / other things for less friction"),
 * and again 2026-12-04 after two rounds of mockups (Josh: "It looks terrible
 * and weird", then "I prefer the ones that blend a little more seamlessly into
 * the page" and "an embedded booking link may be better"; he picked "Pick a
 * time on the page").
 *
 * The head, then three plain tabs, then the chosen panel: what the choice is on
 * the left, the way to do it on the right. Nothing is boxed: the calendar and
 * the forms stand on the night like every graphic on the site. A call is
 * booked in Cal.com's calendar (CalEmbed) once CAL_LINK is set, and requested
 * through the form until then.
 *
 * The tabs are radio inputs in their labels, and globals.css ("/contact's
 * tabs") shows the panel whose input is checked, so every panel's copy is in
 * the raw HTML and the tabs work without a script. ContactIntent checks the
 * one the URL asks for: `#call` and `#audit` from the conversion buttons,
 * `#question` by hand. Each tab label carries that id, so the hash also
 * scrolls the tabs into view.
 */
export default function Contact() {
  return (
    <div className={`${SECTION_X} pb-16 pt-12 md:pb-[100px] md:pt-[68px]`}>
      <PageSchema
        meta={metadata}
        path="/contact/"
        type="ContactPage"
        trail={[crumb("/contact/")]}
      />

      <Eyebrow>Contact</Eyebrow>
      <h1
        className={`display ${EYEBROW_GAP} text-[clamp(34px,4.06vw,52px)] leading-[1.06] text-ink text-balance`}
      >
        Start your audit or book a call
      </h1>
      <p className="mt-4 max-w-[44ch] text-[16px] leading-[1.7] text-ink-soft">
        Tell us where to look and what you need. We reply within one business
        day.
      </p>

      <div className="intents mt-10 lg:mt-12">
        <fieldset className="min-w-0">
          <legend className="sr-only">What would you like to do?</legend>
          <div className="flex flex-wrap gap-x-7 gap-y-3">
            {INTENTS.map((o) => (
              <label key={o.id} id={o.id} className="intent-tab">
                <input
                  type="radio"
                  name="intent"
                  value={o.id}
                  defaultChecked={o.id === DEFAULT_INTENT}
                  className="intent-input sr-only"
                />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>

        {INTENTS.map((o) => (
          <section
            key={o.id}
            data-intent={o.id}
            aria-labelledby={`${o.id}-heading`}
            className="intent-panel mt-9 gap-10 lg:mt-11 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:gap-x-16 xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)] xl:gap-x-20"
          >
            <div className="min-w-0">
              <h2
                id={`${o.id}-heading`}
                className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink"
              >
                {o.heading}
              </h2>
              {o.price ? (
                <p className="mt-3.5 flex items-baseline gap-2.5">
                  <span className="display display-light text-[36px] leading-none text-ink">
                    {o.price.figure}
                  </span>
                  <span className="text-sm text-ink-faint">{o.price.terms}</span>
                </p>
              ) : null}
              {o.blurb ? (
                <p className="mt-2.5 max-w-[40ch] text-[15px] leading-[1.65] text-ink-soft">
                  {o.blurb}
                </p>
              ) : null}
              <ul className="mt-6 flex flex-col gap-3.5 text-[14.5px] leading-[1.45] text-ink">
                {o.facts.map((fact) => (
                  <li key={fact.text} className="flex items-start gap-3">
                    <Icon name={fact.icon} size={18} className="mt-px shrink-0 text-ink-faint" />
                    <span className="text-pretty">{fact.text}</span>
                  </li>
                ))}
              </ul>
              <Aside intent={o.id} />
            </div>
            <div className="min-w-0">
              <Action intent={o.id} />
            </div>
          </section>
        ))}
      </div>
      <ContactIntent />

      <section className="mt-20 lg:mt-28">
        <h2 className="text-[15px] font-semibold text-ink">What happens next</h2>
        {/* The type size sits on the list, so its `ch` measure is counted in
            the size the steps are set in. */}
        <ol className="mt-4 grid gap-x-8 text-[15px] lg:grid-cols-4">
          {NEXT_STEPS.map((step, i) => (
            <li
              key={step.key}
              className="grid grid-cols-[22px_minmax(0,1fr)] items-baseline gap-2.5 border-t border-line py-3 leading-[1.55] text-ink text-pretty lg:block lg:pt-3.5"
            >
              <span aria-hidden="true" className="text-[14px] font-semibold text-ink-faint lg:mb-1.5 lg:block">
                {i + 1}
              </span>
              <span>{step.text}</span>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-[52ch] text-sm leading-6 text-ink-soft">
          Prefer a first look before you buy?{" "}
          <Link href="/free-check/" className={LINK_CLASS}>
            {`Run the ${OFFER}`}
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
