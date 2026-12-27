import { Command, Option } from 'commander';
import { ensureApiKey, getApiKey, readConfig, saveConfig } from '../../src/utils/config.js';
import { validateProviderSettings } from '../../src/utils/provider.js';

const command = new Command('configure')
  .description('Configure provider, model, and API key')
  .option('--force', 'replace the saved API key')
  .addOption(new Option('--provider <name>', 'openai or openai-compatible').choices(['openai', 'openai-compatible']))
  .option('--base-url <url>', 'base URL for an OpenAI-compatible API')
  .option('--model <name>', 'default model name')
  .action(async (options) => {
    try {
      const config = readConfig();
      if (options.provider) config.provider = options.provider;
      if (options.provider === 'openai' && !options.baseUrl) delete config.baseURL;
      if (options.baseUrl) {
        config.baseURL = options.baseUrl;
        if (!options.provider) config.provider = 'openai-compatible';
      }
      if (options.model) config.model = options.model;
      const provider = config.provider || 'openai';
      validateProviderSettings(provider, config.baseURL);

      saveConfig(config);
      if (provider === 'openai' && (options.force || !getApiKey())) {
        await ensureApiKey({ force: true });
      }
      console.log(`Configuration saved for ${provider}${config.model ? ` using ${config.model}` : ''}.`);
    } catch (error) {
      console.error(`Could not configure commitaai: ${error.message}`);
      process.exitCode = 1;
    }
  });

export default command;
