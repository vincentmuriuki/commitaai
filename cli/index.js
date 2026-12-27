#!/usr/bin/env node

import { Command } from "commander";
import generateCommand from "./commands/generate.js";
import dotenv from 'dotenv';
import configureCommand from "./commands/configure.js";
import completionCommand from "./commands/completion.js";
import chalk from "chalk";

dotenv.config();

const program = new Command();
program
  .name("commitaai")
  .description(chalk.blue("Generate AI-crafted commit messages"))
  .version("0.0.3")
  .addCommand(generateCommand)
  .addCommand(configureCommand)
  .addCommand(completionCommand);

program.parse(process.argv);
