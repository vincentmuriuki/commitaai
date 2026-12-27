import openaiGenerator from './generators/openai.js';

export async function generateCommitMessage(diff, options = {}) {
  return openaiGenerator.generate(diff, options);
}
