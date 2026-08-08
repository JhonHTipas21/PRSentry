import { describe, it, expect } from "vitest";
import { RuleEngine } from "../../src/engine/RuleEngine.js";
import { FloatMonetaryValueRule } from "../../src/rules/FloatMonetaryValueRule.js";

describe("FloatMonetaryValueRule", () => {
  const engine = new RuleEngine();
  engine.registerRule(new FloatMonetaryValueRule());

  it("should flag parseFloat when assigned to a money-related variable name", () => {
    const code = `
      const amount = parseFloat(req.body.input);
    `;
    const findings = engine.analyzeCode("checkout.ts", code);
    expect(findings.length).toBe(1);
    expect(findings[0].ruleId).toBe("PAY-004");
    expect(findings[0].severity).toBe("HIGH");
  });

  it("should flag Number.parseFloat when parsing a money-related argument name", () => {
    const code = `
      const result = Number.parseFloat(priceInput);
    `;
    const findings = engine.analyzeCode("checkout.ts", code);
    expect(findings.length).toBe(1);
  });

  it("should not flag parseFloat when used for non-monetary variables", () => {
    const code = `
      const ratio = parseFloat(req.body.ratio);
      const index = parseFloat(req.body.index);
    `;
    const findings = engine.analyzeCode("calculator.ts", code);
    expect(findings.length).toBe(0);
  });

  it("should not flag parseInt when used for monetary variables (cents)", () => {
    const code = `
      const amountCents = parseInt(req.body.amount, 10);
    `;
    const findings = engine.analyzeCode("checkout.ts", code);
    expect(findings.length).toBe(0);
  });
});
