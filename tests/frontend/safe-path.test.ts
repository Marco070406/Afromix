import { expect, test } from "vitest";
import { safePath } from "@/app/(frontend)/lib/safe-path";

test("garde les pages du site", () => {
  expect(safePath("/admin?tab=users")).toBe("/admin?tab=users");
  expect(safePath("/")).toBe("/");
});

test.each([null, "", "https://pirate.test", "//pirate.test", "/\\pirate.test", "javascript:alert(1)"])(
  "remplace une adresse extérieure ou vide (%s)",
  (path) => expect(safePath(path, "/admin")).toBe("/admin")
);
