// Check a saved editor file the same way the robot does, and print the part that would be published.
// Run: node tools/check.js path/to/file.html [github-username]
const fs = require('fs');
const check = require('../assets/validate.js');

const file = process.argv[2];
if (!file) { console.log('Usage: node tools/check.js <file.html> [github-username]'); process.exit(2); }
const text = fs.readFileSync(file, 'utf8');
const login = process.argv[3] || 'your-username';
const r = check.prepare(text, login);
const problems = check.checkUpload('uploads/' + file.split('/').pop(), Buffer.byteLength(text)).concat(r.problems);
if (!problems.length) console.log(`Passes every check. Section: ${r.section}. Name: ${r.name || '(none)'}. Part: ${(Buffer.byteLength(r.part) / 1024).toFixed(1)} KB, scripts in part: ${/<script/i.test(r.part) ? 'YES' : 'none'}.`);
problems.forEach((p, i) => console.log((i + 1) + '. ' + p.title + '\n   ' + p.detail));
process.exitCode = problems.length ? 1 : 0;
