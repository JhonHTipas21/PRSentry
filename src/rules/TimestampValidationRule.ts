import { SourceFile } from "ts-morph";
import { Finding } from "./Finding.js";
import { SecurityRule } from "./SecurityRule.js";

export class TimestampValidationRule implements SecurityRule {
  id = "PAY-003";
  name = "Missing Webhook Timestamp Validation";
  description = "Webhook events must validate their timestamp against a tolerance window (e.g., 5 minutes) to protect against replay attacks.";
  severity = "HIGH" as const;

  check(sourceFile: SourceFile): Finding[] {
    const findings: Finding[] = [];
    const filePath = sourceFile.getFilePath();

    const isWebhookFile = 
      filePath.toLowerCase().includes("webhook") || 
      sourceFile.getFullText().toLowerCase().includes("webhook");

    if (!isWebhookFile) {
      return findings;
    }

    const fullText = sourceFile.getFullText();

    // Stripe SDK automatically performs timestamp validation in constructEvent
    if (fullText.includes("constructEvent")) {
      return findings;
    }

    // Check for explicit timestamp validation
    const hasCurrentTimeCall = fullText.includes("Date.now") || fullText.includes("new Date");
    const hasTimestampVariable = /\b(timestamp|time|epoch|created|ts)\b/i.test(fullText);

    // Look for subtraction or comparison indicating difference calculation
    const hasMathCheck = 
      fullText.includes("-") && 
      (fullText.includes("Math.abs") || fullText.includes("<") || fullText.includes(">"));

    if (!hasCurrentTimeCall || !hasTimestampVariable || !hasMathCheck) {
      findings.push({
        ruleId: this.id,
        ruleName: this.name,
        severity: this.severity,
        message: "Missing replay attack protection. Webhook handler should validate that the event timestamp is within a short tolerance window (e.g., 5 minutes) of the current server time.",
        file: filePath,
        line: 1,
        snippet: sourceFile.getFullText().slice(0, 150) + "...",
          recommendation: "Extract the timestamp from the webhook header and reject the request if the difference between the current time and the timestamp exceeds your tolerance (e.g., 5 minutes) to prevent replay attacks."
    });
    }

    return findings;
  }
}
