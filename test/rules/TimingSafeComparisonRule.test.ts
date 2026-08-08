import { describe, it, expect } from "vitest";
import { RuleEngine } from "../../src/engine/RuleEngine.js";
import { TimingSafeComparisonRule } from "../../src/rules/TimingSafeComparisonRule.js";

describe("TimingSafeComparisonRule", () => {
  const engine = new RuleEngine();
  engine.registerRule(new TimingSafeComparisonRule());

  it("should flag vulnerable signature comparison using ===", () => {
    const code = `
      const receivedSignature = "abc";
      const computedSignature = "def";
      if (receivedSignature === computedSignature) {
        console.log("Valid");
      }
    `;
    const findings = engine.analyzeCode("test.ts", code);
    expect(findings.length).toBe(1);
    expect(findings[0].ruleId).toBe("PAY-002");
    expect(findings[0].severity).toBe("HIGH");
  });

  it("should flag vulnerable token comparison using ==", () => {
    const code = `
      const match = userToken == serverToken;
    `;
    const findings = engine.analyzeCode("test.ts", code);
    expect(findings.length).toBe(1);
  });

  it("should not flag constant-time signature comparison using timingSafeEqual", () => {
    const code = `
      import crypto from "crypto";
      const match = crypto.timingSafeEqual(Buffer.from(receivedSignature), Buffer.from(computedSignature));
    `;
    const findings = engine.analyzeCode("test.ts", code);
    expect(findings.length).toBe(0);
  });

  it("should not flag signature comparison with null or undefined or empty string", () => {
    const code = `
      if (signature === null) {}
      if (signature === undefined) {}
      if (token === "") {}
    `;
    const findings = engine.analyzeCode("test.ts", code);
    expect(findings.length).toBe(0);
  });
});
