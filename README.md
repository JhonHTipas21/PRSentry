# PRSentry - Payment PR Code Review Copilot

PRSentry is a specialized GitHub Action that automatically reviews Pull Requests for payment integration security flaws and anti-patterns. Unlike generic static analysis or linting tools, PRSentry has deep domain knowledge of payment systems (such as Stripe, Wompi, and PayPal) and identifies critical issues that can lead to financial loss or compliance breaches.

## Overview

When developers modify files related to payments, PRSentry analyzes the changes and posts a consolidated review comment directly on the Pull Request. It evaluates both the abstract syntax tree (AST) via deterministic rules and, optionally, the semantic intent via a Large Language Model (LLM).

## Features

- **Deterministic Security Rules**: Uses AST analysis (via `ts-morph`) to identify precise vulnerabilities.
- **Payment Domain Knowledge**: Specifically targets webhooks, signatures, floating-point math, and idempotency.
- **LLM Semantic Analysis**: (Optional) Utilizes the Groq API to detect logical flaws such as state machine bypasses or incorrect refund flows.
- **Automated Pull Request Comments**: Posts structured, prioritized feedback directly into the GitHub PR.

## Supported Rules

PRSentry actively evaluates the codebase for the following vulnerabilities:

1. **Missing Webhook HMAC Verification** (`PAY-001`): Ensures that webhook payload signatures are verified before processing.
2. **Timing-Attack Vulnerable Signature Comparison** (`PAY-002`): Prevents the use of standard equality operators (`===`) for signature comparison, requiring timing-safe alternatives (e.g., `crypto.timingSafeEqual`).
3. **Missing Webhook Timestamp Validation** (`PAY-003`): Validates that webhook payloads include a timestamp check to prevent replay attacks.
4. **Floating-Point Monetary Math** (`PAY-004`): Detects calculations using floats (`parseFloat`, standard division) on monetary values, which can lead to rounding errors.
5. **Hardcoded Secrets** (`PAY-005`): Prevents hardcoding of live or test API keys within source code.
6. **Missing Idempotency Key** (`PAY-006`): Ensures payment creation requests include idempotency keys to prevent duplicate charges on retries.
7. **Insufficient Error Handling** (`PAY-007`): Detects empty `catch` blocks or blocks that only log errors without appropriately failing the transaction state.
8. **Sensitive Data Logging** (`PAY-008`): Prevents logging of Personally Identifiable Information (PII) such as credit card numbers or CVVs.

## Usage

Create a workflow file in your repository (e.g., `.github/workflows/prsentry.yml`) with the following configuration:

```yaml
name: "Payment Code Review"

on:
  pull_request:
    types: [opened, synchronize, reopened]

jobs:
  review:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - name: Checkout Code
        uses: actions/checkout@v4

      - name: PRSentry Code Review
        uses: tu-usuario/prsentry@v1
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          enable-llm: 'false'
          # Optional: Uncomment to enable LLM analysis
          # groq-api-key: ${{ secrets.GROQ_API_KEY }}
          # enable-llm: 'true'
```

### Inputs

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `github-token` | string | Yes | `${{ github.token }}` | GitHub token to access PR files and post comments. |
| `enable-llm` | boolean | No | `false` | Enable LLM-based semantic review for complex business logic. |
| `groq-api-key` | string | No | | Groq API Key required if `enable-llm` is set to `true`. |

## Architecture

PRSentry follows a SOLID, modular design:

- **Rule Engine**: Orchestrates the execution of independent rule modules implementing the `SecurityRule` interface.
- **Relevance Filter**: Quickly determines if a file pertains to payments to avoid unnecessary processing on non-payment code.
- **LLM Analyzer**: An optional layer that supplements deterministic findings with semantic reasoning.
- **Comment Formatter**: Aggregates findings and generates clear, prioritized markdown reports.

## Local Development

To run or extend PRSentry locally:

1. Clone the repository.
2. Run `npm install` to install dependencies.
3. Use `npm run build` to compile the TypeScript source.
4. Execute `npm run test` to run the Vitest test suite.

## License

This project is licensed under the MIT License.
