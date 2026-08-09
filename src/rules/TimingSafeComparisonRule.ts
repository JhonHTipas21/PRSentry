import { SourceFile, SyntaxKind, Node } from "ts-morph";
import { Finding } from "./Finding.js";
import { SecurityRule } from "./SecurityRule.js";

export class TimingSafeComparisonRule implements SecurityRule {
  id = "PAY-002";
  name = "Timing-Attack Vulnerable Signature Comparison";
  description = "Signature comparisons must use constant-time algorithms to prevent timing attacks.";
  severity = "HIGH" as const;

  check(sourceFile: SourceFile): Finding[] {
    const findings: Finding[] = [];
    const filePath = sourceFile.getFilePath();

    const binaryExpressions = sourceFile.getDescendantsOfKind(SyntaxKind.BinaryExpression);

    const targetOperators = [
      SyntaxKind.EqualsEqualsEqualsToken,
      SyntaxKind.EqualsEqualsToken,
      SyntaxKind.ExclamationEqualsEqualsToken,
      SyntaxKind.ExclamationEqualsToken
    ];

    const signatureRegex = /(signature|hash|mac|token|checksum)/i;

    for (const expr of binaryExpressions) {
      const operator = expr.getOperatorToken().getKind();
      if (!targetOperators.includes(operator)) {
        continue;
      }

      const left = expr.getLeft();
      const right = expr.getRight();

      const leftText = left.getText();
      const rightText = right.getText();

      const isLeftSignature = signatureRegex.test(leftText);
      const isRightSignature = signatureRegex.test(rightText);

      if (isLeftSignature || isRightSignature) {
        const isLiteralOrNull = (node: Node) => {
          const kind = node.getKind();
          if (kind === SyntaxKind.NullKeyword) return true;
          if (kind === SyntaxKind.UndefinedKeyword) return true;
          if (kind === SyntaxKind.Identifier && node.getText() === "undefined") return true;
          if (kind === SyntaxKind.StringLiteral && (node.getText() === '""' || node.getText() === "''")) return true;
          if (kind === SyntaxKind.NoSubstitutionTemplateLiteral && node.getText() === "``") return true;
          return false;
        };

        if (isLiteralOrNull(left) || isLiteralOrNull(right)) {
          continue;
        }

        findings.push({
          ruleId: this.id,
          ruleName: this.name,
          severity: this.severity,
          message: `Vulnerable signature comparison using standard equality operator '${expr.getOperatorToken().getText()}'. Use 'crypto.timingSafeEqual' to compare cryptographic signatures and prevent timing attacks.`,
          file: filePath,
          line: expr.getStartLineNumber(),
          snippet: expr.getText(),
            recommendation: "Use crypto.timingSafeEqual or a similar constant-time comparison function instead of standard equality operators."
        });
      }
    }

    return findings;
  }
}
