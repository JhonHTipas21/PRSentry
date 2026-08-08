import * as core from '@actions/core';
import * as github from '@actions/github';
import { PRCommenter } from './commenter/PRCommenter.js';

async function run(): Promise<void> {
  try {
    const githubToken = core.getInput('github-token', { required: true });
    const groqApiKey = core.getInput('groq-api-key', { required: false });
    const enableLLM = core.getBooleanInput('enable-llm', { required: false });

    const context = github.context;
    
    if (context.eventName !== 'pull_request' && context.eventName !== 'pull_request_target') {
      core.warning('PRSentry: This action is designed to run on pull_request events only.');
      return;
    }

    const payload = context.payload;
    if (!payload.pull_request) {
      core.setFailed('PRSentry: Could not find pull_request information in the event payload.');
      return;
    }

    const pullNumber = payload.pull_request.number;
    const owner = context.repo.owner;
    const repo = context.repo.repo;

    core.info(`PRSentry: Starting code review for PR #${pullNumber} in ${owner}/${repo}`);

    const commenter = new PRCommenter({
      githubToken,
      owner,
      repo,
      pullNumber,
      groqApiKey,
      enableLLM
    });

    await commenter.run();

    core.info('PRSentry: Code review completed successfully.');
  } catch (error) {
    if (error instanceof Error) {
      core.setFailed(`PRSentry Error: ${error.message}`);
    } else {
      core.setFailed('PRSentry Error: An unexpected error occurred.');
    }
  }
}

run();
