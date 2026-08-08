import { SourceFile } from "ts-morph";
import { Finding } from "./Finding.js";
import { SecurityRule } from "./SecurityRule.js";

export class SensitiveDataLoggingRule implements SecurityRule {
  id = "PAY-008";
  name = "Logging Sensitive Data / PII";
  description = "Sensitive cardholder data (PAN, CVV, PIN, expiration date) and PII must not be logged to console or files.";
  severity = "CRITICAL" as const;

  check(sourceFile: SourceFile): Finding[] {
    const findings: Finding[] = [];
    return findings;
  }
}
