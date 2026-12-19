import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { formatMoney, majorToMinor, minorToMajor } from "../src/shared/config/currencies";
import { documentNumber, NUMBER_PREFIX } from "../src/shared/lib/numbers";
import { addDays, isDateString, weekdayOf } from "../src/shared/lib/zoned-time";

describe("currencies & minor-unit math", () => {
  it("converts major <-> minor units without floating-point drift", () => {
    assert.equal(majorToMinor(19.99), 1999);
    assert.equal(majorToMinor(0.1 + 0.2), 30);
    assert.equal(minorToMajor(1999), 19.99);
  });

  it("formats money with the requested currency code", () => {
    const ghs = formatMoney(12550, "GHS");
    assert.ok(ghs.includes("125.50"), `Expected 125.50 in "${ghs}"`);
  });
});

describe("document numbers", () => {
  it("generates PREFIX-YYMMDD-XXXXX codes using unambiguous characters", () => {
    const fixedDate = new Date("2026-12-19T12:00:00Z");
    const num = documentNumber(NUMBER_PREFIX.sale, fixedDate);
    assert.match(num, /^MD-261219-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{5}$/);
  });
});

describe("zoned-time date helpers", () => {
  it("validates YYYY-MM-DD strings and computes weekdays and day offsets", () => {
    assert.equal(isDateString("2026-12-19"), true);
    assert.equal(isDateString("2026-13-01"), false);
    assert.equal(isDateString("not-a-date"), false);
    assert.equal(addDays("2026-12-19", 1), "2026-12-20");
    assert.equal(addDays("2026-12-31", 1), "2027-01-01");
    // 2026-12-19 is a Saturday (6)
    assert.equal(weekdayOf("2026-12-19"), 6);
  });
});
