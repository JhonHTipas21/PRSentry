---
name: prsentry-testing
description: Guidelines for testing GitHub Actions, mocking Octokit APIs, and verifying log masking and output sanitization
---

# Testing Guidelines for GitHub Actions and AST Parsers

Use this skill when maintaining or authoring test cases under `test/` for payment analysis or GitHub integration logic.

## Key Testing Areas

### 1. Mocking External Integrations (Octokit / GitHub APIs)
- Mock `@actions/core` and `@octokit/rest` calls using Vitest mocks to run tests in complete isolation.
- Cast components to `any` to override private members or stub complex API outputs (such as `listFiles` or `listComments`):
  ```typescript
  (commenter as any).octokit = {
    pulls: {
      listFiles: vi.fn().mockResolvedValue({ data: [] })
    },
    issues: {
      listComments: vi.fn().mockResolvedValue({ data: [] }),
      updateComment: vi.fn(),
      createComment: vi.fn()
    }
  } as any;
  ```

### 2. Output Sanitization Tests (Markdown / Script Injection)
- Ensure all comments containing user input or code snippets are escaped before publication.
- Write tests validating that characters like brackets, parenthese, and backticks (`](javascript:...)` or `` `code` ``) are correctly neutralized.
  ```typescript
  const output = CommentFormatter.format([finding]);
  expect(output).toContain("\\]\\(javascript:...");
  ```

### 3. Log Sanitization and Secret Masking
- Verify that security integrations never leak tokens or keys (such as `GROQ_API_KEY`) to stdout or stderr.
- Stub logging libraries (like `@actions/core.error` or `console.error`) and assert that the key values are completely absent from any produced output.
  ```typescript
  expect(core.error).toHaveBeenCalled();
  const calls = (core.error as any).mock.calls;
  for (const call of calls) {
    expect(call[0]).not.toContain("secret-key-value");
  }
  ```

### 4. Rule Positive and Negative Cases
- Every AST/security rule must have companion tests verifying:
  - **Positive Case**: Triggers successfully on code containing the vulnerability.
  - **Negative Case**: Passes cleanly on code that is either safe, uses standard env loaders, or is completely unrelated to the payments domain.
