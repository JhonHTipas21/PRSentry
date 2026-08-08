import { describe, it, expect } from "vitest";
import { RuleEngine } from "../../src/engine/RuleEngine.js";
import { HardcodedSecretsRule } from "../../src/rules/HardcodedSecretsRule.js";

describe("HardcodedSecretsRule", () => {
  const engine = new RuleEngine();
  engine.registerRule(new HardcodedSecretsRule());

  it("should flag hardcoded secret keys assigned to variables", () => {
    const code = `
      const stripeKey = "prv_key_dummykeydummykey";
    `;
    const findings = engine.analyzeCode("config.ts", code);
    expect(findings.length).toBe(1);
    expect(findings[0].ruleId).toBe("PAY-005");
    expect(findings[0].severity).toBe("CRITICAL");
  });

  it("should flag hardcoded secret keys in property assignments", () => {
    const code = `
      const config = {
        api_key: "prv_key_dummykeydummykey"
      };
    `;
    const findings = engine.analyzeCode("config.ts", code);
    expect(findings.length).toBe(1);
  });

  it("should flag stand-alone string literals matching secret patterns", () => {
    const code = `
      const test = getClient("private_key_dummykeydummykey");
    `;
    const findings = engine.analyzeCode("config.ts", code);
    expect(findings.length).toBe(1);
  });

  it("should not flag env variable usage", () => {
    const code = `
      const stripeKey = process.env.STRIPE_SECRET_KEY;
    `;
    const findings = engine.analyzeCode("config.ts", code);
    expect(findings.length).toBe(0);
  });

  it("should not flag secret variable when assigned a placeholder", () => {
    const code = `
      const myWebhookSecret = "placeholder_secret";
      const dummyToken = "";
    `;
    const findings = engine.analyzeCode("config.ts", code);
    expect(findings.length).toBe(0);
  });
});
