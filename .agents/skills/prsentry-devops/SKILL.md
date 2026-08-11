---
name: prsentry-devops
description: DevOps guidelines for securing reusable GitHub Actions, avoiding template injection, and maintaining compliance
---

# GitHub Actions DevOps Guidelines

Use this skill when modifying, checking, or writing GitHub Action workflows and configurations for PRSentry or related actions.

## Best Practices

### 1. Hash-Pinning of External Actions
- Avoid referencing actions using tags (e.g., `@v4`, `@v2`) in production workflows.
- Pin actions to an exact 40-character commit SHA to mitigate supply chain compromises. Add version annotations as trailing comments for readability:
  ```yaml
  uses: actions/checkout@692973e3d937129bcbf40652eb9f2f61becf3332 # v4.1.7
  ```

### 2. Privilege Minimization
- Set top-level `permissions` to read-only `contents: read` on all workflow definitions.
- Grant elevated write permissions (e.g., `pull-requests: write`, `contents: write`) at the individual job level only when explicitly required.

### 3. Disabling Credential Persistence
- Set `persist-credentials: false` in `actions/checkout` steps to prevent credentials from being persisted in the local `.git` directory, which could be read by untrusted build scripts or leaked.

### 4. Preventing Template Injection
- Never expand template tokens (e.g., `${{ github.event.issue.title }}` or `${{ github.ref_name }}`) directly within shell commands (`run:` blocks). Attackers can inject shell commands through these values.
- Declare the token as an environment variable and reference the environment variable inside the script instead:
  ```yaml
  env:
    REF_NAME: ${{ github.ref_name }}
  run: |
    MAJOR_VERSION=$(echo "$REF_NAME" | cut -d. -f1)
  ```

### 5. Sandboxing Fork Pull Requests
- Reusable actions or workflows running on `pull_request` triggers that require write tokens or API keys must be protected against malicious forks.
- Always include conditions to block execution or restrict secret injection on PRs coming from external repositories:
  ```yaml
  if: github.event.pull_request.head.repo.full_name == github.repository
  ```

### 6. Ignoring False Positives in Linters
- If a security warning is a false positive (e.g., cache-poisoning warning in setup-node under tag push events where caching is not configured), add an inline linter directive to suppress the warning for code audit runs:
  ```yaml
  - uses: actions/setup-node@601291d0383d47040e99437ff29b20757278d651 # v4.0.3 # zizmor: ignore[cache-poisoning]
  ```
