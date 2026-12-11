import Check from "@/components/Check";
import ContactForm from "@/components/ContactForm";
import { AUDIT_ORDER } from "@/lib/contact";
import { PRICE } from "@/lib/home";
import { AUDIT_CHECKOUT_URL, PRICING } from "@/lib/site";

const LINK_CLASS =
  "font-semibold text-ink underline decoration-line-dark underline-offset-4 transition-colors hover:decoration-ink";

/**
 * The audit's order summary, the right side of /contact's audit panel
 * (2026-12-10, round 3 of the mockups; website-plan §6 "Pay and book flows").
 * "Get your audit" lands here from every page, so this is where a buyer
 * decides: what's included (the home's price-card list, read rather than
 * retyped), the total, and the pay button.
 *
 * With a Stripe Payment Link (AUDIT_CHECKOUT_URL): "Pay $1,197 by card" beside
 * "Talk to us first", the fine print, and the request form folded under "Need
 * an invoice instead?", a native <details>, so it opens with no script. The
 * pay button is a plain link, like every conversion button: Stripe's page is
 * a navigation, and ContactIntent adds a `?src=` campaign code to it as
 * `client_reference_id` so a cold email's sale keeps its attribution.
 *
 * Until the link exists the form is the way to buy, shown open, with the
 * invoice promise over it and the call under it.
 *
 * Nothing is boxed (Josh, 2026-12-04: "blend a little more seamlessly into the
 * page"): the list stands on the night, and one hairline sets off the total.
 */
export default function AuditOrder() {
  return (
    <div className="max-w-[600px]">
      <p className="text-[13.5px] font-semibold text-ink-soft">{AUDIT_ORDER.includes}</p>
      <ul className="mt-3.5 flex flex-col gap-3 text-[15px] leading-[1.45] text-ink">
        {PRICE.audit.includes.map((item) => (
          <li key={item} className="flex items-start gap-3">
            <Check className="mt-[3px] h-4 w-4 text-sky" />
            <span className="text-pretty">{item}</span>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex items-baseline justify-between gap-4 border-t border-line pt-5">
        <span className="text-[15px] text-ink-soft">{AUDIT_ORDER.total}</span>
        <span className="flex items-baseline gap-2.5">
          <span className="display display-light text-[30px] leading-none text-ink">
            {PRICING.audit}
          </span>
          <span className="text-sm text-ink-faint">{AUDIT_ORDER.terms}</span>
        </span>
      </div>

      {AUDIT_CHECKOUT_URL ? (
        <>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <a
              href={AUDIT_CHECKOUT_URL}
              data-checkout=""
              className="btn btn-ink h-11 px-5 text-[15px] sm:h-[42px]"
            >
              {AUDIT_ORDER.pay}
            </a>
            <a href="#call" className="btn btn-outline h-11 px-5 text-[15px] sm:h-[42px]">
              {AUDIT_ORDER.talk}
            </a>
          </div>
          <p className="mt-4 max-w-[60ch] text-[13px] leading-[1.6] text-ink-faint">
            {AUDIT_ORDER.finePrint}
          </p>
          <details className="invoice mt-5">
            <summary className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink-soft transition-colors hover:text-ink">
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="invoice-chevron h-3.5 w-3.5 text-ink-faint"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 3.5L10.5 8 6 12.5" />
              </svg>
              {AUDIT_ORDER.invoice}
            </summary>
            <div className="mt-6">
              <ContactForm intent="audit" />
            </div>
          </details>
        </>
      ) : (
        <>
          <p className="mt-6 max-w-[60ch] text-[14.5px] leading-[1.6] text-ink-soft">
            {AUDIT_ORDER.invoiceNote}
          </p>
          <div className="mt-6">
            <ContactForm intent="audit" />
          </div>
          <p className="mt-6 text-sm leading-6 text-ink-faint">
            {AUDIT_ORDER.talkLead}{" "}
            <a href="#call" className={LINK_CLASS}>
              {AUDIT_ORDER.talkLink}
            </a>
          </p>
        </>
      )}
    </div>
  );
}
