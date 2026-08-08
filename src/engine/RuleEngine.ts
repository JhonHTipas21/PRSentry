import { Project } from "ts-morph";
import { SecurityRule } from "../rules/SecurityRule.js";
import { Finding } from "../rules/Finding.js";

export class RuleEngine {
  private rules: SecurityRule[] = [];
  private project: Project;

  constructor() {
    this.project = new Project({
      compilerOptions: { allowJs: true, checkJs: false }
    });
  }

  registerRule(rule: SecurityRule): void {
    this.rules.push(rule);
  }

  getRules(): SecurityRule[] {
    return this.rules;
  }

  analyzeCode(filePath: string, sourceCode: string): Finding[] {
    const sourceFile = this.project.createSourceFile(filePath, sourceCode, { overwrite: true });
    const allFindings: Finding[] = [];
    for (const rule of this.rules) {
      const findings = rule.check(sourceFile);
      allFindings.push(...findings);
    }
    return allFindings;
  }
}
