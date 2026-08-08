import { describe, it, expect } from "vitest";
import { RuleEngine } from "../../src/engine/RuleEngine.js";
import { MissingIdempotencyKeyRule } from "../../src/rules/MissingIdempotencyKeyRule.js";

describe("MissingIdempotencyKeyRule", () => {
  const engine = new RuleEngine();
  engine.registerRule(new MissingIdempotencyKeyRule());

  it("should flag Stripe payments create calls missing options object", () => {
    const code = `
      await stripe.paymentIntents.create({ amount: 1000, currency: "usd" });
    `;
    const findings = engine.analyzeCode("payment.ts", code);
    expect(findings.length).toBe(1);
    expect(findings[0].ruleId).toBe("PAY-006");
  });

  it("should flag Stripe payments create calls having options object but missing idempotencyKey", () => {
    const code = `
      await stripe.charges.create({ amount: 1000 }, { stripeAccount: "acct_123" });
    `;
    const findings = engine.analyzeCode("payment.ts", code);
    expect(findings.length).toBe(1);
  });

  it("should flag generic payment fetch requests lacking idempotency headers", () => {
    const code = `
      await fetch("https://api.wompi.co/v1/transactions", {
        method: "POST",
        body: JSON.stringify({ amount: 1000 })
      });
    `;
    const findings = engine.analyzeCode("payment.ts", code);
    expect(findings.length).toBe(1);
  });

  it("should not flag Stripe payments create calls with idempotencyKey or idempotency_key", () => {
    const code = `
      await stripe.paymentIntents.create({ amount: 1000 }, { idempotencyKey: "key-123" });
      await stripe.charges.create({ amount: 1000 }, { idempotency_key: "key-456" });
    `;
    const findings = engine.analyzeCode("payment.ts", code);
    expect(findings.length).toBe(0);
  });

  it("should not flag generic payment fetch requests with idempotency headers", () => {
    const code = `
      await fetch("https://api.wompi.co/v1/transactions", {
        method: "POST",
        headers: {
          "Idempotency-Key": "key-123"
        },
        body: JSON.stringify({ amount: 1000 })
      });
    `;
    const findings = engine.analyzeCode("payment.ts", code);
    expect(findings.length).toBe(0);
  });
});
