import { spawnSync } from 'node:child_process';

const task = process.argv[2];
const commands = {
  'install-all': [
    [['install']],
    [['--prefix', 'server', 'install']],
    [['--prefix', 'client', 'install']],
  ],
  test: [
    [['--prefix', 'server', 'test']],
    [['--prefix', 'client', 'test']],
  ],
  build: [
    [['--prefix', 'client', 'run', 'build']],
    [['--prefix', 'server', 'run', 'build']],
  ],
};

if (!commands[task]) {
  process.stderr.write('Expected install-all, test, or build.\n');
  process.exit(1);
}

for (const [args] of commands[task]) {
  const npmCli = process.env.npm_execpath;
  if (!npmCli) {
    process.stderr.write('Run this command through an npm script so npm can locate its CLI.\n');
    process.exit(1);
  }
  const result = spawnSync(process.execPath, [npmCli, ...args], { stdio: 'inherit' });
  if (result.error) {
    process.stderr.write(`${result.error.message}\n`);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}
