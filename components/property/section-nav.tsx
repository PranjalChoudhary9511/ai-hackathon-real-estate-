"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function SectionNav({ sections }: { sections: { id: string; label: string }[] }) {
  const [active, setActive] = useState(sections[0]?.id);
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-40% 0px -55% 0px" },
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [sections]);
  return (
    <nav className="sticky top-16 z-20 -mx-4 border-b border-line bg-white/95 px-4 backdrop-blur md:top-[72px] md:mx-0 md:px-0">
      <div className="flex gap-6 overflow-x-auto no-scrollbar">
        {sections.map((s) => (
          <a key={s.id} href={`#${s.id}`} className={cn("whitespace-nowrap border-b-2 py-3.5 text-[15px] font-medium transition-colors", active === s.id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink")}>
            {s.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
