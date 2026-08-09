import { Finding } from "../rules/Finding.js";

export type Severity = Finding["severity"];

const SEVERITY_ORDER: Record<Severity, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1
};

export class CommentFormatter {
  static format(findings: Finding[], prUrl: string = ""): string {
    if (findings.length === 0) {
      return this.buildCleanComment(prUrl);
    }

    const sorted = [...findings].sort(
      (a, b) => SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity]
    );

    const critical = sorted.filter(f => f.severity === "CRITICAL");
    const high = sorted.filter(f => f.severity === "HIGH");
    const medium = sorted.filter(f => f.severity === "MEDIUM");
    const low = sorted.filter(f => f.severity === "LOW");

    const lines: string[] = [];

    lines.push("## PRSentry — Payment Code Security Review");
    lines.push("");
    lines.push(`Found **${findings.length}** issue(s) in payment-related code changes. Findings are ordered by severity.`);
    lines.push("");
    lines.push("---");
    lines.push("");

    if (critical.length > 0) {
      lines.push("### Critical Severity");
      lines.push("");
      for (const f of critical) {
        lines.push(this.formatFinding(f));
      }
    }

    if (high.length > 0) {
      lines.push("### High Severity");
      lines.push("");
      for (const f of high) {
        lines.push(this.formatFinding(f));
      }
    }

    if (medium.length > 0) {
      lines.push("### Medium Severity");
      lines.push("");
      for (const f of medium) {
        lines.push(this.formatFinding(f));
      }
    }

    if (low.length > 0) {
      lines.push("### Low Severity");
      lines.push("");
      for (const f of low) {
        lines.push(this.formatFinding(f));
      }
    }

    lines.push("---");
    lines.push("");
    lines.push("> PRSentry is a deterministic static analysis tool for payment integrations. Its findings are a supplement to human code review and do not replace a full security assessment.");
    lines.push("");
    lines.push("<!-- prsentry-report -->");
    lines.push("");

    return lines.join("\n");
  }

  private static escapeMarkdown(text: string): string {
    return text.replace(/([\\`*_{}[\]()#+\-.!])/g, '\\$1');
  }

  private static formatFinding(f: Finding): string {
    const lines: string[] = [];
    const shortPath = f.file.includes("/") ? f.file.split("/").slice(-2).join("/") : f.file;
    lines.push(`**[${f.ruleId}] ${f.ruleName}** — \`${shortPath}:${f.line}\``);
    lines.push("");
    lines.push(this.escapeMarkdown(f.message));
    
    if (f.recommendation) {
      lines.push("");
      lines.push(`**Recommendation:** ${this.escapeMarkdown(f.recommendation)}`);
    }

    if (f.snippet) {
      // For snippets we don't fully escape MD because it's inside a code block,
      // but we need to ensure it doesn't break the block itself.
      const safeSnippet = f.snippet.replace(/```/g, "\\`\\`\\`").trim();
      lines.push("");
      lines.push("```typescript");
      lines.push(safeSnippet);
      lines.push("```");
    }
    lines.push("");
    return lines.join("\n");
  }

  private static buildCleanComment(_prUrl: string): string {
    return [
      "## PRSentry — Payment Code Security Review",
      "",
      "No payment-specific security issues were detected in this pull request.",
      "",
      "> PRSentry analyzed the diff for common payment integration vulnerabilities: missing HMAC verification, timing-unsafe comparisons, replay attack exposure, float monetary handling, hardcoded secrets, missing idempotency keys, insufficient error handling, and PII logging.",
      "",
      "<!-- prsentry-report -->",
      ""
    ].join("\n");
  }
}
