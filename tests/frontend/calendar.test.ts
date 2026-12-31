import { describe, expect, test } from "vitest";
import { addDays, addMonths, monthWeeks, toDayKey } from "@/app/(frontend)/lib/calendar";

describe("calendrier", () => {
  test("passe au mois et à l'année suivants", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
  });

  test("ramène le 31 au dernier jour d'un mois plus court", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2027-03-31", -1)).toBe("2027-02-28");
  });

  test("range chaque mois en semaines complètes à partir du lundi", () => {
    for (let month = 0; month < 48; month++) {
      const first = addMonths("2026-01-01", month);
      const weeks = monthWeeks(first);
      const days = weeks.flat();
      expect(new Date(`${days[0]}T12:00`).getDay()).toBe(1);
      expect(new Set(days).size).toBe(weeks.length * 7);
      expect(weeks[0]).toContain(first);
      expect(weeks[weeks.length - 1]).toContain(addDays(addMonths(first, 1), -1));
    }
  });

  test("utilise la date locale", () => {
    expect(toDayKey(new Date(2027, 0, 5, 23, 59))).toBe("2027-01-05");
  });
});
