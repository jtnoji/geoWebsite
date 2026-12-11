"use client";

import { useEffect } from "react";
import { intentFromHash } from "@/lib/contact";

/**
 * Picks /contact's tab from the URL (2026-12-04). Behavior only, like BarFill
 * and StageAutoplay: it renders nothing, and the tabs work without it, since
 * they are radio inputs that switch the panels with CSS.
 *
 * Both conversion buttons land on /contact as `#call` and `#audit`. The export
 * cannot know the hash, so it is read after hydration, and again whenever
 * something asks for a choice:
 * - a click on a same-page link: the header's pair points here too, and Next
 *   moves the hash with pushState, which fires no hashchange;
 * - hashchange, which back and forward do fire.
 * A choice the visitor made stands until the URL asks again. It only ever sets
 * `checked`, so the radio group always names the panel on show.
 */
export default function ContactIntent() {
  useEffect(() => {
    const pick = (hash: string) => {
      const intent = intentFromHash(hash);
      if (!intent) return;
      const input = document.querySelector<HTMLInputElement>(
        `input[name="intent"][value="${intent}"]`
      );
      if (input) input.checked = true;
    };

    pick(window.location.hash);
    /* A soft navigation from another page can mount this before Next has
       pushed the new URL; one frame later it has. */
    const frame = requestAnimationFrame(() => pick(window.location.hash));

    const onHash = () => pick(window.location.hash);
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const url = new URL(link.href, window.location.href);
      if (url.pathname === window.location.pathname) pick(url.hash);
    };
    window.addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return null;
}
