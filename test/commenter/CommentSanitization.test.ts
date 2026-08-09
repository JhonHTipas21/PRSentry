import { describe, it, expect } from "vitest";
import { CommentFormatter } from "../../src/commenter/CommentFormatter.js";

describe("CommentSanitization", () => {
  it("should escape markdown characters in message to prevent injection", () => {
    const finding = {
      ruleId: "PAY-TEST",
      ruleName: "Test",
      severity: "LOW" as const,
      message: "Message with ](javascript:alert(1)) and `code`",
      file: "test.ts",
      line: 1
    };
    
    const output = CommentFormatter.format([finding]);
    expect(output).toContain("\\]\\(javascript:alert\\(1\\)\\)");
    expect(output).toContain("\\`code\\`");
  });

  it("should escape snippets but maintain code block structure", () => {
    const finding = {
      ruleId: "PAY-TEST",
      ruleName: "Test",
      severity: "LOW" as const,
      message: "Test",
      file: "test.ts",
      line: 1,
      snippet: "const x = `\\`\\``; ``` console.log(); ```"
    };

    const output = CommentFormatter.format([finding]);
    expect(output).toContain("\\`\\`\\` console.log(); \\`\\`\\`");
    // Ensure the outer code block is intact
    expect(output).toContain("```typescript\nconst x");
  });
});
