export class RelevanceFilter {
  private static paymentKeywords = [
    "stripe",
    "wompi",
    "mercadopago",
    "paypal",
    "gateway",
    "webhook",
    "transaction",
    "charge",
    "refund",
    "payout",
    "invoice",
    "checkout",
    "payment",
    "cardholder",
    "cvv",
    "pan",
    "signature",
    "timingSafeEqual"
  ];

  static isRelevant(filePath: string, fileContent: string): boolean {
    const cleanPath = filePath.toLowerCase();
    
    // Ignore configurations, node_modules, tests, lockfiles, dist
    if (
      cleanPath.includes("node_modules") ||
      cleanPath.includes("tsconfig") ||
      cleanPath.includes("package.json") ||
      cleanPath.includes("vitest") ||
      cleanPath.includes(".test.") ||
      cleanPath.includes(".spec.") ||
      cleanPath.includes("dist/")
    ) {
      return false;
    }

    // 1. Check path matches
    const pathMatches = this.paymentKeywords.some(keyword => cleanPath.includes(keyword));
    if (pathMatches) {
      return true;
    }

    // 2. Check content matches (use word boundary regex to avoid false positives on words like "payer" for "pay")
    const lowerContent = fileContent.toLowerCase();
    const contentMatches = this.paymentKeywords.some(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, "i");
      return regex.test(lowerContent);
    });

    return contentMatches;
  }
}
