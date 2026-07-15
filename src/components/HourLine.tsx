"use client";

import { useEffect, useState } from "react";

/** Footer signature for The Hour. Server renders the timeless line;
 *  after mount it becomes aware of the local evening. */
export function HourLine() {
  const [line, setLine] = useState("© 2026 VESPER — set after dusk");

  useEffect(() => {
    const update = () => {
      const now = new Date();
      const hour = now.getHours();
      const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      if (hour >= 17 && hour < 20) {
        setLine(`© 2026 VESPER — ${time}, almost the hour`);
      } else if (hour >= 20 || hour < 6) {
        setLine(`© 2026 VESPER — ${time}, the hour is ours`);
      } else {
        setLine("© 2026 VESPER — set after dusk");
      }
    };
    update();
    const t = window.setInterval(update, 60_000);
    return () => window.clearInterval(t);
  }, []);

  return <p className="footer-end">{line}</p>;
}
