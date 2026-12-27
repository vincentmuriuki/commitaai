# commitaai

`commitaai` drafts Git commit messages from staged changes. It lets you review or edit a message before committing and leaves staging under your control.

## Requirements

- Node.js 18.20 or newer
- Git
- An OpenAI API key

## Install and configure

Run without a global install:

```sh
npx commitaai generate
```

Or install globally:

```sh
npm install --global commitaai
commitaai configure
```

The first generation prompts for an API key if one is not already available. The CLI stores it in a user-level configuration file (`%APPDATA%\commitaai\config.json` on Windows, `~/Library/Application Support/commitaai/config.json` on macOS, or `$XDG_CONFIG_HOME/commitaai/config.json` / `~/.config/commitaai/config.json` on Linux). `OPENAI_API_KEY` in the process environment takes precedence. A project `.env` loaded by dotenv is supported for compatibility.

## Use

Stage the changes to include, then generate a message:

```sh
git add src/file.js
commitaai generate
```

The CLI analyzes only staged text changes. It asks before committing. Use `g` as an alias:

```sh
commitaai g
```

Options:

- `--count <number>` generates 1 to 5 choices.
- `--model <name>` overrides the configured OpenAI model for this run.
- `--provider openai-compatible --base-url <url>` routes the request to an OpenAI-compatible API. The configured API key is sent to that endpoint. A local endpoint can be used without a key.
- `--copy` copies the generated message without committing. Linux needs `wl-copy`, `xclip`, or `xsel`.
- `--yes` commits immediately without interactive confirmation. Use this only when the command is intentionally automated.
- `--no-edit` skips the interactive edit step.
- `commitaai configure --force` replaces the saved key.
- `commitaai configure --provider openai-compatible --base-url http://localhost:11434/v1 --model qwen2.5-coder` configures a compatible local endpoint.
- `commitaai completion bash|zsh|fish` prints a completion script for the selected shell.

In noninteractive use, pass `--yes` or `--copy` so the CLI knows what to do after generation.

## Message conventions

An optional repository `.commitrc` can provide generation guidance:

```json
{
  "type": "feat",
  "scope": "cli",
  "format": "Conventional",
  "instructions": "Use an imperative subject and mention user-visible behavior."
}
```

Supported format values are `Conventional`, `plain`, `conventional`, `conventional+body`, `gitmoji`, and `subject+body`. `type`, `scope`, `language`, and `instructions` are optional. User-level `conventions` in the configuration file override repository values. User-level configuration can also set `provider` (`openai` or `openai-compatible`), `baseURL` (required for `openai-compatible`), `model`, `exclude` (an array of glob-like path patterns), `maxDiffBytes` (default 100000), `showFiles` (default false), and `timeoutMs` (default 30000).

For a local OpenAI-compatible model, a config example is:

```json
{
  "provider": "openai-compatible",
  "baseURL": "http://localhost:11434/v1",
  "model": "qwen2.5-coder"
}
```

## Privacy and limits

Only staged text diff content that is not excluded is sent to OpenAI. The tool excludes binary patch data and rejects text diffs larger than the configured byte limit. To exclude paths, add patterns to the user config:

```json
{
  "exclude": ["*.lock", "secrets/**"],
  "showFiles": true
}
```

Review generated messages before committing. AI suggestions can be incomplete or inaccurate.

## Development

```sh
yarn install
yarn lint
yarn test
```

Pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the local checks and scope expectations. The project is MIT licensed; see [LICENSE](LICENSE).
