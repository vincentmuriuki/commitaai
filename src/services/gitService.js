import { simpleGit } from 'simple-git';
import { readConfig } from '../utils/config.js';
import { globToRegExp } from '../utils/glob.js';

const git = simpleGit();

export async function fetchGitDiff({ maxDiffBytes } = {}) {
  if (!(await git.checkIsRepo())) throw new Error('Not a Git repository.');
  const rawNames = await git.raw(['diff', '--cached', '--name-only', '-z']);
  const stagedFiles = rawNames.split('\0').filter(Boolean);
  if (!stagedFiles.length) {
    throw new Error('No staged changes found. Stage the changes you want to include, then try again.');
  }

  const config = readConfig();
  const excludePatterns = config.exclude || [];
  if (!Array.isArray(excludePatterns) || excludePatterns.some((pattern) => typeof pattern !== 'string')) {
    throw new Error('The config “exclude” value must be an array of path patterns.');
  }
  const excludeMatchers = excludePatterns.map(globToRegExp);
  const files = stagedFiles.filter((file) => !excludeMatchers.some((matcher) => matcher.test(file)));
  const excludedFiles = stagedFiles.filter((file) => !files.includes(file));
  if (!files.length) throw new Error('All staged files are excluded by your commitaai configuration.');

  const diff = await git.diff(['--cached', '--no-ext-diff', '--', ...files]);
  const sections = diff.split(/(?=^diff --git )/m);
  const binaryFiles = [];
  const textSections = sections.filter((section) => {
    if (/^Binary files .+ differ$/m.test(section)) {
      binaryFiles.push((section.match(/^diff --git a\/(.*?) b\//m) || [])[1] || 'unknown file');
      return false;
    }
    return section.length > 0;
  });
  const textDiff = textSections.join('');
  const textFiles = files.filter((file) => !binaryFiles.includes(file));
  if (config.showFiles) console.log(`Files sent for analysis: ${textFiles.join(', ') || '(none)'}`);
  if (excludedFiles.length && config.showFiles) console.log(`Excluded: ${excludedFiles.join(', ')}`);
  if (binaryFiles.length) console.log(`Binary files omitted from analysis: ${binaryFiles.join(', ')}`);
  if (!textDiff.trim() && binaryFiles.length) {
    throw new Error(`The staged changes contain only binary files (${binaryFiles.join(', ')}); there is no text diff to analyze.`);
  }

  const limit = maxDiffBytes ?? config.maxDiffBytes ?? 100_000;
  if (!Number.isInteger(limit) || limit < 1) throw new Error('maxDiffBytes must be a positive integer.');
  const diffBytes = Buffer.byteLength(textDiff, 'utf8');
  if (diffBytes > limit) {
    throw new Error(`Staged text diff is ${diffBytes} bytes, above the ${limit} byte limit. Exclude files or raise maxDiffBytes in your user config.`);
  }
  return { diff: textDiff, files: textFiles, excludedFiles: [...excludedFiles, ...binaryFiles], binaryFiles, diffBytes };
}

export { git };
