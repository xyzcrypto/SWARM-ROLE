"use client";

/**
 * "Skip to content" for keyboard and screen-reader users (audit F-32): the
 * first Tab on any page lands here, and Enter jumps past the header and its
 * dozen links to the page's own <main>. Invisible until focused.
 *
 * Pages render their own <main> (the header lives inside each page), so the
 * target is found at click time rather than by a fixed id. Without JS the
 * link still points at #main, which pages may adopt over time.
 */
export function SkipLink() {
  return (
    <a
      href="#main"
      onClick={(e) => {
        const main = document.querySelector("main");
        if (!main) return;
        e.preventDefault();
        if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
        main.focus({ preventScroll: true });
        main.scrollIntoView({ block: "start" });
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-gold-400 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink focus:shadow-elevate"
    >
      Skip to content
    </a>
  );
}
