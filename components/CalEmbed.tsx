"use client";

import { useEffect, useRef, useState } from "react";
import { CALL_BOOKED_EVENT } from "@/lib/contact";
import { BOOKING_URL, CAL_EMBED_SCRIPT, CAL_LINK, CAL_ORIGIN, EMAIL } from "@/lib/site";

/**
 * The call's calendar on /contact (2026-12-04, Josh: "I'm thinking an embedded
 * booking link may be better"): Cal.com's inline booker, so a visitor picks a
 * real time and gets the invite there and then, instead of waiting for an email
 * to set one.
 *
 * It is themed to the night and set into the page with no box: our colour
 * tokens go to Cal as CSS variables, its own event panel is hidden (the page's
 * left column says what the call is), and its booker border is transparent.
 * The tokens are read from the stylesheet at run time, so the calendar cannot
 * drift from the page.
 *
 * The one third-party script on the site. vercel.json allows CAL_ORIGIN in
 * `script-src` (harden-export.mjs carries it into each page's meta policy) and
 * Cal's hosts in `frame-src`. Cal's loader is written out here as module code
 * rather than pasted as its inline snippet, so the hash-pinned CSP needs no new
 * exemption. Renders nothing while CAL_LINK is empty; the page shows the
 * request form instead.
 */

type CalApi = ((...args: unknown[]) => void) & {
  q?: unknown[][];
  ns?: Record<string, CalApi>;
  loaded?: boolean;
};

const NAMESPACE = "call";

/**
 * Cal's loader (its embed snippet, unminified): calls queue on a stub until
 * embed.js arrives and replays them. `onError` fires if the script cannot load,
 * such as when a blocker refuses it.
 */
function calApi(onError: () => void): CalApi {
  const w = window as unknown as { Cal?: CalApi };
  if (w.Cal) return w.Cal;
  const queue = (api: CalApi, args: unknown[]) => {
    (api.q ??= []).push(args);
  };
  const cal = function (...args: unknown[]) {
    if (!cal.loaded) {
      cal.ns = {};
      cal.q ??= [];
      const script = document.createElement("script");
      script.src = CAL_EMBED_SCRIPT;
      script.async = true;
      script.onerror = onError;
      document.head.appendChild(script);
      cal.loaded = true;
    }
    if (args[0] === "init") {
      const namespace = args[1];
      if (typeof namespace === "string") {
        const api = function (...a: unknown[]) {
          queue(api, a);
        } as CalApi;
        cal.ns![namespace] ??= api;
        queue(cal.ns![namespace], args);
        queue(cal, ["initNamespace", namespace]);
      } else {
        queue(cal, args);
      }
      return;
    }
    queue(cal, args);
  } as CalApi;
  w.Cal = cal;
  return cal;
}

/** The night's tokens as Cal's CSS variables (keys without the `--`). */
function theme(): Record<string, string> {
  const css = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) =>
    css.getPropertyValue(`--color-${name}`).trim() || fallback;
  const ground = token("paper", "#0b1628");
  const card = token("paper-dim", "#13223a");
  const line = token("line", "#1e2c44");
  const ink = token("ink", "#e8edf5");
  return {
    "cal-bg": ground,
    "cal-bg-default": ground,
    "cal-bg-muted": ground,
    "cal-bg-subtle": card,
    "cal-bg-emphasis": line,
    "cal-border": line,
    "cal-border-default": line,
    "cal-border-subtle": line,
    "cal-border-muted": line,
    "cal-border-emphasis": token("field", "#3b4c68"),
    "cal-border-booker": "transparent",
    "cal-text": token("ink-soft", "#b4bfcf"),
    "cal-text-default": ink,
    "cal-text-emphasis": ink,
    "cal-text-subtle": token("ink-faint", "#8e9ab0"),
    "cal-text-muted": token("ink-faint", "#8e9ab0"),
    /* The selected day and the confirm button: our primary, soft white
       with navy words. */
    "cal-brand": ink,
    "cal-brand-emphasis": token("accent", "#ffffff"),
    "cal-brand-text": token("navy", "#0d1b2e"),
  };
}

export default function CalEmbed() {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!CAL_LINK || !el || el.childElementCount > 0) return;
    const cal = calApi(() => setFailed(true));
    const vars = theme();
    cal("init", NAMESPACE, { origin: CAL_ORIGIN });
    const ns = cal.ns![NAMESPACE];
    ns("inline", {
      elementOrSelector: el,
      calLink: CAL_LINK,
      config: { layout: "month_view", theme: "dark" },
    });
    ns("ui", {
      theme: "dark",
      layout: "month_view",
      hideEventTypeDetails: true,
      cssVarsPerTheme: { dark: vars, light: vars },
    });
    /* A confirmed booking turns the panel beside the calendar into what to do
       before the call (CallBooked, 2026-12-10). Cal names the event both ways
       across versions; the panel only ever moves one way, so firing twice is
       harmless. */
    const booked = () => window.dispatchEvent(new CustomEvent(CALL_BOOKED_EVENT));
    for (const action of ["bookingSuccessfulV2", "bookingSuccessful"]) {
      ns("on", { action, callback: booked });
    }
  }, []);

  if (!CAL_LINK) return null;

  if (failed) {
    return (
      <p className="max-w-[52ch] text-[15px] leading-7 text-ink-soft">
        The calendar didn&rsquo;t load here.{" "}
        <a href={BOOKING_URL} className="font-semibold text-ink underline decoration-line-dark underline-offset-4 hover:decoration-ink">
          Pick a time on cal.com
        </a>
        , or email{" "}
        <a href={`mailto:${EMAIL}`} className="font-semibold text-ink underline decoration-line-dark underline-offset-4 hover:decoration-ink">
          {EMAIL}
        </a>
        .
      </p>
    );
  }

  /* The booker is about 470px tall on a laptop; the box holds that much so
     the page does not jump while it loads. */
  return <div ref={box} data-testid="cal-embed" className="min-h-[470px] w-full max-w-[780px]" />;
}
