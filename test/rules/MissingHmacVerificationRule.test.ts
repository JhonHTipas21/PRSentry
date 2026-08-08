import { describe, it, expect } from "vitest";
import { RuleEngine } from "../../src/engine/RuleEngine.js";
import { MissingHmacVerificationRule } from "../../src/rules/MissingHmacVerificationRule.js";

describe("MissingHmacVerificationRule", () => {
  const engine = new RuleEngine();
  engine.registerRule(new MissingHmacVerificationRule());

  it("should flag a webhook file that does not perform signature verification", () => {
    const code = `
      export async function handleWebhook(req: any, res: any) {
        const event = req.body;
        console.log("Processing event:", event.id);
        res.status(200).send("OK");
      }
    `;
    const findings = engine.analyzeCode("stripe-webhook.ts", code);
    expect(findings.length).toBe(1);
    expect(findings[0].ruleId).toBe("PAY-001");
    expect(findings[0].severity).toBe("CRITICAL");
  });

  it("should not flag a webhook file that verifies signature using stripe SDK", () => {
    const code = `
      import Stripe from 'stripe';
      const stripe = new Stripe('key', { apiVersion: '2023-10-16' });
      export async function handleWebhook(req: any, res: any) {
        const signature = req.headers['stripe-signature'];
        const event = stripe.webhooks.constructEvent(req.body, signature, 'secret');
        console.log("Secure event verified:", event.id);
        res.status(200).send("OK");
      }
    `;
    const findings = engine.analyzeCode("stripe-webhook.ts", code);
    expect(findings.length).toBe(0);
  });

  it("should not flag a webhook file that uses crypto HMAC", () => {
    const code = `
      import crypto from 'crypto';
      export async function handleWebhook(req: any, res: any) {
        const signature = req.headers['x-wompi-signature'];
        const hmac = crypto.createHmac('sha256', 'secret');
        const computedSignature = hmac.update(JSON.stringify(req.body)).digest('hex');
        if (crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(computedSignature))) {
          res.status(200).send("OK");
        } else {
          res.status(401).send("Unauthorized");
        }
      }
    `;
    const findings = engine.analyzeCode("wompi-webhook.ts", code);
    expect(findings.length).toBe(0);
  });

  it("should not flag files that are not webhook files", () => {
    const code = `
      export function add(a: number, b: number) {
        return a + b;
      }
    `;
    const findings = engine.analyzeCode("math.ts", code);
    expect(findings.length).toBe(0);
  });
});
