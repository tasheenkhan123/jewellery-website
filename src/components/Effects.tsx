"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Progressive-enhancement layer: marks <html> as JS-capable and drives
 *  scroll reveals for [data-reveal] / [data-reveal-stagger] / .star-pivot.
 *  Re-scans on EVERY route change — without this, client-side navigation
 *  leaves newly mounted sections unobserved and therefore invisible.
 *  Without JS or with reduced motion, everything is simply visible. */
export function Effects() {
  const pathname = usePathname();

  useEffect(() => {
    document.documentElement.classList.add("js");
    if (window.location.search.includes("noanim")) {
      document.documentElement.classList.add("noanim");
    }

    // The Hour: the gallery follows the local evening. ?hour=day|dusk|night previews a state.
    const setHour = () => {
      const forced = new URLSearchParams(window.location.search).get("hour");
      const h = new Date().getHours();
      const state = forced ?? (h >= 17 && h < 20 ? "dusk" : h >= 20 || h < 6 ? "night" : "day");
      document.documentElement.setAttribute("data-hour", state);
    };
    setHour();
    const hourTimer = window.setInterval(setHour, 60_000);
    const els = document.querySelectorAll("[data-reveal], [data-reveal-stagger], .star-pivot");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    els.forEach((el) => {
      if (!el.classList.contains("is-in")) io.observe(el);
    });
    return () => {
      io.disconnect();
      window.clearInterval(hourTimer);
    };
  }, [pathname]);

  return null;
}
