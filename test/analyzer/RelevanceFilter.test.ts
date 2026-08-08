import { describe, it, expect } from "vitest";
import { RelevanceFilter } from "../../src/analyzer/RelevanceFilter.js";

describe("RelevanceFilter", () => {
  it("should match relevant files by path name", () => {
    expect(RelevanceFilter.isRelevant("src/webhooks/stripe.ts", "")).toBe(true);
    expect(RelevanceFilter.isRelevant("src/services/wompi-integration.ts", "")).toBe(true);
  });

  it("should match relevant files by content keywords", () => {
    expect(RelevanceFilter.isRelevant("src/handler.ts", "const client = new Stripe('key');")).toBe(true);
    expect(RelevanceFilter.isRelevant("src/api.ts", "import { timingSafeEqual } from 'crypto';")).toBe(true);
  });

  it("should ignore non-relevant files and content", () => {
    expect(RelevanceFilter.isRelevant("src/utils/math.ts", "export const add = (a, b) => a + b;")).toBe(false);
  });

  it("should ignore config and test files regardless of path name matches", () => {
    expect(RelevanceFilter.isRelevant("package.json", `"stripe": "^10.0.0"`)).toBe(false);
    expect(RelevanceFilter.isRelevant("tsconfig.json", "")).toBe(false);
    expect(RelevanceFilter.isRelevant("src/stripe.test.ts", "")).toBe(false);
  });
});
