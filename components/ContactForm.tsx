"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  CONTACT_AREA,
  NOTE_MAX,
  inquiryDescription,
  inquirySource,
  intentById,
  type Intent,
} from "@/lib/contact";
import {
  EMAIL_SHAPE,
  FIELD_ON_PAGE_CLASS,
  LABEL_ON_PAGE_CLASS,
  LEAD_LIMITS,
  normalizeSite,
  postLead,
  referrer,
  siteFromQuery,
  type Lead,
} from "@/lib/leads";
import { SAMPLE_CLIENT } from "@/lib/sample";
import { AUDIT_CHECKOUT_URL, EMAIL, PRICING } from "@/lib/site";

/**
 * One of /contact's forms (2026-11-30; one per choice since 2026-12-04): the
 * second form island beside FreeCheckForm, writing to the same leads queue
 * through lib/leads.ts. Three fields and a note, so asking costs about thirty
 * seconds. The page renders one for the audit, one for a question, and one for
 * a call while the calendar is not set up (CAL_LINK), each in its own panel;
 * the tabs that switch the panels are the page's, not this island's.
 *
 * It stands on the page with no card (Josh, 2026-12-04: "blend a little more
 * seamlessly into the page"), so its fields are soft fills (FIELD_ON_PAGE_CLASS).
 *
 * The row it writes uses only the columns the anon grant allows
 * (harden-leads-rls.sql) and marks itself with `source = contact:<choice>`
 * (lib/contact.ts). funnel.spec.ts checks both against the SQL.
 *
 * It needs JavaScript to send, like the free check. Without it the button stays
 * disabled and the page's <noscript> line gives the address, so a submit never
 * silently reloads the page with the visitor's details in the URL.
 */

/* True once hydrated: the button is disabled in the exported HTML. */
const noop = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false
  );

type Sent = { business: string; website: string; email: string; note: string };

const LINK_CLASS =
  "font-semibold text-ink underline decoration-line-dark underline-offset-4 transition-colors hover:decoration-ink";

export default function ContactForm({ intent }: { intent: Intent }) {
  const option = intentById(intent);
  /* Every form on the page has its own ids, since all three are in the HTML. */
  const id = (name: string) => `${intent}-${name}`;
  const hydrated = useHydrated();

  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [sent, setSent] = useState<Sent | null>(null);
  const websiteRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  /* `?site=` from a link prefills the website, as on /free-check. Written to
     the DOM after mount, so the field stays uncontrolled and editable. */
  useEffect(() => {
    const input = websiteRef.current;
    if (!input || input.value) return;
    const site = siteFromQuery();
    if (site) input.value = site;
  }, []);

  /* The form unmounts on success, so focus would fall to the page. Put it on
     the confirmation, which is what a screen reader should read next. */
  useEffect(() => {
    if (status === "done") doneRef.current?.focus();
  }, [status]);

  /** Native validation with our wording: the bubble shows on the field. */
  function refuse(field: HTMLInputElement | HTMLTextAreaElement, message: string) {
    field.setCustomValidity(message);
    field.reportValidity();
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
    const text = (name: string) => String(data.get(name) ?? "").trim();

    const business = text("business");
    const email = text("email");
    const note = text("note");

    // Honeypot: real visitors never see this field. A bot that fills it gets
    // a convincing confirmation and nothing is stored.
    if (text("company_website")) {
      setSent({ business, website: text("website"), email, note });
      setStatus("done");
      return;
    }

    if (!business) return refuse(field("business"), "Enter your business name.");
    const website = normalizeSite(text("website"));
    if (!website) return refuse(field("website"), "Enter your website, like yourbusiness.com.");
    if (!EMAIL_SHAPE.test(email)) return refuse(field("email"), "Check your email address.");
    if (option.noteRequired && !note) {
      return refuse(field("note"), "Add your question so we can answer it.");
    }

    setStatus("sending");
    // Only columns the anon grant allows. The choice travels in `source` and
    // `description`.
    const lead: Lead = {
      business,
      website,
      area: CONTACT_AREA,
      description: inquiryDescription(intent, note),
      email,
      source: inquirySource(intent, new URLSearchParams(window.location.search).get("src")),
      referrer: referrer(),
    };

    try {
      await postLead(lead);
      setSent({ business, website, email, note });
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done" && sent) {
    return (
      <div data-testid="contact-confirmation" className="max-w-[600px]">
        <h3 ref={doneRef} tabIndex={-1} className="display text-[26px] leading-[1.15] text-ink outline-none">
          {option.done.heading}
        </h3>
        <p className="mt-3 text-[15.5px] leading-7 text-ink-soft">{option.done.body}</p>

        {intent === "audit" && AUDIT_CHECKOUT_URL ? (
          <a href={AUDIT_CHECKOUT_URL} className="btn btn-ink mt-6 h-10 px-5 text-[14.5px]">
            {`Pay ${PRICING.audit} by card`}
          </a>
        ) : null}

        <p className="mt-8 text-sm leading-6 text-ink-soft">
          We&rsquo;ll reply to <span className="font-semibold text-ink">{sent.email}</span>.{" "}
          <button
            type="button"
            onClick={() => setStatus("idle")}
            className="font-semibold text-ink underline decoration-line-dark underline-offset-4 transition-colors hover:decoration-ink"
          >
            Wrong address? Edit and resend
          </button>
        </p>
      </div>
    );
  }

  const sending = status === "sending";
  const clearOnInput = (e: React.FormEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    e.currentTarget.setCustomValidity("");

  return (
    <form onSubmit={handleSubmit} data-testid={`contact-form-${intent}`} className="max-w-[600px]">
      <div aria-hidden="true" className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
        <label htmlFor={id("company_website")}>Company website</label>
        <input id={id("company_website")} name="company_website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <fieldset disabled={sending} className="min-w-0">
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
          <div>
            <label htmlFor={id("business")} className={LABEL_ON_PAGE_CLASS}>
              Business name
            </label>
            <input
              id={id("business")}
              name="business"
              type="text"
              required
              autoComplete="organization"
              maxLength={LEAD_LIMITS.business}
              placeholder={SAMPLE_CLIENT}
              defaultValue={sent?.business}
              onInput={clearOnInput}
              className={FIELD_ON_PAGE_CLASS}
            />
          </div>
          <div>
            <label htmlFor={id("website")} className={LABEL_ON_PAGE_CLASS}>
              Website
            </label>
            {/* Text, not type=url: url demands the https:// that people
                leave off. normalizeSite adds it on the way out. */}
            <input
              ref={websiteRef}
              id={id("website")}
              name="website"
              type="text"
              inputMode="url"
              required
              autoComplete="url"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={200}
              placeholder="yourbusiness.com"
              defaultValue={sent?.website}
              onInput={clearOnInput}
              className={FIELD_ON_PAGE_CLASS}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={id("email")} className={LABEL_ON_PAGE_CLASS}>
              Email
            </label>
            <input
              id={id("email")}
              name="email"
              type="email"
              required
              autoComplete="email"
              maxLength={LEAD_LIMITS.email}
              placeholder="you@yourbusiness.com"
              defaultValue={sent?.email}
              onInput={clearOnInput}
              className={FIELD_ON_PAGE_CLASS}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={id("note")} className={LABEL_ON_PAGE_CLASS}>
              {option.noteLabel}
              {option.noteRequired ? null : <span className="text-ink-faint"> (optional)</span>}
            </label>
            <textarea
              id={id("note")}
              name="note"
              rows={3}
              required={option.noteRequired}
              maxLength={NOTE_MAX}
              placeholder={option.notePlaceholder}
              defaultValue={sent?.note}
              onInput={clearOnInput}
              className={`${FIELD_ON_PAGE_CLASS} resize-y`}
            />
          </div>
        </div>

        {/* Compact at every width, never a bar across the column: 44px tall on
            a phone for the thumb, 40px from sm, as the system's buttons are. */}
        <div className="mt-7 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
          <button
            type="submit"
            disabled={!hydrated || sending}
            className="btn btn-ink h-11 px-5 text-[15px] disabled:opacity-60 sm:h-10 sm:text-[14.5px]"
          >
            {sending ? "Sending…" : option.submit}
          </button>
          <p className="text-sm text-ink-faint">
            Or email{" "}
            <a href={`mailto:${EMAIL}`} className={LINK_CLASS}>
              {EMAIL}
            </a>
          </p>
        </div>
      </fieldset>

      {status === "error" ? (
        <p role="alert" className="mt-4 text-sm font-medium leading-6 text-ink">
          That didn&rsquo;t send. Email{" "}
          <a href={`mailto:${EMAIL}`} className="underline underline-offset-2 hover:text-accent">
            {EMAIL}
          </a>{" "}
          and we&rsquo;ll pick it up from there.
        </p>
      ) : null}

      {/* Notice at the point of collection, as on /free-check. */}
      <p className="mt-4 text-xs leading-5 text-ink-faint">
        We use these details only to reply to you. We don&rsquo;t sell them or
        add you to a marketing list.{" "}
        <Link href="/privacy/" className="font-semibold text-ink-soft hover:text-accent">
          How we handle your data
        </Link>
        .
      </p>
    </form>
  );
}
