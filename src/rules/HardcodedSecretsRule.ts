import { SourceFile } from "ts-morph";
import { Finding } from "./Finding.js";
import { SecurityRule } from "./SecurityRule.js";

export class HardcodedSecretsRule implements SecurityRule {
  id = "PAY-005";
  name = "Hardcoded Secrets";
  description = "Sensitive variables such as API keys and webhook secrets must not be hardcoded in the source code.";
  severity = "CRITICAL" as const;

  check(sourceFile: SourceFile): Finding[] {
    const findings: Finding[] = [];
    return findings;
  }
}
