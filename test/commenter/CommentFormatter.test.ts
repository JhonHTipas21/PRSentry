import { describe, it, expect } from "vitest";
import { CommentFormatter } from "../../src/commenter/CommentFormatter.js";
import { Finding } from "../../src/rules/Finding.js";

describe("CommentFormatter", () => {
  const criticalFinding: Finding = {
    ruleId: "PAY-001",
    ruleName: "Missing Webhook HMAC Verification",
    severity: "CRITICAL",
    message: "This file appears to handle webhooks but does not perform signature verification.",
    file: "src/webhooks/stripe.ts",
    line: 1,
    snippet: "export async function handleWebhook(req, res) {}"
  };

  const highFinding: Finding = {
    ruleId: "PAY-002",
    ruleName: "Timing-Attack Vulnerable Signature Comparison",
    severity: "HIGH",
    message: "Signature comparison using === is vulnerable to timing attacks.",
    file: "src/webhooks/wompi.ts",
    line: 42,
    snippet: "if (received === expected) {}"
  };

  it("should return clean comment if no findings are found", () => {
    const comment = CommentFormatter.format([]);
    expect(comment).toContain("No payment-specific security issues were detected");
    expect(comment).not.toContain("Critical");
  });

  it("should include finding count in header", () => {
    const comment = CommentFormatter.format([criticalFinding, highFinding]);
    expect(comment).toContain("Found **2** issue(s)");
  });

  it("should sort findings by severity, critical first", () => {
    const comment = CommentFormatter.format([highFinding, criticalFinding]);
    const criticalPos = comment.indexOf("PAY-001");
    const highPos = comment.indexOf("PAY-002");
    expect(criticalPos).toBeLessThan(highPos);
  });

  it("should include the snippet in a code block", () => {
    const comment = CommentFormatter.format([criticalFinding]);
    expect(comment).toContain("```typescript");
    expect(comment).toContain(criticalFinding.snippet);
  });

  it("should include the disclaimer footer", () => {
    const comment = CommentFormatter.format([criticalFinding]);
    expect(comment).toContain("PRSentry is a deterministic static analysis tool");
  });
});
