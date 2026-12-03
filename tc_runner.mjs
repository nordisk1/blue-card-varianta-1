import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const cwd = 'c:\\Users\\User\\OneDrive\\Desktop\\site\\Zaharia';
const r = spawnSync(process.execPath, ['node_modules/typescript/bin/tsc', '--noEmit', '-p', 'tsconfig.app.json'], { cwd, encoding: 'utf8' });
writeFileSync(cwd + '\\tc_result.txt', `EXIT=${r.status}\nSTDOUT_LEN=${(r.stdout ?? '').length}\nSTDERR_LEN=${(r.stderr ?? '').length}\n----- STDOUT -----\n${r.stdout ?? ''}----- STDERR -----\n${r.stderr ?? ''}`);
