import { Project, SyntaxKind } from "ts-morph";
const project = new Project({
    tsConfigFilePath: "tsconfig.json",
});
const rules = [
    { file: "src/rules/TimingSafeComparisonRule.ts", rec: "Use crypto.timingSafeEqual or a similar constant-time comparison function instead of standard equality operators." },
    { file: "src/rules/TimestampValidationRule.ts", rec: "Extract the timestamp from the webhook header and reject the request if the difference between the current time and the timestamp exceeds your tolerance (e.g., 5 minutes) to prevent replay attacks." },
    { file: "src/rules/FloatMonetaryValueRule.ts", rec: "Perform monetary calculations using integers (cents) or a specialized decimal arithmetic library to avoid floating-point precision errors." },
    { file: "src/rules/HardcodedSecretsRule.ts", rec: "Remove the hardcoded secret and load it from environment variables (e.g., process.env.API_KEY) or a secure secret manager." },
    { file: "src/rules/MissingIdempotencyKeyRule.ts", rec: "Include an 'idempotencyKey' or 'Idempotency-Key' header in your payment creation request to ensure that retries do not result in duplicate charges." },
    { file: "src/rules/InsufficientErrorHandlingRule.ts", rec: "Ensure that catch blocks in payment flows actively handle the failure by updating the transaction state, retrying securely, or explicitly throwing an error to prevent silent failures." },
    { file: "src/rules/SensitiveDataLoggingRule.ts", rec: "Mask or remove sensitive PII (like credit card numbers, CVV, or passwords) before logging. Consider using a dedicated redaction logger." }
];
for (const rule of rules) {
    const sourceFile = project.getSourceFile(rule.file);
    if (!sourceFile)
        continue;
    const pushCalls = sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression)
        .filter(call => call.getExpression().getText() === "findings.push");
    for (const call of pushCalls) {
        const args = call.getArguments();
        if (args.length > 0 && args[0].getKind() === SyntaxKind.ObjectLiteralExpression) {
            const obj = args[0];
            if (!obj.getProperty("recommendation")) {
                obj.addPropertyAssignment({
                    name: "recommendation",
                    initializer: `"${rule.rec}"`
                });
            }
        }
    }
    sourceFile.saveSync();
    console.log(`Updated ${rule.file}`);
}
