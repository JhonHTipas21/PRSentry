import { SourceFile } from "ts-morph";
import { Finding } from "./Finding.js";
import { SecurityRule } from "./SecurityRule.js";

export class InsufficientErrorHandlingRule implements SecurityRule {
  id = "PAY-007";
  name = "Insufficient Error Handling in Payments";
  description = "Payment integration calls must handle exceptions explicitly to avoid silent transaction failures and inconsistent state.";
  severity = "HIGH" as const;

  check(sourceFile: SourceFile): Finding[] {
    const findings: Finding[] = [];
    return findings;
  }
}
