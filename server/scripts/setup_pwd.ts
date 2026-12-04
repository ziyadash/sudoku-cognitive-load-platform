import bcrypt from 'bcrypt';
import readline from 'readline';
import fs from 'fs';

// Paths are relative to the working directory, which is server/ when run via npm run setup_pwd.
const serverEnvPath = '.env';
const rootEnvPath = '../.env';

function applyHash(existing: string, hash: string): string {
  if (existing.includes("ADMIN_PASSWORD_HASH=")) {
    return existing.replace(/^ADMIN_PASSWORD_HASH=.*$/m, `ADMIN_PASSWORD_HASH=${hash}`);
  }
  return existing + `\nADMIN_PASSWORD_HASH=${hash}\n`;
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question('Enter admin password: ', async (password: string) => {
  const hash = await bcrypt.hash(password, 10);

  const serverExisting = fs.existsSync(serverEnvPath) ? fs.readFileSync(serverEnvPath, 'utf8') : '';
  fs.writeFileSync(serverEnvPath, applyHash(serverExisting, hash));

  // Docker Compose interpolates $ in .env values, so escape $ as $$ for the root .env.
  // server/.env is read directly by dotenv (local dev) and doesn't need escaping.
  const rootExisting = fs.existsSync(rootEnvPath) ? fs.readFileSync(rootEnvPath, 'utf8') : '';
  const dockerHash = hash.replace(/\$/g, '$$$$');
  fs.writeFileSync(rootEnvPath, applyHash(rootExisting, dockerHash));

  console.log('Password set in server/.env and root .env.');
  rl.close();
});