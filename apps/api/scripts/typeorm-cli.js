#!/usr/bin/env node

const { spawnSync } = require('node:child_process');
const { resolve } = require('node:path');

const appRoot = resolve(__dirname, '..');
const repoRoot = resolve(appRoot, '..', '..');
const argumentsList = process.argv.slice(2).filter((argument) => argument !== '--');

const runCommand = (command, commandArguments, currentWorkingDirectory) => {
  const result = spawnSync(command, commandArguments, {
    cwd: currentWorkingDirectory,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
};

const readMigrationName = (commandArguments) => {
  for (let index = 0; index < commandArguments.length; index += 1) {
    const currentArgument = commandArguments[index];
    const nextArgument = commandArguments[index + 1];

    if ((currentArgument === '-n' || currentArgument === '--name') && nextArgument) {
      return nextArgument;
    }
  }

  return null;
};

const cleanedArguments = argumentsList.filter(
  (argument, index, commandArguments) =>
    !(
      argument === '-n' ||
      argument === '--name' ||
      commandArguments[index - 1] === '-n' ||
      commandArguments[index - 1] === '--name'
    ),
);

runCommand('pnpm', ['--filter', '@facebook-automation/shared', 'build'], repoRoot);
runCommand('pnpm', ['build'], appRoot);

if (cleanedArguments[0] === 'migration:generate') {
  const migrationName = readMigrationName(argumentsList);

  if (!migrationName) {
    console.error('Missing migration name. Use: pnpm typeorm migration:generate -- -n MigrationName');
    process.exit(1);
  }

  runCommand(
    'pnpm',
    [
      'exec',
      'typeorm',
      '-d',
      'dist/database/data-source.js',
      'migration:generate',
      `src/database/migrations/${migrationName}`,
      ...cleanedArguments.slice(1),
    ],
    appRoot,
  );

  process.exit(0);
}

runCommand(
  'pnpm',
  ['exec', 'typeorm', '-d', 'dist/database/data-source.js', ...cleanedArguments],
  appRoot,
);
