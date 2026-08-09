import { SourceFile, SyntaxKind, CallExpression, Identifier, PropertyAccessExpression } from "ts-morph";
import { Finding } from "./Finding.js";
import { SecurityRule } from "./SecurityRule.js";

export class SensitiveDataLoggingRule implements SecurityRule {
  id = "PAY-008";
  name = "Logging Sensitive Data / PII";
  description = "Sensitive cardholder data (PAN, CVV, PIN, expiration date) and PII must not be logged to console or files.";
  severity = "CRITICAL" as const;

  check(sourceFile: SourceFile): Finding[] {
    const findings: Finding[] = [];
    const filePath = sourceFile.getFilePath();

    const callExpressions = sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression) as CallExpression[];
    const sensitiveRegex = /(card|cvv|cvc|pan|holder|expiry|expiration|\bpin)/i;

    for (const expr of callExpressions) {
      const expressionText = expr.getExpression().getText();
      const isLogging = /^(console|logger)\./.test(expressionText);

      if (isLogging) {
        const args = expr.getArguments();
        let leakedVarName = "";

        for (const arg of args) {
          if (arg.getKind() === SyntaxKind.Identifier) {
            const ident = arg as Identifier;
            if (sensitiveRegex.test(ident.getText())) {
              leakedVarName = ident.getText();
              break;
            }
          }

          const propAccesses = arg.getDescendantsOfKind(SyntaxKind.PropertyAccessExpression) as PropertyAccessExpression[];
          for (const prop of propAccesses) {
            if (sensitiveRegex.test(prop.getName())) {
              leakedVarName = prop.getText();
              break;
            }
          }

          if (leakedVarName) break;

          const idents = arg.getDescendantsOfKind(SyntaxKind.Identifier) as Identifier[];
          for (const ident of idents) {
            if (sensitiveRegex.test(ident.getText())) {
              leakedVarName = ident.getText();
              break;
            }
          }

          if (leakedVarName) break;
        }

        if (leakedVarName) {
          findings.push({
            ruleId: this.id,
            ruleName: this.name,
            severity: this.severity,
            message: `Sensitive data or PII leak detected in log statement. Avoid logging variables containing '${leakedVarName}' to logs.`,
            file: filePath,
            line: expr.getStartLineNumber(),
            snippet: expr.getText(),
              recommendation: "Mask or remove sensitive PII (like credit card numbers, CVV, or passwords) before logging. Consider using a dedicated redaction logger."
        });
        }
      }
    }

    return findings;
  }
}
