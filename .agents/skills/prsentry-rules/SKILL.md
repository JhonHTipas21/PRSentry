---
name: prsentry-rules
description: Guidelines and definitions for payment integration vulnerability rules in PRSentry (PAY-001 to PAY-008)
---

# PRSentry Rule Definitions and Guidelines

Use this skill when maintaining, debugging, or writing new AST security rules for PRSentry. It lists the specifications, trigger patterns, and resolution recommendations for each active rule.

## Rule Inventory

### PAY-001: Missing Webhook HMAC Verification
- **Objective**: Ensure signature validation is run on webhook endpoints before payload execution.
- **AST Trigger Pattern**: The rule triggers if a file path or file content mentions "webhook" but lacks cryptographic helper calls (`createHmac`, `constructEvent`, `timingSafeEqual`, `verifySignature`, `verifyHeader`, `stripe-signature`, etc.).
- **Recommendation**:
  `Use the SDK's built-in signature verification method (e.g., stripe.webhooks.constructEvent) or verify the HMAC using crypto.createHmac before processing the payload.`

### PAY-002: Timing-Safe Signature Comparison
- **Objective**: Prevent string comparisons using standard equality (`===`, `==`) on security tokens or signatures.
- **AST Trigger Pattern**: Search for binary expressions using `===` or `==` where one side matches signature variables (e.g. `signature`, `sig`, `token`, `hash`) and verify that a constant-time comparison is used instead.
- **Recommendation**:
  `Use crypto.timingSafeEqual or a similar constant-time comparison function instead of standard equality operators.`

### PAY-003: Webhook Timestamp Replay Validation
- **Objective**: Protect webhook endpoints against replay attacks by ensuring timestamp validation.
- **AST Trigger Pattern**: Verify that headers extracted for signature verification also perform elapsed time calculations (e.g. validating signature timestamp against current epoch time).
- **Recommendation**:
  `Extract the timestamp from the webhook header and reject the request if the difference between the current time and the timestamp exceeds your tolerance (e.g., 5 minutes) to prevent replay attacks.`

### PAY-004: Floating-Point Monetary Arithmetic
- **Objective**: Ensure precision in financial calculations by using integer representations (e.g. cents).
- **AST Trigger Pattern**: Trigger on division, float parsers (`parseFloat`), or math operations on variables matching names like `price`, `amount`, `total`, `cost`.
- **Recommendation**:
  `Perform monetary calculations using integers (cents) or a specialized decimal arithmetic library to avoid floating-point precision errors.`

### PAY-005: Hardcoded Gateway Secrets
- **Objective**: Prevent secrets leakage.
- **AST Trigger Pattern**: Checks variable declarations, object properties, and string literals for private token prefixes like `sk_test_`, `sk_live_`, `prv_key_`, `private_key_`, or `gsk_`.
- **Recommendation**:
  `Remove the hardcoded secret and load it from environment variables (e.g., process.env.API_KEY) or a secure secret manager.`

### PAY-006: Idempotency Keys on Payments
- **Objective**: Prevent double-charging transactions on network retries.
- **AST Trigger Pattern**: Scans options/headers passed to payment creation functions (like `stripe.charges.create`, `stripe.paymentIntents.create`) to ensure `idempotencyKey` or `Idempotency-Key` is declared.
- **Recommendation**:
  `Include an 'idempotencyKey' or 'Idempotency-Key' header in your payment creation request to ensure that retries do not result in duplicate charges.`

### PAY-007: Insufficient Exception Management
- **Objective**: Avoid swallowing failures which leave payment workflows in inconsistent states.
- **AST Trigger Pattern**: Detect catch blocks inside payment functions that are completely empty or only invoke logger statement (like `console.error`) without re-throwing the error or executing fallback state updates.
- **Recommendation**:
  `Ensure that catch blocks in payment flows actively handle the failure by updating the transaction state, retrying securely, or explicitly throwing an error to prevent silent failures.`

### PAY-008: Sensitive PII Logging
- **Objective**: Maintain compliance (PCI-DSS) by avoiding logging PII/PCI data.
- **AST Trigger Pattern**: Scans logger calls (`console.log`, `logger.info`, `logger.error`) for variables or properties containing `card`, `cvv`, `pan`, `cardholder`, or `password`.
- **Recommendation**:
  `Mask or remove sensitive PII (like credit card numbers, CVV, or passwords) before logging. Consider using a dedicated redaction logger.`
