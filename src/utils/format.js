export function formatCommitMessage(rawMessage) {
  if (typeof rawMessage !== 'string') throw new Error('The generated commit message was not text.');
  const cleaned = rawMessage
    .replace(/^```(?:\w+)?\s*/i, '')
    .replace(/\s*```$/, '')
    .replace(/^Here(?:’|'|`)s a suitable commit message for the changes you(?:’|'|`)ve made:\s*/i, '')
    .trim();
  if (!cleaned) throw new Error('The generated commit message was empty.');
  if (/^(fallback:|error:)/i.test(cleaned)) throw new Error('The generator returned an error instead of a commit message.');
  const firstLine = cleaned.split(/\r?\n/, 1)[0];
  if (firstLine.length > 120) throw new Error('The generated subject exceeds 120 characters. Edit it or generate another message.');
  return cleaned;
}
