import type { Metadata } from "next";
import Link from "next/link";
import Check from "@/components/Check";
import Eyebrow from "@/components/Eyebrow";
import { PAID } from "@/lib/contact";
import { STEPS } from "@/lib/home";
import { EYEBROW_GAP, SECTION_X } from "@/lib/layout";
import { CALL_CTA, CALL_HREF, EMAIL } from "@/lib/site";

/**
 * Where Stripe sends a buyer after paying (AUDIT_PAID_PATH, 2026-12-10, round
 * 3 of the mockups; website-plan §6 "Pay and book flows"): what happens next,
 * as a line of four steps with the first one done.
 *
 * It can't check that anyone paid: the site is a static export with no
 * backend, and Stripe's session id in the URL is not something a page can
 * verify on its own. So it claims nothing about an order beyond what the
 * buyer just did, and anyone who finds it learns only how the audit runs. It
 * is noindex and nofollow, like the 404, and it is not in ALL_PAGES, so it
 * stays out of the sitemap and the footer.
 *
 * The steps after "Paid" are the home's STEPS 02 to 04 with when each
 * happens. The run's timing is AUDIT_TURNAROUND, empty until decided, and
 * then that step says no time rather than an invented one.
 */
export const metadata: Metadata = {
  title: PAID.eyebrow,
  robots: { index: false, follow: false },
};

const LINK_CLASS =
  "font-semibold text-ink underline decoration-line-dark underline-offset-4 transition-colors hover:decoration-ink";

const TIMELINE = [
  { key: "paid", name: PAID.paid.name, when: PAID.paid.when, body: PAID.paid.body, done: true },
  { key: "facts", name: STEPS.steps[1].name, when: PAID.when.facts, body: STEPS.steps[1].body, done: false },
  { key: "run", name: STEPS.steps[2].name, when: PAID.when.run, body: STEPS.steps[2].body, done: false },
  { key: "walk", name: STEPS.steps[3].name, when: PAID.when.walk, body: PAID.walkBody, done: false },
] as const;

export default function Paid() {
  return (
    <div className={`${SECTION_X} pb-16 pt-12 md:pb-[100px] md:pt-[68px]`}>
      <Eyebrow>{PAID.eyebrow}</Eyebrow>
      <h1
        className={`display ${EYEBROW_GAP} text-[clamp(34px,4.06vw,52px)] leading-[1.06] text-ink text-balance`}
      >
        {PAID.heading}
      </h1>
      <p className="mt-4 max-w-[46ch] text-[16px] leading-[1.7] text-ink-soft">{PAID.lede}</p>

      <div className="mt-12 grid gap-14 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] lg:gap-x-28">
        {/* A sequence, so it is numbered. The line between two steps is Sky
            where the step above it is done. */}
        <ol className="min-w-0">
          {TIMELINE.map((step, i) => (
            <li key={step.key} className="relative grid grid-cols-[28px_minmax(0,1fr)] gap-x-5 pb-10 last:pb-0">
              {i < TIMELINE.length - 1 ? (
                <span
                  aria-hidden="true"
                  className={`absolute bottom-0 left-[13px] top-8 w-0.5 rounded-full ${step.done ? "bg-sky" : "bg-line"}`}
                />
              ) : null}
              {step.done ? (
                <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-sky text-navy">
                  <Check className="h-3.5 w-3.5" />
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className={`flex h-7 w-7 items-center justify-center rounded-full border-2 bg-paper text-[13px] font-bold ${
                    i === 1 ? "border-sky text-ink" : "border-field text-ink-soft"
                  }`}
                >
                  {i + 1}
                </span>
              )}
              <div className="min-w-0">
                <p className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <span className="text-[17px] font-semibold text-ink">
                    {step.done ? <span className="sr-only">Done: </span> : null}
                    {step.name}
                  </span>
                  {step.when ? <span className="text-[13.5px] text-ink-faint">{step.when}</span> : null}
                </p>
                <p className="mt-1.5 max-w-[56ch] text-[15px] leading-[1.6] text-ink-soft text-pretty">
                  {step.body}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <aside className="min-w-0">
          <h2 className="text-[17px] font-semibold text-ink">{PAID.factSheet.heading}</h2>
          <p className="mt-2 text-[15px] leading-[1.6] text-ink-soft">
            {PAID.factSheet.lead}{" "}
            <a href={`mailto:${EMAIL}`} className={LINK_CLASS}>
              {EMAIL}
            </a>{" "}
            {PAID.factSheet.rest}
          </p>

          <h2 className="mt-10 text-[17px] font-semibold text-ink">{PAID.talk.heading}</h2>
          <p className="mt-2 text-[15px] leading-[1.6] text-ink-soft">{PAID.talk.body}</p>
          <Link href={CALL_HREF} className="btn btn-outline mt-4 h-11 px-5 text-[15px] sm:h-10 sm:text-[14.5px]">
            {CALL_CTA}
          </Link>
        </aside>
      </div>
    </div>
  );
}
