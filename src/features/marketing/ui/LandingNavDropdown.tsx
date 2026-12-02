"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavGroup } from "./nav-groups";

/**
 * One group of the bar, as a disclosure: a button that opens a short list of
 * links. Written by hand rather than with Radix for the reason the menu is
 * (`useMenuDialog`): it lives in the `lp` palette, and a portalled panel
 * leaves that scope and loses its colours.
 *
 *  - Click or Enter toggles; a mouse hovering opens it too, and leaving closes.
 *  - Escape closes and returns focus to the button; so does a click outside,
 *    and focus moving out of the group; choosing a link closes it.
 *  - No `role="menu"`: these are navigation links, and the menu role asks a
 *    screen reader to switch to a mode that arrow keys must then support.
 */
export function LandingNavDropdown({ group }: { group: NavGroup }) {
  const t = useTranslations("marketing.navbar");
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onPointerEnter={(event) => event.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(event) => event.pointerType === "mouse" && setOpen(false)}
      onBlur={(event) => {
        if (!root.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border-0 bg-transparent px-2 py-1.5 text-[14.5px] font-medium whitespace-nowrap text-[var(--lp-muted)] transition-colors hover:text-[var(--lp-text)] aria-expanded:text-[var(--lp-text)]"
      >
        {t(group.key)}
        <ChevronDown aria-hidden className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open ? (
        // `pt-2` is part of the panel, not a margin: the pointer crosses it
        // without leaving the group, so a hover-opened list does not close
        // on its way to the first link.
        <div id={panelId} className="absolute top-full left-1/2 z-10 -translate-x-1/2 pt-2">
          <ul className="m-0 flex min-w-[15rem] list-none flex-col gap-0.5 rounded-2xl bg-[var(--lp-bg2)] p-2 shadow-[0_18px_40px_-18px_rgba(2,12,32,0.5)] ring-1 ring-[var(--lp-line2)]">
            {group.links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-2 text-[14.5px] font-medium text-[var(--lp-text)] transition-colors hover:bg-[var(--lp-chip)]"
                >
                  {t(link.key)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
