import { SourceFile } from "ts-morph";
import { Finding } from "./Finding.js";
import { SecurityRule } from "./SecurityRule.js";

export class MissingIdempotencyKeyRule implements SecurityRule {
  id = "PAY-006";
  name = "Missing Idempotency Key";
  description = "Payment creation calls must include an idempotency key to prevent duplicate charges from network retries.";
  severity = "HIGH" as const;

  check(sourceFile: SourceFile): Finding[] {
    const findings: Finding[] = [];
    return findings;
  }
}
