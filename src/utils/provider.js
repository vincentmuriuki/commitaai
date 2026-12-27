export function resolveProvider(config = {}, overrides = {}) {
  if (overrides.provider) return overrides.provider;
  if (overrides.baseURL) return 'openai-compatible';
  return config.provider || (config.baseURL ? 'openai-compatible' : 'openai');
}

export function validateProviderSettings(provider, baseURL) {
  if (!['openai', 'openai-compatible'].includes(provider)) {
    throw new Error(`Unsupported provider “${provider}”. Choose openai or openai-compatible.`);
  }
  if (provider === 'openai-compatible' && !baseURL) {
    throw new Error('openai-compatible requires baseURL in your user config or --base-url on this command.');
  }
  if (provider === 'openai' && baseURL) {
    throw new Error('baseURL can only be used with the openai-compatible provider.');
  }
  if (baseURL) {
    let url;
    try { url = new URL(baseURL); } catch { throw new Error('baseURL must be a valid HTTP or HTTPS URL.'); }
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('baseURL must use HTTP or HTTPS.');
  }
}
