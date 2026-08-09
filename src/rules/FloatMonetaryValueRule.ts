import { SourceFile, SyntaxKind, CallExpression, VariableDeclaration } from "ts-morph";
import { Finding } from "./Finding.js";
import { SecurityRule } from "./SecurityRule.js";

export class FloatMonetaryValueRule implements SecurityRule {
  id = "PAY-004";
  name = "Use of Floats for Monetary Values";
  description = "Monetary values should not be handled using floating-point arithmetic due to potential rounding errors.";
  severity = "HIGH" as const;

  check(sourceFile: SourceFile): Finding[] {
    const findings: Finding[] = [];
    const filePath = sourceFile.getFilePath();

    const callExpressions = sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression) as CallExpression[];
    const moneyRegex = /(amount|money|price|total|balance|charge|payment|fee|cost|currency|value)/i;

    for (const expr of callExpressions) {
      const expression = expr.getExpression();
      const expressionText = expression.getText();

      const isParseFloat = 
        expressionText === "parseFloat" || 
        expressionText === "Number.parseFloat";

      if (isParseFloat) {
        let isMoneyRelated = false;
        
        const varDecl = expr.getFirstAncestorByKind(SyntaxKind.VariableDeclaration) as VariableDeclaration | undefined;
        if (varDecl && moneyRegex.test(varDecl.getName())) {
          isMoneyRelated = true;
        }

        const args = expr.getArguments();
        if (args.length > 0 && moneyRegex.test(args[0].getText())) {
          isMoneyRelated = true;
        }

        if (moneyRegex.test(filePath) && (varDecl || args.length > 0)) {
          isMoneyRelated = true;
        }

        if (isMoneyRelated) {
          findings.push({
            ruleId: this.id,
            ruleName: this.name,
            severity: this.severity,
            message: `Floating-point parsing detected with '${expressionText}'. Use integer cents or an arbitrary-precision library (e.g. Decimal.js, big.js) for monetary values to prevent rounding errors.`,
            file: filePath,
            line: expr.getStartLineNumber(),
            snippet: expr.getText(),
              recommendation: "Perform monetary calculations using integers (cents) or a specialized decimal arithmetic library to avoid floating-point precision errors."
        });
        }
      }
    }

    return findings;
  }
}
