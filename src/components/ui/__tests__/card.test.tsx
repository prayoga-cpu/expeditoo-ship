import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Card, CardContent, CardFooter, CardHeader } from "../card";

/**
 * mobile_density_spec.md §2 and §9. The primitives pad 12px on a phone and
 * 24px from `sm` — the 24px is only the primitive's own default. A caller that
 * sizes a gap or a padding at the base breakpoint sized it for every width
 * (that is what it meant before 2.108.0), so the primitive must not add its
 * `sm:` value beside it. jsdom applies no CSS: this pins the classes.
 */
const classesOf = (element: Element | null) =>
  (element?.getAttribute("class") ?? "").split(/\s+/);

const cardClasses = (className?: string) =>
  classesOf(render(<Card className={className} />).container.firstElementChild);

const contentClasses = (className?: string) =>
  classesOf(render(<CardContent className={className} />).container.firstElementChild);

describe("Card", () => {
  it("is 12px on a phone and 24px from sm when the caller says nothing", () => {
    const classes = cardClasses();
    expect(classes).toEqual(expect.arrayContaining(["py-3", "gap-3", "sm:py-6", "sm:gap-6"]));
  });

  it("leaves a caller's own gap alone from sm", () => {
    const classes = cardClasses("gap-0 space-y-4 p-3 sm:p-5");
    expect(classes).toContain("gap-0");
    expect(classes).not.toContain("sm:gap-6");
    expect(classes).not.toContain("sm:py-6");
    expect(classes).toContain("sm:p-5");
  });

  it("keeps a flush card flush at every width", () => {
    const classes = cardClasses("overflow-hidden p-0");
    expect(classes).toContain("p-0");
    expect(classes).not.toContain("py-3");
    expect(classes.some((c) => /^sm:p[ytb]?-/.test(c))).toBe(false);
  });

  it("restores only the side the caller did not size", () => {
    expect(cardClasses("pt-0")).toEqual(expect.arrayContaining(["pt-0", "sm:pb-6"]));
    expect(cardClasses("pt-0")).not.toContain("sm:py-6");
    expect(cardClasses("pb-2")).toEqual(expect.arrayContaining(["pb-2", "sm:pt-6"]));
  });

  // 2.111.0 review R1-1/R1-3: each axis and each logical side is counted on
  // its own, so a caller that sized one does not lose the other.
  it("restores only the gap axis the caller did not size", () => {
    expect(cardClasses("gap-x-4")).toEqual(expect.arrayContaining(["gap-x-4", "sm:gap-y-6"]));
    expect(cardClasses("gap-x-4")).not.toContain("sm:gap-6");
    expect(cardClasses("gap-y-1")).toEqual(expect.arrayContaining(["gap-y-1", "sm:gap-x-6"]));
    expect(cardClasses("gap-x-4 gap-y-1").some((c) => c.startsWith("sm:gap"))).toBe(false);
    expect(cardClasses("gap-2").some((c) => c.startsWith("sm:gap"))).toBe(false);
  });

  it("does not count a utility that only applies at a breakpoint", () => {
    expect(cardClasses("md:p-8")).toEqual(expect.arrayContaining(["py-3", "sm:py-6", "md:p-8"]));
  });
});

describe.each([
  ["CardContent", CardContent],
  ["CardHeader", CardHeader],
  ["CardFooter", CardFooter],
] as const)("%s", (_, Slot) => {
  const classes = (className?: string) =>
    classesOf(render(<Slot className={className} />).container.firstElementChild);

  it("is 12px from the side on a phone and 24px from sm by default", () => {
    expect(classes()).toEqual(expect.arrayContaining(["px-3", "sm:px-6"]));
  });

  it("keeps a caller's own side padding at every width", () => {
    expect(classes("p-0")).not.toContain("sm:px-6");
    const phoneOnly = classes("px-3 py-0 sm:p-4");
    expect(phoneOnly).not.toContain("sm:px-6");
    expect(phoneOnly).toContain("sm:p-4");
  });

  it("restores the other side when the caller sized only one", () => {
    expect(classes("pl-0")).toEqual(expect.arrayContaining(["pl-0", "sm:pr-6"]));
    expect(classes("pr-2")).toEqual(expect.arrayContaining(["pr-2", "sm:pl-6"]));
  });

  it("counts the logical sides: ps-4 is a start padding, not an unsized card", () => {
    expect(classes("ps-4")).toEqual(expect.arrayContaining(["ps-4", "sm:pr-6"]));
    expect(classes("ps-4")).not.toContain("sm:px-6");
    expect(classes("pe-4")).toEqual(expect.arrayContaining(["pe-4", "sm:pl-6"]));
    expect(classes("ps-4 pe-4")).not.toContain("sm:px-6");
    expect(classes("ps-4 pe-4").some((c) => /^sm:p[lrxse]-/.test(c))).toBe(false);
  });
});

describe("a doubled padding", () => {
  it("is not what a CardContent with its own phone padding renders", () => {
    // The Card is `py-3` on a phone already; content that sizes itself for a
    // phone says `py-0` there and restores its value from `sm`.
    const classes = contentClasses("space-y-2 px-3 py-0 sm:p-4");
    expect(classes).toEqual(expect.arrayContaining(["px-3", "py-0", "sm:p-4"]));
  });
});
