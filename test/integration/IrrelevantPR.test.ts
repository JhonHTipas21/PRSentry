import { describe, it, expect } from "vitest";
import { RelevanceFilter } from "../../src/analyzer/RelevanceFilter.js";

describe("IrrelevantPR", () => {
  it("should ignore non-payment related files", () => {
    expect(RelevanceFilter.isRelevant("README.md", "Update docs")).toBe(false);
    expect(RelevanceFilter.isRelevant("src/ui/styles.css", ".button { color: red; }")).toBe(false);
  });

  it("should ignore test files and configs even if they contain keywords", () => {
    expect(RelevanceFilter.isRelevant("package.json", `"stripe": "1.0.0"`)).toBe(false);
    expect(RelevanceFilter.isRelevant("test/stripe.test.ts", "test payment")).toBe(false);
    expect(RelevanceFilter.isRelevant("node_modules/stripe/index.js", "payment")).toBe(false);
  });

  it("should detect payment related files by name", () => {
    expect(RelevanceFilter.isRelevant("src/stripeWebhook.ts", "function handle() {}")).toBe(true);
  });

  it("should detect payment related files by content", () => {
    expect(RelevanceFilter.isRelevant("src/service.ts", "const payment = await stripe.charge();")).toBe(true);
  });
});
