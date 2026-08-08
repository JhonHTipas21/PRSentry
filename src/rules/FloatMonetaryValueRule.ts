import { SourceFile } from "ts-morph";
import { Finding } from "./Finding.js";
import { SecurityRule } from "./SecurityRule.js";

export class FloatMonetaryValueRule implements SecurityRule {
  id = "PAY-004";
  name = "Use of Floats for Monetary Values";
  description = "Monetary values should not be handled using floating-point arithmetic due to potential rounding errors.";
  severity = "HIGH" as const;

  check(sourceFile: SourceFile): Finding[] {
    const findings: Finding[] = [];
    return findings;
  }
}
