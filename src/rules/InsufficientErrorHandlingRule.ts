import { SourceFile, SyntaxKind, CatchClause, TryStatement, Statement } from "ts-morph";
import { Finding } from "./Finding.js";
import { SecurityRule } from "./SecurityRule.js";

export class InsufficientErrorHandlingRule implements SecurityRule {
  id = "PAY-007";
  name = "Insufficient Error Handling in Payments";
  description = "Payment integration calls must handle exceptions explicitly to avoid silent transaction failures and inconsistent state.";
  severity = "HIGH" as const;

  check(sourceFile: SourceFile): Finding[] {
    const findings: Finding[] = [];
    const filePath = sourceFile.getFilePath();

    const catchClauses = sourceFile.getDescendantsOfKind(SyntaxKind.CatchClause) as CatchClause[];
    const paymentRegex = /(stripe|wompi|charge|refund|payment|payout|transaction|checkout|pay)\b/i;

    for (const catchClause of catchClauses) {
      // Find the corresponding try statement
      const tryStmt = catchClause.getParent() as TryStatement;
      if (!tryStmt) continue;

      const tryText = tryStmt.getTryBlock().getText();
      const isPaymentRelated = paymentRegex.test(tryText);

      if (isPaymentRelated) {
        const block = catchClause.getBlock();
        const statements = block.getStatements();

        const isLogStatement = (stmt: Statement): boolean => {
          if (stmt.getKind() !== SyntaxKind.ExpressionStatement) return false;
          const exprStmt = stmt as any;
          if (typeof exprStmt.getExpression !== "function") return false;
          const expr = exprStmt.getExpression();
          if (expr.getKind() !== SyntaxKind.CallExpression) return false;
          const text = expr.getExpression().getText();
          return /^(console|logger)\./.test(text);
        };

        const hasNoHandling = statements.length === 0 || statements.every(isLogStatement);

        if (hasNoHandling) {
          findings.push({
            ruleId: this.id,
            ruleName: this.name,
            severity: this.severity,
            message: `Insufficient error handling in payment block. The catch block is empty or only logs the error, which can leave the transaction in an inconsistent state. Re-throw the error, return a failure, or update the database transaction status.`,
            file: filePath,
            line: catchClause.getStartLineNumber(),
            snippet: catchClause.getText(),
              recommendation: "Ensure that catch blocks in payment flows actively handle the failure by updating the transaction state, retrying securely, or explicitly throwing an error to prevent silent failures."
        });
        }
      }
    }

    return findings;
  }
}
