import { describe, it, expect, vi, beforeEach } from "vitest";
import { LLMAnalyzer } from "../../src/analyzer/LLMAnalyzer.js";
import * as core from "@actions/core";

vi.mock("@actions/core", () => ({
  error: vi.fn(),
  warning: vi.fn(),
  setSecret: vi.fn()
}));

describe("LogSanitization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should not print API key in error messages", async () => {
    // Create an analyzer with a dummy key that causes 401
    const analyzer = new LLMAnalyzer("dummy-key");
    await analyzer.analyzeDiff("test.ts", "diff", []);
    
    expect(core.error).toHaveBeenCalled();
    const calls = (core.error as any).mock.calls;
    for (const call of calls) {
      expect(call[0]).not.toContain("dummy-key");
    }
  });
});
