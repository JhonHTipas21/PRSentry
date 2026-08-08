import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { LLMAnalyzer } from "../../src/analyzer/LLMAnalyzer.js";

describe("LLMAnalyzer", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should return empty findings immediately if GROQ_API_KEY is missing", async () => {
    const analyzer = new LLMAnalyzer(undefined);
    const findings = await analyzer.analyzeDiff("payment.ts", "diff", []);
    expect(findings).toEqual([]);
  });

  it("should parse valid JSON array responses from Groq API", async () => {
    const mockFindings = [
      {
        ruleId: "PAY-LLM",
        ruleName: "LLM Semantic Review",
        severity: "HIGH",
        message: "Race condition found",
        file: "payment.ts",
        line: 12,
        snippet: "await db.save()"
      }
    ];

    const mockResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify(mockFindings)
          }
        }
      ]
    };

    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
      status: 200
    } as Response);

    const analyzer = new LLMAnalyzer("dummy-key");
    const findings = await analyzer.analyzeDiff("payment.ts", "diff", []);
    expect(findings.length).toBe(1);
    expect(findings[0].message).toBe("Race condition found");
  });

  it("should parse response object with findings array key", async () => {
    const mockFindings = {
      findings: [
        {
          ruleId: "PAY-LLM",
          ruleName: "LLM Semantic Review",
          severity: "MEDIUM",
          message: "optimistic lock missing",
          file: "payment.ts",
          line: 25,
          snippet: "db.update()"
        }
      ]
    };

    const mockResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify(mockFindings)
          }
        }
      ]
    };

    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
      status: 200
    } as Response);

    const analyzer = new LLMAnalyzer("dummy-key");
    const findings = await analyzer.analyzeDiff("payment.ts", "diff", []);
    expect(findings.length).toBe(1);
    expect(findings[0].message).toBe("optimistic lock missing");
  });

  it("should return empty array if fetch fails", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      status: 500,
      text: async () => "Internal Server Error"
    } as Response);

    const analyzer = new LLMAnalyzer("dummy-key");
    const findings = await analyzer.analyzeDiff("payment.ts", "diff", []);
    expect(findings).toEqual([]);
  });
});
