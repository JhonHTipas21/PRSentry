import { describe, it, expect } from "vitest";
import { RuleEngine } from "../../src/engine/RuleEngine.js";
import { InsufficientErrorHandlingRule } from "../../src/rules/InsufficientErrorHandlingRule.js";

describe("InsufficientErrorHandlingRule", () => {
  const engine = new RuleEngine();
  engine.registerRule(new InsufficientErrorHandlingRule());

  it("should flag payment code with empty catch block", () => {
    const code = `
      try {
        await stripe.charges.create({ amount: 100 });
      } catch (err) {
      }
    `;
    const findings = engine.analyzeCode("checkout.ts", code);
    expect(findings.length).toBe(1);
    expect(findings[0].ruleId).toBe("PAY-007");
    expect(findings[0].severity).toBe("HIGH");
  });

  it("should flag payment code with log-only catch block", () => {
    const code = `
      try {
        await stripe.charges.create({ amount: 100 });
      } catch (err) {
        console.error("Error processing payment: ", err);
      }
    `;
    const findings = engine.analyzeCode("checkout.ts", code);
    expect(findings.length).toBe(1);
  });

  it("should not flag catch block that rethrows the error", () => {
    const code = `
      try {
        await stripe.charges.create({ amount: 100 });
      } catch (err) {
        console.error(err);
        throw err;
      }
    `;
    const findings = engine.analyzeCode("checkout.ts", code);
    expect(findings.length).toBe(0);
  });

  it("should not flag catch block that returns or performs database updates", () => {
    const code = `
      try {
        await stripe.charges.create({ amount: 100 });
      } catch (err) {
        await db.transactions.update({ status: 'FAILED' });
        return { success: false };
      }
    `;
    const findings = engine.analyzeCode("checkout.ts", code);
    expect(findings.length).toBe(0);
  });

  it("should not flag non-payment code with empty catch block", () => {
    const code = `
      try {
        const fileContent = fs.readFileSync("temp.txt");
      } catch (err) {
      }
    `;
    const findings = engine.analyzeCode("utils.ts", code);
    expect(findings.length).toBe(0);
  });
});
