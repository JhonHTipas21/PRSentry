# PRSentry: Payment Integration Code Review Copilot

PRSentry is a specialized GitHub Action designed to automatically review Pull Requests for security vulnerabilities, compliance risks, and logical anti-patterns in payment integration flows. By analyzing code modifications targeting payment gateways (such as Stripe, Wompi, and PayPal), PRSentry provides automated feedback directly within Pull Requests to prevent financial leakage and data compliance breaches.

## Core Capabilities

- **Deterministic AST Analysis**: Utilizes `ts-morph` to parse and analyze the TypeScript Abstract Syntax Tree, ensuring highly accurate detections without executing runtime code.
- **Payment Domain Rules**: Targets common pitfalls such as signature validation bypass, timing attacks, float rounding errors on monetary calculations, and sensitive log leakages.
- **Semantic Logic Review**: Optionally routes code diffs to LLM analyzers to inspect high-level payment state machines, refund logic, and race conditions.
- **Idempotent PR Interaction**: Comments are consolidated under a unique identifier tag (`<!-- prsentry-report -->`). Subsequent commits to the PR update the existing comment rather than spawning duplicate notifications.

## Evaluated Rules

PRSentry scans relevant code changes against the following deterministic checklists:

1. **Missing Webhook HMAC Verification** (`PAY-001`): Webhook endpoints must check signature payloads using SDK validation methods or crypto signatures before processing actions.
2. **Timing-Safe Signature Comparison** (`PAY-002`): Prevents timing attacks on HMAC signatures by rejecting standard string comparison (`===`) in favor of constant-time comparisons like `crypto.timingSafeEqual`.
3. **Webhook Timestamp Replay Validation** (`PAY-003`): Checks that incoming webhook requests evaluate timestamps to prevent replay attacks.
4. **Floating-Point Monetary Arithmetic** (`PAY-004`): Flag calculations that use float representations or division operations on currency units. Financial calculations must use integer representation (e.g., cents) or decimal libraries.
5. **Hardcoded Gateway Secrets** (`PAY-005`): Scans variable declarations and string literals for payment API keys (e.g., `sk_test_`, `sk_live_`, `prv_key_`, `private_key_`).
6. **Idempotency Keys on Payments** (`PAY-006`): Payment creation requests must declare idempotency keys or pass them via headers to avoid double charging during API retries.
7. **Insufficient Exception Management** (`PAY-007`): Detects empty catch blocks or catch blocks that log the error without updating payment transaction states or re-throwing the exception.
8. **Sensitive PII Logging** (`PAY-008`): Prevents credit card numbers, CVVs, or cardholder names from being written to application logs.

## Setup and Integration

Create a GitHub Actions workflow file (e.g., `.github/workflows/prsentry.yml`) to run the review automatically on pull requests:

```yaml
name: "Payment Code Review"

on:
  pull_request:
    types: [opened, synchronize, reopened]

permissions:
  contents: read

jobs:
  review:
    name: PRSentry Security Check
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - name: Checkout Code
        uses: actions/checkout@692973e3d937129bcbf40652eb9f2f61becf3332 # v4.1.7
        with:
          persist-credentials: false

      - name: Analyze Code changes
        uses: JhonHTipas21/PRSentry@v1
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          severity-threshold: 'MEDIUM'
          fail-on-critical: 'true'
          groq-api-key: ${{ secrets.GROQ_API_KEY }}
```

### Action Configuration Parameters

The following input arguments are defined in `action.yml`:

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `github-token` | string | Yes | | GitHub token used to query file changes and update review comments. |
| `severity-threshold` | string | No | `'LOW'` | Minimum severity level to report in review findings (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`). |
| `fail-on-critical` | boolean | No | `'true'` | If set to `true`, the workflow execution will fail if any `CRITICAL` vulnerability is detected. |
| `groq-api-key` | string | No | | Optional API key for LLM-assisted semantic analysis. If provided, semantic logic analysis is enabled. |
| `rules-config` | string | No | | Optional filepath pointing to custom rule parameters. |

## Security Architecture

PRSentry is designed with security principles to defend against workflow hijacking and token exposure:

- **Fork Isolation**: Dogfooding workflows block execution on pull requests submitted from external forks to prevent untrusted code execution from extracting workspace secrets or abusing token privileges.
- **Log Masking**: Sensitive keys and inputs, including `groq-api-key`, are masked using GitHub Actions `core.setSecret` APIs. Error payloads do not expose raw diffs or authorization credentials to runner logs.
- **Strict Permissions**: The Action operates with minimal necessary permissions (`contents: read`, `pull-requests: write`), ensuring read-only workspace access.

## Local Workflow Verification

To run verification tools locally:

- **Build Output**: `npm run build`
- **Lint Code**: `npm run lint`
- **Check TypeScript Types**: `npm run typecheck`
- **Run Vitest Tests**: `npm run test`
- **Generate Test Coverage**: `npm run coverage`
