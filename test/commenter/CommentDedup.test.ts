import { describe, it, expect, vi } from "vitest";
import { PRCommenter } from "../../src/commenter/PRCommenter.js";

describe("CommentDedup", () => {
  it("should update existing comment if marker is found", async () => {
    // Mock Octokit behavior
    const commenter = new PRCommenter({
      githubToken: "dummy",
      owner: "test",
      repo: "test",
      pullNumber: 1
    });

    const updateCommentSpy = vi.fn();
    const createCommentSpy = vi.fn();

    (commenter as any).octokit = {
      pulls: {
        listFiles: vi.fn().mockResolvedValue({ data: [] })
      },
      issues: {
        listComments: vi.fn().mockResolvedValue({
          data: [
            { id: 123, body: "Old comment\n<!-- prsentry-report -->\n" }
          ]
        }),
        updateComment: updateCommentSpy,
        createComment: createCommentSpy
      }
    } as any;

    await commenter.run();

    expect(updateCommentSpy).toHaveBeenCalled();
    expect(createCommentSpy).not.toHaveBeenCalled();
    expect(updateCommentSpy.mock.calls[0][0].comment_id).toBe(123);
  });
});
