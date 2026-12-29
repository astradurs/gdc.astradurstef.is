// Makes someone an admin and prints a personal sign-in link. Your way in the
// first time, and your way back in if you ever lose every passkey.
//   node scripts/admin-link.mjs <email> "<name>" [--remote <site url> <d1 id>]
import { execFileSync } from 'node:child_process'
import { createHash, randomBytes, randomUUID } from 'node:crypto'

const [email, name, flag, site, remoteId] = process.argv.slice(2)
const remote = flag === '--remote'
if (!email || !name || (flag && !remote) || (remote && !(site && remoteId))) {
  console.error('Usage: node scripts/admin-link.mjs <email> "<name>" [--remote <site url> <d1 id>]')
  process.exit(1)
}
const token = randomBytes(32).toString('hex')
const tokenHash = createHash('sha256').update(token).digest('hex')
const expires = Date.now() + 60 * 60 * 1000
const q = (value) => `'${value.replaceAll("'", "''")}'`
const mail = q(email.toLowerCase())
const sql = [
  `INSERT INTO user (id, name, email, is_admin) VALUES (${q(randomUUID())}, ${q(name)}, ${mail}, 1)
   ON CONFLICT (email) DO UPDATE SET is_admin = 1`,
  `DELETE FROM invite WHERE userId = (SELECT id FROM user WHERE email = ${mail})`,
  `INSERT INTO invite (tokenHash, userId, expiresAt)
   SELECT ${q(tokenHash)}, id, ${expires} FROM user WHERE email = ${mail}`,
].join(';')
const id = remote ? remoteId : '00000000-0000-4000-8000-000000000016'
execFileSync('npx', ['cf', 'd1', 'raw', id, '--sql', sql, ...(remote ? [] : ['--local'])], {
  stdio: ['ignore', 'ignore', 'inherit'],
})
console.log(`Works once, for an hour:\n${site ?? 'http://localhost:3000'}/invite#${token}`)
