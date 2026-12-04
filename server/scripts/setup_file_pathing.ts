import readline from 'readline';
import fs from 'fs';
import path from 'path';

const envPath = '.env';
const existing = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question('Enter sessions folder path: ', (inputPath: string) => {
  const resolvedPath = path.resolve(inputPath);
  let updated: string;
  if (existing.includes("DATA_DIR=")) {
    // change the file path if already exists
    updated = existing.replace(/^DATA_DIR=.*$/m, `DATA_DIR=${resolvedPath}`);
  } else {
    updated = existing + `\nSESSIONS_PATH=${resolvedPath}\n`;
  }

  fs.writeFileSync(envPath, updated);
  console.log('Sessions path set to:', resolvedPath);
  rl.close();
});