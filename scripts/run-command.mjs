import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const task = process.argv[2];
const root = process.cwd();
const commands = {
  'install-all': [
    { cwd: root, args: ['install'] },
    { cwd: resolve(root, 'server'), args: ['install'] },
    { cwd: resolve(root, 'client'), args: ['install'] },
  ],
  test: [
    { cwd: resolve(root, 'server'), args: ['test'] },
    { cwd: resolve(root, 'client'), args: ['test'] },
  ],
  build: [
    { cwd: resolve(root, 'client'), args: ['run', 'build'] },
    { cwd: resolve(root, 'server'), args: ['run', 'build'] },
  ],
};

if (!commands[task]) {
  process.stderr.write('Expected install-all, test, or build.\n');
  process.exit(1);
}

for (const { args, cwd } of commands[task]) {
  const npmCli = process.env.npm_execpath;
  if (!npmCli) {
    process.stderr.write('Run this command through an npm script so npm can locate its CLI.\n');
    process.exit(1);
  }
  const result = spawnSync(process.execPath, [npmCli, ...args], { cwd, stdio: 'inherit' });
  if (result.error) {
    process.stderr.write(`${result.error.message}\n`);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}
