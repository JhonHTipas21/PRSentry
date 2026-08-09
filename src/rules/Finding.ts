export interface Finding {
  ruleId: string;
  ruleName: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  message: string;
  file: string;
  line: number;
  snippet?: string;
  recommendation?: string;
}
