import test from "node:test";
import assert from "node:assert/strict";
import { areaOf, calculate, Rate, Measure } from "../lib/domain";
const measure: Measure = {
  mode: "sections",
  sections: [
    { length: 20, width: 30 },
    { length: 8, width: 10 },
  ],
};
const a: Rate = { id: "v1", material: "Asphalt", low: 25, high: 40, minimum: 15000, active: true };
test("two rectangles total 680 sq ft", () => assert.equal(areaOf(measure), 680));
test("round after summing", () =>
  assert.equal(
    areaOf({
      mode: "sections",
      sections: [
        { length: 2, width: 1.2 },
        { length: 2, width: 1.2 },
      ],
    }),
    5,
  ));
test("minimum is applied to each bound independently", () => {
  const p = calculate({ mode: "area", area: 500 }, true, a);
  assert.equal(p.low, 15000);
  assert.equal(p.high, 20000);
  const s = calculate({ mode: "area", area: 100 }, true, a);
  assert.equal(s.low, s.high);
  assert.equal(s.low, 15000);
});
test("materials and versions differ", () => {
  assert.deepEqual(calculate(measure, true, a), {
    area: 680,
    low: 17000,
    high: 27200,
    covered: true,
    rateId: "v1",
  });
  assert.deepEqual(calculate(measure, true, { ...a, id: "v2", material: "Concrete", low: 40, high: 60 }), {
    area: 680,
    low: 27200,
    high: 40800,
    covered: true,
    rateId: "v2",
  });
});
test("unknown, inactive, unserved and unscaled cases do not produce prices", () => {
  for (const p of [
    calculate(measure, true),
    calculate(measure, true, { ...a, active: false }),
    calculate(measure, false, a),
    calculate({ mode: "photo" }, true, a),
    calculate({ mode: "review" }, true, a),
  ]) {
    assert.equal(p.low, null);
    assert.equal(p.high, null);
  }
});
