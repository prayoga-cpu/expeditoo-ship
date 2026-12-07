import { describe, it, expect } from "vitest";
import { notificationLink, safeInternalPath } from "../notification-link";

describe("safeInternalPath", () => {
  it("accepts a path inside the app, query and fragment included", () => {
    expect(safeInternalPath("/listing/abc")).toBe("/listing/abc");
    expect(safeInternalPath("/admin/expedion?tab=paid#x")).toBe("/admin/expedion?tab=paid#x");
  });

  it.each([
    "//evil.example/x",
    "/\\evil.example",
    "https://evil.example/listing/1",
    "http://evil.example",
    "javascript:alert(1)",
    "listing/1",
    "/ok\nevil",
    "",
  ])("refuses %j", (raw) => {
    expect(safeInternalPath(raw)).toBeNull();
  });

  it("refuses what is not a string", () => {
    expect(safeInternalPath(null)).toBeNull();
    expect(safeInternalPath(undefined)).toBeNull();
    expect(safeInternalPath(42)).toBeNull();
  });
});

describe("notificationLink", () => {
  it("prefers the row's link_url over data.linkUrl and the fallback", () => {
    expect(notificationLink("/listing/1", { linkUrl: "/other" }, "/notifications")).toBe("/listing/1");
  });

  it("falls back to data.linkUrl when the row has none", () => {
    expect(notificationLink(null, { linkUrl: "/deliveries/2" }, "/notifications")).toBe("/deliveries/2");
  });

  it("falls back to the guess from the resource when neither is usable", () => {
    expect(notificationLink(undefined, undefined, "/listing/3")).toBe("/listing/3");
    expect(notificationLink("https://evil.example", { linkUrl: "//evil.example" }, "/notifications")).toBe("/notifications");
  });

  it("skips an unsafe row link in favour of a safe data link", () => {
    expect(notificationLink("//evil.example", { linkUrl: "/listing/4" }, "/notifications")).toBe("/listing/4");
  });
});
