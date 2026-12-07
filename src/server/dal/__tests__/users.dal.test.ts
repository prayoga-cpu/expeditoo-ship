import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/db", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
  },
}));

import { db } from "@/db";
import { userRoleEnum } from "@/db/schema";
import { assignDefaultRole, getPhonesByUserIds } from "../users.dal";

describe("usersDAL", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("assignDefaultRole", () => {
    it("inserts the 'shipper' role, which the user_role enum contains", async () => {
      // userHasRole's count query: the user holds no roles yet
      vi.mocked(db.select).mockReturnValue({
        from: () => ({ where: async () => [{ count: 0 }] }),
      } as never);

      const inserted: Record<string, unknown>[] = [];
      vi.mocked(db.insert).mockReturnValue({
        values: (row: Record<string, unknown>) => {
          inserted.push(row);
          return { returning: async () => [row] };
        },
      } as never);

      const row = await assignDefaultRole("user-1");

      expect(inserted).toHaveLength(1);
      expect(inserted[0]).toMatchObject({ userId: "user-1", role: "shipper" });
      // The v1 default was "buyer", which the pg enum rejects at runtime —
      // guard against any future default that the enum does not contain.
      expect(userRoleEnum.enumValues).toContain(inserted[0].role);
      expect(row).toMatchObject({ role: "shipper" });
    });
  });

  describe("getPhonesByUserIds", () => {
    const rowsFor = (rows: Record<string, unknown>[]) =>
      vi.mocked(db.select).mockReturnValue({
        from: () => ({
          leftJoin: () => ({ leftJoin: () => ({ where: async () => rows }) }),
        }),
      } as never);

    it("asks nothing for an empty page", async () => {
      expect((await getPhonesByUserIds([])).size).toBe(0);
      expect(db.select).not.toHaveBeenCalled();
    });

    it("prefers the profile phone, falls back to the driver's, and skips blanks", async () => {
      rowsFor([
        { userId: "both", profilePhone: " +33600000001 ", driverPhone: "+33600000002" },
        { userId: "driver-only", profilePhone: null, driverPhone: "+33600000002" },
        { userId: "blank-profile", profilePhone: "  ", driverPhone: "+33600000003" },
        { userId: "none", profilePhone: null, driverPhone: null },
        { userId: "blank-both", profilePhone: "", driverPhone: " " },
      ]);

      const phones = await getPhonesByUserIds(["both", "driver-only", "blank-profile", "none", "blank-both"]);

      expect(Object.fromEntries(phones)).toEqual({
        both: "+33600000001",
        "driver-only": "+33600000002",
        "blank-profile": "+33600000003",
      });
    });
  });
});
