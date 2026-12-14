"use client";

import { useEffect, useMemo, useState } from "react";

type TocItem = { id: string; text: string; level: number };

/** Plain "On this page" list; the section in view is highlighted. */
// Past this many entries the subsections are dropped so the list stays readable.
const MAX_ITEMS = 16;

export function ArticleToc({ items: allItems }: { items: TocItem[] }) {
  const items = useMemo(
    () => (allItems.length > MAX_ITEMS ? allItems.filter((item) => item.level <= 2) : allItems),
    [allItems]
  );
  const [active, setActive] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const update = () => {
      let current = items[0]?.id ?? "";
      for (const item of items) {
        const element = document.getElementById(item.id);
        if (element && element.getBoundingClientRect().top <= 140) current = item.id;
      }
      // At the end of the page the last sections can't reach the top, so the last one wins.
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom && items.length > 0) current = items[items.length - 1].id;
      setActive(current);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [items]);

  if (items.length < 2) return null;

  return (
    <nav aria-label="On this page" className="scrollbar-hide max-h-[calc(100vh-8rem)] overflow-y-auto text-sm">
      <p className="font-medium text-foreground">On this page</p>
      <ul className="mt-3 space-y-2 border-l border-border">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={active === item.id ? "location" : undefined}
              className={`-ml-px block border-l py-0.5 leading-snug transition-colors ${
                item.level > 2 ? "pl-6" : "pl-3"
              } ${
                active === item.id
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
