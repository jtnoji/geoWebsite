"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Check from "@/components/Check";
import Icon from "@/components/Icon";
import { CALL_BOOKED, CALL_BOOKED_EVENT } from "@/lib/contact";

const LINK_CLASS =
  "font-semibold text-ink underline decoration-line-dark underline-offset-4 transition-colors hover:decoration-ink";

/**
 * What the call's panel becomes once Cal.com confirms a booking (2026-12-10,
 * round 3; website-plan §6 "Pay and book flows"). The calendar shows Cal's own
 * confirmation on the right; this takes the left column's place with what to
 * do before the call, and the way to start the audit now for anyone already
 * sure. The visitor stays on the page: no redirect.
 *
 * It waits for CALL_BOOKED_EVENT, which CalEmbed fires on Cal's booking
 * events, then marks its panel `data-booked`, which hides the call's details
 * (globals.css, "/contact's tabs"). It renders nothing until then, so none of
 * this is in the raw HTML: it is a state of the page, like a form's
 * confirmation, and a crawler should never read the contact page as saying
 * "You're booked". The wrapper is a polite live region, so the change is read
 * out while focus stays in the calendar.
 */
export default function CallBooked() {
  const region = useRef<HTMLDivElement>(null);
  const [booked, setBooked] = useState(false);

  useEffect(() => {
    const onBooked = () => {
      setBooked(true);
      region.current?.closest(".intent-panel")?.setAttribute("data-booked", "");
    };
    window.addEventListener(CALL_BOOKED_EVENT, onBooked);
    return () => window.removeEventListener(CALL_BOOKED_EVENT, onBooked);
  }, []);

  return (
    <div ref={region} role="status" aria-live="polite" data-testid="call-booked">
      {booked ? (
        <>
          <h2 className="flex items-center gap-2.5 text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink">
            <Check className="h-5 w-5 text-sky" />
            {CALL_BOOKED.heading}
          </h2>
          <p className="mt-2.5 max-w-[40ch] text-[15px] leading-[1.65] text-ink-soft">
            {CALL_BOOKED.body}
          </p>

          <h3 className="mt-7 text-[15px] font-semibold text-ink">{CALL_BOOKED.before}</h3>
          <ul className="mt-3.5 flex flex-col gap-3.5 text-[14.5px] leading-[1.45] text-ink">
            <li className="flex items-start gap-3">
              <Icon name="report" size={18} className="mt-px shrink-0 text-ink-faint" />
              <span className="text-pretty">
                {CALL_BOOKED.report.lead}{" "}
                <Link href="/sample-report/" className={LINK_CLASS}>
                  {CALL_BOOKED.report.link}
                </Link>
                {CALL_BOOKED.report.rest}
              </span>
            </li>
            <li className="flex items-start gap-3">
              <Icon name="list" size={18} className="mt-px shrink-0 text-ink-faint" />
              <span className="text-pretty">{CALL_BOOKED.questions}</span>
            </li>
          </ul>

          <p className="mt-8 max-w-[40ch] text-sm leading-6 text-ink-faint">
            {CALL_BOOKED.sure.lead}{" "}
            <a href="#audit" className={LINK_CLASS}>
              {CALL_BOOKED.sure.link}
            </a>
            {CALL_BOOKED.sure.rest}
          </p>
        </>
      ) : null}
    </div>
  );
}
