import { Octokit } from "@octokit/rest";
import { RuleEngine } from "../engine/RuleEngine.js";
import { RelevanceFilter } from "../analyzer/RelevanceFilter.js";
import { LLMAnalyzer } from "../analyzer/LLMAnalyzer.js";
import { CommentFormatter } from "./CommentFormatter.js";
import { Finding } from "../rules/Finding.js";
import {
  MissingHmacVerificationRule,
  TimingSafeComparisonRule,
  TimestampValidationRule,
  FloatMonetaryValueRule,
  HardcodedSecretsRule,
  MissingIdempotencyKeyRule,
  InsufficientErrorHandlingRule,
  SensitiveDataLoggingRule
} from "../rules/index.js";

export interface PRCommenterConfig {
  githubToken: string;
  owner: string;
  repo: string;
  pullNumber: number;
  groqApiKey?: string;
  enableLLM?: boolean;
  severityThreshold?: string;
}

export class PRCommenter {
  private octokit: Octokit;
  private config: PRCommenterConfig;
  private engine: RuleEngine;
  private llmAnalyzer: LLMAnalyzer;

  constructor(config: PRCommenterConfig) {
    this.config = config;
    this.octokit = new Octokit({ auth: config.githubToken });
    this.engine = this.buildDefaultEngine();
    this.llmAnalyzer = new LLMAnalyzer(config.groqApiKey);
  }

  private buildDefaultEngine(): RuleEngine {
    const engine = new RuleEngine();
    engine.registerRule(new MissingHmacVerificationRule());
    engine.registerRule(new TimingSafeComparisonRule());
    engine.registerRule(new TimestampValidationRule());
    engine.registerRule(new FloatMonetaryValueRule());
    engine.registerRule(new HardcodedSecretsRule());
    engine.registerRule(new MissingIdempotencyKeyRule());
    engine.registerRule(new InsufficientErrorHandlingRule());
    engine.registerRule(new SensitiveDataLoggingRule());
    return engine;
  }

  async run(): Promise<Finding[]> {
    const { owner, repo, pullNumber, severityThreshold = "LOW" } = this.config;

    const { data: files } = await this.octokit.pulls.listFiles({
      owner,
      repo,
      pull_number: pullNumber,
      per_page: 100
    });

    const allFindings: Finding[] = [];

    for (const file of files) {
      if (file.status === "removed") continue;

      const filePath = file.filename;
      const patch = file.patch ?? "";

      // Strip diff markers (+/-) to get the actual file content
      const fileContent = patch
        .split("\n")
        .filter(line => !line.startsWith("@@") && !line.startsWith("-"))
        .map(line => (line.startsWith("+") ? line.slice(1) : line))
        .join("\n");

      if (!RelevanceFilter.isRelevant(filePath, fileContent)) {
        continue;
      }

      const staticFindings = this.engine.analyzeCode(filePath, fileContent);
      allFindings.push(...staticFindings);

      if (this.config.enableLLM && patch) {
        const llmFindings = await this.llmAnalyzer.analyzeDiff(
          filePath,
          patch,
          staticFindings
        );
        allFindings.push(...llmFindings);
      }
    }

    const severityOrder: Record<string, number> = {
      CRITICAL: 4,
      HIGH: 3,
      MEDIUM: 2,
      LOW: 1
    };

    const thresholdValue = severityOrder[severityThreshold.toUpperCase()] ?? 1;

    const filteredFindings = allFindings.filter(
      f => (severityOrder[f.severity] ?? 1) >= thresholdValue
    );

    const comment = CommentFormatter.format(filteredFindings);

    const { data: existingComments } = await this.octokit.issues.listComments({
      owner,
      repo,
      issue_number: pullNumber
    });

    const prsentryComment = existingComments.find(c => c.body?.includes("<!-- prsentry-report -->"));

    if (prsentryComment) {
      await this.octokit.issues.updateComment({
        owner,
        repo,
        comment_id: prsentryComment.id,
        body: comment
      });
      console.log(`PRSentry: Updated review comment on PR #${pullNumber}`);
    } else {
      await this.octokit.issues.createComment({
        owner,
        repo,
        issue_number: pullNumber,
        body: comment
      });
      console.log(`PRSentry: Created review comment on PR #${pullNumber}`);
    }

    return filteredFindings;
  }
}
