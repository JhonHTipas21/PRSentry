import { Finding } from "../rules/Finding.js";

export class LLMAnalyzer {
  private apiKey: string | undefined;
  private model: string;

  constructor(apiKey?: string, model: string = "llama3-70b-8192") {
    this.apiKey = apiKey || process.env.GROQ_API_KEY;
    this.model = model;
  }

  async analyzeDiff(
    filePath: string,
    fileDiff: string,
    staticFindings: Finding[]
  ): Promise<Finding[]> {
    if (!this.apiKey) {
      console.warn("GROQ_API_KEY is not configured. Skipping LLM semantic review.");
      return [];
    }

    const systemPrompt = `You are an expert Application Security engineer specializing in payment gateway integrations (Stripe, Wompi, etc.).
Review the following Git diff of a payment file and identify complex payment vulnerabilities such as:
1. Incorrect partial refund / chargeback status handling.
2. Race conditions / re-entrancy in order creation or checkout flows.
3. Updating database records before confirming gateway transaction status (optimistic lock or bypass).
4. Business logic bypasses in payment callbacks.

The static analysis engine has already flagged these findings:
${JSON.stringify(staticFindings, null, 2)}
Do not duplicate these static findings. Focus strictly on complex semantic business logic flaws.

You MUST reply with ONLY a valid JSON array of findings. If no issues are found, return [].
Each finding must have the following structure:
{
  "ruleId": "PAY-LLM",
  "ruleName": "LLM Semantic Review",
  "severity": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",
  "message": "<description of the issue and how to fix it>",
  "file": "${filePath}",
  "line": <approximate line number of the issue>,
  "snippet": "<short code snippet>"
}`;

    const userPrompt = `File: ${filePath}\nDiff:\n${fileDiff}`;

    try {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          temperature: 0.1,
          response_format: { type: "json_object" }
        })
      });

      if (!response.ok) {
        console.error(`Groq API returned status ${response.status}: ${await response.text()}`);
        return [];
      }

      const data = await response.json() as any;
      const content = data?.choices?.[0]?.message?.content;
      if (!content) {
        return [];
      }

      const parsed = JSON.parse(content);
      // Groq response format was forced to json_object. It might return { "findings": [...] } or direct array.
      if (Array.isArray(parsed)) {
        return parsed as Finding[];
      } else if (parsed && Array.isArray(parsed.findings)) {
        return parsed.findings as Finding[];
      }

      return [];
    } catch (err) {
      console.error("Error invoking Groq LLM API:", err);
      return [];
    }
  }
}
