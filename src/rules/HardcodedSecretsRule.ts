import { SourceFile, SyntaxKind, VariableDeclaration, PropertyAssignment, StringLiteral } from "ts-morph";
import { Finding } from "./Finding.js";
import { SecurityRule } from "./SecurityRule.js";

export class HardcodedSecretsRule implements SecurityRule {
  id = "PAY-005";
  name = "Hardcoded Secrets";
  description = "Sensitive variables such as API keys and webhook secrets must not be hardcoded in the source code.";
  severity = "CRITICAL" as const;

  check(sourceFile: SourceFile): Finding[] {
    const findings: Finding[] = [];
    const filePath = sourceFile.getFilePath();

    const nameRegex = /(secret|key|token|password|passwd|credential)/i;
    const valueRegex = /^(sk_test_|sk_live_|prv_key_|private_key_|gsk_|[a-zA-Z0-9+/]{32,}|[a-f0-9]{32,})/i;
    
    const placeholderWhitelist = [
      "placeholder", "dummy", "secret", "env", "key", "token", "password", "my-secret", "some-secret", "xyz", "abc"
    ];

    const isSecretString = (text: string): boolean => {
      const cleanText = text.replace(/['"`]/g, "").trim();
      if (!cleanText || cleanText.length < 8) return false;
      
      // If it starts with a known prefix, it's definitely a secret, bypass placeholders (like "test" matching test keys)
      if (/^(sk_test_|sk_live_|prv_key_|private_key_|gsk_)/i.test(cleanText)) {
        return true;
      }
      
      // Otherwise check if it matches placeholder patterns
      if (placeholderWhitelist.some(p => cleanText.toLowerCase().includes(p))) return false;
      if (cleanText.toLowerCase().includes("test_placeholder") || cleanText.toLowerCase() === "test") return false;
      
      if (valueRegex.test(cleanText)) return true;
      
      const hasNumbers = /[0-9]/.test(cleanText);
      const hasLetters = /[a-zA-Z]/.test(cleanText);
      if (cleanText.length >= 16 && hasNumbers && hasLetters) {
        return true;
      }
      return false;
    };

    const varDecls = sourceFile.getDescendantsOfKind(SyntaxKind.VariableDeclaration) as VariableDeclaration[];
    for (const decl of varDecls) {
      const name = decl.getName();
      if (nameRegex.test(name)) {
        const initializer = decl.getInitializer();
        if (initializer && initializer.getKind() === SyntaxKind.StringLiteral) {
          const value = initializer.getText();
          if (isSecretString(value)) {
            findings.push({
              ruleId: this.id,
              ruleName: this.name,
              severity: this.severity,
              message: `Potential hardcoded secret found in variable '${name}'. Secrets should be loaded from environment variables.`,
              file: filePath,
              line: decl.getStartLineNumber(),
              snippet: `${name} = "[REDACTED_SECRET]"`,
                recommendation: "Remove the hardcoded secret and load it from environment variables (e.g., process.env.API_KEY) or a secure secret manager."
            });
          }
        }
      }
    }

    const propAssignments = sourceFile.getDescendantsOfKind(SyntaxKind.PropertyAssignment) as PropertyAssignment[];
    for (const prop of propAssignments) {
      const name = prop.getName();
      if (nameRegex.test(name)) {
        const initializer = prop.getInitializer();
        if (initializer && initializer.getKind() === SyntaxKind.StringLiteral) {
          const value = initializer.getText();
          if (isSecretString(value)) {
            findings.push({
              ruleId: this.id,
              ruleName: this.name,
              severity: this.severity,
              message: `Potential hardcoded secret found in property '${name}'. Secrets should be loaded from environment variables.`,
              file: filePath,
              line: prop.getStartLineNumber(),
              snippet: `${name}: "[REDACTED_SECRET]"`,
                recommendation: "Remove the hardcoded secret and load it from environment variables (e.g., process.env.API_KEY) or a secure secret manager."
            });
          }
        }
      }
    }

    const stringLiterals = sourceFile.getDescendantsOfKind(SyntaxKind.StringLiteral) as StringLiteral[];
    for (const lit of stringLiterals) {
      const parent = lit.getParent();
      if (parent && (parent.getKind() === SyntaxKind.VariableDeclaration || parent.getKind() === SyntaxKind.PropertyAssignment)) {
        continue;
      }
      
      const text = lit.getText().replace(/['"`]/g, "").trim();
      if (/^(sk_test_|sk_live_|prv_key_|private_key_|gsk_)[0-9a-zA-Z]{12,}/.test(text)) {
        findings.push({
          ruleId: this.id,
          ruleName: this.name,
          severity: this.severity,
          message: `Hardcoded API key detected. Secrets must be loaded from environment variables.`,
          file: filePath,
          line: lit.getStartLineNumber(),
          snippet: `"[REDACTED_SECRET]"`,
            recommendation: "Remove the hardcoded secret and load it from environment variables (e.g., process.env.API_KEY) or a secure secret manager."
        });
      }
    }

    return findings;
  }
}
