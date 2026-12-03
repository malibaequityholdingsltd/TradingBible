const fs = require('fs');
const { execFileSync } = require('child_process');
const db = process.env.HOME + '/.local/share/opencode/opencode.db';
function get(seq) {
  const raw = execFileSync('sqlite3', [db, `select data from session_message where session_id='ses_dd10a2898ffeQAWcgi61uhJ0kV' and seq=${seq};`], { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
  return JSON.parse(raw).text;
}
const report = get(170027);
const card = get(170034);
fs.writeFileSync('.tmp/weekly-report.md', report);
fs.writeFileSync('.tmp/mastercard-blueprint.md', card);
console.log('report chars:', report.length, '| card chars:', card.length);
console.log('--- report tail ---\n' + report.slice(-600));
console.log('--- card head ---\n' + card.slice(0, 800));
