import { Finding } from "../rules/Finding.js";

export class LLMAnalyzer {
  private apiKey: string | undefined;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.GROQ_API_KEY;
  }

  async analyzeDiff(
    filePath: string,
    fileDiff: string,
    staticFindings: Finding[]
  ): Promise<Finding[]> {
    return [];
  }
}
