import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import inquirer from 'inquirer';

function getConfigDirectory() {
  if (process.platform === 'win32') {
    return path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'commitaai');
  }
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'commitaai');
  }
  return path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'commitaai');
}

export const CONFIG_FILE_PATH = path.join(getConfigDirectory(), 'config.json');

export function readConfig() {
  try {
    const config = JSON.parse(fs.readFileSync(CONFIG_FILE_PATH, 'utf8'));
    if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('configuration must be a JSON object');
    return config;
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw new Error(`Could not read commitaai configuration: ${error.message}`);
  }
}

export function getApiKey() {
  return process.env.OPENAI_API_KEY || readConfig().openaiApiKey || '';
}

export function saveConfig(config) {
  fs.mkdirSync(path.dirname(CONFIG_FILE_PATH), { recursive: true, mode: 0o700 });
  fs.writeFileSync(CONFIG_FILE_PATH, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
  if (process.platform !== 'win32') fs.chmodSync(CONFIG_FILE_PATH, 0o600);
}

export async function ensureApiKey({ force = false } = {}) {
  const currentKey = force ? '' : getApiKey();
  if (currentKey && !force) return currentKey;

  const { apiKey } = await inquirer.prompt({
    type: 'password',
    name: 'apiKey',
    message: currentKey ? 'Enter the replacement API key:' : 'Enter your API key:',
    mask: '*',
    validate: (input) => input.trim() ? true : 'API key cannot be empty.',
  });
  const config = readConfig();
  config.openaiApiKey = apiKey.trim();
  saveConfig(config);
  return config.openaiApiKey;
}
