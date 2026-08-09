import { SourceFile, SyntaxKind, CallExpression, ObjectLiteralExpression } from "ts-morph";
import { Finding } from "./Finding.js";
import { SecurityRule } from "./SecurityRule.js";

export class MissingIdempotencyKeyRule implements SecurityRule {
  id = "PAY-006";
  name = "Missing Idempotency Key";
  description = "Payment creation calls must include an idempotency key to prevent duplicate charges from network retries.";
  severity = "HIGH" as const;

  check(sourceFile: SourceFile): Finding[] {
    const findings: Finding[] = [];
    const filePath = sourceFile.getFilePath();

    const callExpressions = sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression) as CallExpression[];

    for (const expr of callExpressions) {
      const expressionText = expr.getExpression().getText();

      const stripePattern = /\.(charges|paymentIntents|payouts|subscriptions)\.create$/;
      if (stripePattern.test(expressionText)) {
        const args = expr.getArguments();
        
        let hasIdempotency = false;
        if (args.length >= 2) {
          const optionsArg = args[1];
          if (optionsArg.getKind() === SyntaxKind.ObjectLiteralExpression) {
            const obj = optionsArg as ObjectLiteralExpression;
            const properties = obj.getProperties();
            for (const prop of properties) {
              const name = prop.getText().toLowerCase();
              if (name.includes("idempotencykey") || name.includes("idempotency_key")) {
                hasIdempotency = true;
                break;
              }
            }
          } else {
            if (optionsArg.getText().toLowerCase().includes("idempotency")) {
              hasIdempotency = true;
            }
          }
        }

        if (!hasIdempotency) {
          findings.push({
            ruleId: this.id,
            ruleName: this.name,
            severity: this.severity,
            message: `Missing idempotency key in Stripe payment creation call '${expressionText}'. Provide an idempotency key in the options parameter to prevent duplicate charges.`,
            file: filePath,
            line: expr.getStartLineNumber(),
            snippet: expr.getText(),
              recommendation: "Include an 'idempotencyKey' or 'Idempotency-Key' header in your payment creation request to ensure that retries do not result in duplicate charges."
        });
        }
      }

      const isPostOrFetch = 
        expressionText.includes("axios.post") || 
        expressionText.includes("fetch") || 
        expressionText.includes("http.post");

      if (isPostOrFetch) {
        const args = expr.getArguments();
        if (args.length > 0) {
          const urlText = args[0].getText().toLowerCase();
          const isPaymentEndpoint = urlText.includes("charge") || urlText.includes("payment") || urlText.includes("transaction") || urlText.includes("payout");

          if (isPaymentEndpoint) {
            let hasIdempotency = false;
            for (const arg of args.slice(1)) {
              const argText = arg.getText().toLowerCase();
              if (argText.includes("idempotency-key") || argText.includes("idempotencykey") || argText.includes("idempotency_key")) {
                hasIdempotency = true;
                break;
              }
            }
            if (!hasIdempotency) {
              findings.push({
                ruleId: this.id,
                ruleName: this.name,
                severity: this.severity,
                message: `Missing idempotency key in payment API request. Re-trying payment requests without an idempotency key may lead to duplicate charges.`,
                file: filePath,
                line: expr.getStartLineNumber(),
                snippet: expr.getText(),
                  recommendation: "Include an 'idempotencyKey' or 'Idempotency-Key' header in your payment creation request to ensure that retries do not result in duplicate charges."
            });
            }
          }
        }
      }
    }

    return findings;
  }
}
