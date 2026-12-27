import { Command, Option } from 'commander';
import inquirer from 'inquirer';
import { execFileSync } from 'node:child_process';
import { fetchGitDiff, git } from '../../src/services/gitService.js';
import { generateCommitMessage } from '../../src/services/abstractionService.js';
import { showSpinner } from '../../src/utils/spinner.js';
import { formatCommitMessage } from '../../src/utils/format.js';
import { ensureApiKey, readConfig } from '../../src/utils/config.js';
import { resolveProvider, validateProviderSettings } from '../../src/utils/provider.js';

function copyToClipboard(message) {
  const targets = process.platform === 'win32'
    ? [['clip']]
    : process.platform === 'darwin'
      ? [['pbcopy']]
      : [['wl-copy'], ['xclip', '-selection', 'clipboard'], ['xsel', '--clipboard', '--input']];
  for (const [program, ...args] of targets) {
    try {
      execFileSync(program, args, { input: message, stdio: ['pipe', 'ignore', 'ignore'] });
      return;
    } catch {
      // Try the next clipboard utility available on this system.
    }
  }
  throw new Error('Could not find a clipboard utility. Install wl-clipboard, xclip, or xsel and try again.');
}

const command = new Command('generate')
  .alias('g')
  .description('Generate a commit message from staged Git changes')
  .option('-y, --yes', 'commit immediately without an interactive confirmation')
  .option('-c, --copy', 'copy the generated message to the clipboard instead of committing')
  .option('-n, --count <number>', 'generate multiple message options', Number, 1)
  .option('-m, --model <name>', 'override the configured OpenAI model')
  .addOption(new Option('--provider <name>', 'provider: openai or openai-compatible').choices(['openai', 'openai-compatible']))
  .option('--base-url <url>', 'base URL for an OpenAI-compatible API')
  .option('--no-edit', 'skip the edit prompt when running interactively')
  .action(async (options) => {
    let spinner;
    try {
      if (!Number.isInteger(options.count) || options.count < 1 || options.count > 5) {
        throw new Error('count must be an integer from 1 to 5.');
      }
      const context = await fetchGitDiff();
      const config = readConfig();
      const provider = resolveProvider(config, { provider: options.provider, baseURL: options.baseUrl });
      validateProviderSettings(provider, options.baseUrl || config.baseURL);
      if (provider === 'openai') await ensureApiKey();
      let formattedMessage;
      let generationCount = 0;
      while (!formattedMessage) {
        spinner = showSpinner(generationCount ? 'Generating another option...' : 'Generating commit message...');
        const rawMessage = await generateCommitMessage(context.diff, {
          count: options.count,
          model: options.model,
          provider: options.provider,
          baseURL: options.baseUrl,
        });
        spinner.succeed('Commit message generated.');
        spinner = undefined;

        if (options.count > 1) {
          const candidates = rawMessage.split(/\n(?=\s*\d+[.)]\s)/).map((item) => item.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean);
          if (candidates.length !== options.count) throw new Error('Could not parse the requested message options. Try again with --count 1.');
          let selected = 0;
          if (process.stdin.isTTY) {
            ({ selected } = await inquirer.prompt({
              type: 'list', name: 'selected', message: 'Choose a commit message:',
              choices: candidates.map((message, index) => ({ name: message, value: index })),
            }));
          }
          formattedMessage = formatCommitMessage(candidates[selected]);
        } else {
          formattedMessage = formatCommitMessage(rawMessage);
        }

        if (process.stdin.isTTY && !options.yes) {
          const { nextStep } = await inquirer.prompt({
            type: 'list', name: 'nextStep', message: 'Use this message or try again?',
            choices: [
              { name: 'Use this message', value: 'use' },
              { name: 'Generate another', value: 'regenerate' },
              { name: 'Cancel', value: 'cancel' },
            ],
          });
          if (nextStep === 'cancel') return;
          if (nextStep === 'regenerate') {
            generationCount += 1;
            if (generationCount >= 5) throw new Error('Reached the five-generation limit for this run. Start generate again to continue.');
            formattedMessage = undefined;
          }
        }
      }

      if (!options.yes && options.edit !== false && process.stdin.isTTY) {
        const { editedMessage } = await inquirer.prompt({
          type: 'editor', name: 'editedMessage', message: 'Review or edit the commit message:', default: formattedMessage,
          validate: (input) => {
            try { formatCommitMessage(input); return true; } catch (error) { return error.message; }
          },
        });
        formattedMessage = formatCommitMessage(editedMessage);
      }

      console.log(`\nCommit message:\n${formattedMessage}\n`);
      if (options.copy) {
        copyToClipboard(formattedMessage);
        console.log('Copied commit message to clipboard.');
        return;
      }

      let shouldCommit = options.yes;
      if (!options.yes) {
        if (!process.stdin.isTTY) throw new Error('Noninteractive use requires --yes to commit or --copy to copy the message.');
        ({ shouldCommit } = await inquirer.prompt({
          type: 'confirm', name: 'shouldCommit', message: 'Commit the staged changes with this message?', default: true,
        }));
      }
      if (!shouldCommit) {
        console.log('Commit cancelled. Your staged changes are unchanged.');
        return;
      }
      await git.commit(formattedMessage);
      console.log('Commit successful.');
    } catch (error) {
      spinner?.fail('Could not complete commit generation');
      console.error(error.message || 'Could not complete commit generation.');
      process.exitCode = 1;
    }
  });

export default command;
