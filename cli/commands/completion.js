import { Command } from 'commander';

const scripts = {
  bash: `# Add to ~/.bashrc: eval "$(commitaai completion bash)"
_commitaai() {
  local words="generate configure completion --help --version"
  if [[ "\${COMP_WORDS[1]}" == "generate" ]]; then
    words="--yes --copy --count --model --provider --base-url --no-edit --help"
  elif [[ "\${COMP_WORDS[1]}" == "configure" ]]; then
    words="--force --help"
  fi
  COMPREPLY=( $(compgen -W "$words" -- "\${COMP_WORDS[COMP_CWORD]}") )
}
complete -F _commitaai commitaai
`,
  zsh: `# Add to ~/.zshrc: eval "$(commitaai completion zsh)"
_commitaai() {
  local -a commands options
  commands=(generate configure completion)
  case "$words[2]" in
    generate) options=(--yes --copy --count --model --provider --base-url --no-edit --help) ;;
    configure) options=(--force --help) ;;
    *) options=() ;;
  esac
  _describe 'command' commands
  _describe 'option' options
}
compdef _commitaai commitaai
`,
  fish: `# Save to ~/.config/fish/completions/commitaai.fish
complete -c commitaai -f -n '__fish_use_subcommand' -a 'generate configure completion'
complete -c commitaai -n '__fish_seen_subcommand_from generate' -l yes -s y -d 'Commit without confirmation'
complete -c commitaai -n '__fish_seen_subcommand_from generate' -l copy -s c -d 'Copy the message'
complete -c commitaai -n '__fish_seen_subcommand_from generate' -l count -s n -d 'Number of message options'
complete -c commitaai -n '__fish_seen_subcommand_from generate' -l model -s m -d 'OpenAI model'
complete -c commitaai -n '__fish_seen_subcommand_from generate' -l provider -d 'AI provider'
complete -c commitaai -n '__fish_seen_subcommand_from generate' -l base-url -d 'OpenAI-compatible API URL'
complete -c commitaai -n '__fish_seen_subcommand_from configure' -l force -d 'Replace saved API key'
`,
};

const command = new Command('completion')
  .description('Print shell completion setup for bash, zsh, or fish')
  .argument('<shell>', 'bash, zsh, or fish')
  .action((shell) => {
    if (!scripts[shell]) {
      console.error('Supported shells: bash, zsh, fish.');
      process.exitCode = 1;
      return;
    }
    process.stdout.write(scripts[shell]);
  });

export default command;
