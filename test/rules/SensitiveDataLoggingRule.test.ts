import { describe, it, expect } from "vitest";
import { RuleEngine } from "../../src/engine/RuleEngine.js";
import { SensitiveDataLoggingRule } from "../../src/rules/SensitiveDataLoggingRule.js";

describe("SensitiveDataLoggingRule", () => {
  const engine = new RuleEngine();
  engine.registerRule(new SensitiveDataLoggingRule());

  it("should flag log statement printing a sensitive variable directly", () => {
    const code = `
      const cvv = "123";
      console.log(cvv);
    `;
    const findings = engine.analyzeCode("payment.ts", code);
    expect(findings.length).toBe(1);
    expect(findings[0].ruleId).toBe("PAY-008");
    expect(findings[0].severity).toBe("CRITICAL");
  });

  it("should flag log statement printing a sensitive property access", () => {
    const code = `
      logger.info(req.body.cardDetails.pan);
    `;
    const findings = engine.analyzeCode("payment.ts", code);
    expect(findings.length).toBe(1);
  });

  it("should flag log statement printing a sensitive identifier in string concatenation", () => {
    const code = `
      logger.error("Failed processing for card number: " + cardNo);
    `;
    const findings = engine.analyzeCode("payment.ts", code);
    expect(findings.length).toBe(1);
  });

  it("should not flag standard logging statements without sensitive identifiers", () => {
    const code = `
      console.log("Card transaction completed");
      logger.info("status is " + status);
    `;
    const findings = engine.analyzeCode("payment.ts", code);
    expect(findings.length).toBe(0);
  });
});
