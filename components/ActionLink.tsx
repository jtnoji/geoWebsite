import Link from "next/link";

/**
 * A link to a conversion destination that may live on another site.
 *
 * AUDIT_HREF (lib/site.ts) points at /contact until a Stripe Payment Link
 * exists, and at Stripe afterwards. CALL_HREF always points at /contact,
 * where the call is booked in an embedded calendar (2026-12-04).
 * Next's <Link> is for routes inside this app, so an absolute URL gets a plain
 * <a> and the same classes. Same tab either way: checkout and booking are the
 * next step, not a side trip.
 */
export default function ActionLink({
  href,
  className,
  onClick,
  children,
}: {
  href: string;
  className?: string;
  /** Only from a client island (MobileNav closes its panel with it). */
  onClick?: () => void;
  children: React.ReactNode;
}) {
  if (/^https?:\/\//.test(href)) {
    return (
      <a href={href} className={className} onClick={onClick}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}
