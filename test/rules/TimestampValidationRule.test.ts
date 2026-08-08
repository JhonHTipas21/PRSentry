import { describe, it, expect } from "vitest";
import { RuleEngine } from "../../src/engine/RuleEngine.js";
import { TimestampValidationRule } from "../../src/rules/TimestampValidationRule.js";

describe("TimestampValidationRule", () => {
  const engine = new RuleEngine();
  engine.registerRule(new TimestampValidationRule());

  it("should flag webhook handler lacking timestamp validation", () => {
    const code = `
      // webhook handler
      export async function handleWebhook(req: any, res: any) {
        const signature = req.headers['x-signature'];
        const hash = verifySignature(req.body, signature);
        if (hash) {
          res.send("success");
        }
      }
    `;
    const findings = engine.analyzeCode("payment-webhook.ts", code);
    expect(findings.length).toBe(1);
    expect(findings[0].ruleId).toBe("PAY-003");
    expect(findings[0].severity).toBe("HIGH");
  });

  it("should not flag webhook handler doing explicit timestamp validation", () => {
    const code = `
      // webhook handler
      export async function handleWebhook(req: any, res: any) {
        const signature = req.headers['x-signature'];
        const timestamp = req.headers['x-timestamp'];
        
        // validate timestamp replay window
        const diff = Math.abs(Date.now() - Number(timestamp));
        if (diff > 300000) { // 5 minutes
          return res.status(400).send("Replay attack detected");
        }
        
        const hash = verifySignature(req.body, signature);
        if (hash) {
          res.send("success");
        }
      }
    `;
    const findings = engine.analyzeCode("payment-webhook.ts", code);
    expect(findings.length).toBe(0);
  });

  it("should not flag Stripe constructEvent webhooks", () => {
    const code = `
      import Stripe from 'stripe';
      export async function stripeWebhook(req: any, res: any) {
        const sig = req.headers['stripe-signature'];
        const event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
        res.send("success");
      }
    `;
    const findings = engine.analyzeCode("stripe-webhook.ts", code);
    expect(findings.length).toBe(0);
  });
});
