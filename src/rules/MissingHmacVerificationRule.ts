import { SourceFile } from "ts-morph";
import { Finding } from "./Finding.js";
import { SecurityRule } from "./SecurityRule.js";

export class MissingHmacVerificationRule implements SecurityRule {
  id = "PAY-001";
  name = "Missing Webhook HMAC Verification";
  description = "Webhook endpoints must verify the request signature (HMAC) to prevent unauthorized execution of actions.";
  severity = "CRITICAL" as const;

  check(sourceFile: SourceFile): Finding[] {
    const findings: Finding[] = [];
    const filePath = sourceFile.getFilePath();

    // Check if the file is likely a webhook handler
    const isWebhookFile = 
      filePath.toLowerCase().includes("webhook") || 
      sourceFile.getFullText().toLowerCase().includes("webhook");

    if (!isWebhookFile) {
      return findings;
    }

    // Check if there is any signature verification logic
    const fullText = sourceFile.getFullText();
    const hasSignatureVerification =
      fullText.includes("createHmac") ||
      fullText.includes("constructEvent") ||
      fullText.includes("timingSafeEqual") ||
      fullText.includes("verifySignature") ||
      fullText.includes("signatureVerify") ||
      fullText.includes("verifyHeader") ||
      fullText.includes("stripe-signature") ||
      fullText.includes("x-signature") ||
      fullText.includes("wompi-signature");

    if (!hasSignatureVerification) {
      findings.push({
        ruleId: this.id,
        ruleName: this.name,
        severity: this.severity,
        message: "This file appears to handle webhooks but does not perform signature (HMAC) verification. This allows attackers to forge webhook events.",
        file: filePath,
        line: 1,
        snippet: sourceFile.getFullText().slice(0, 150) + "...",
        recommendation: "Use the SDK's built-in signature verification method (e.g., stripe.webhooks.constructEvent) or verify the HMAC using crypto.createHmac before processing the payload."
      });
    }

    return findings;
  }
}
