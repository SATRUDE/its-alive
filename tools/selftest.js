// Makes every section in every layout, with and without every effect, wraps each in a
// real editor file, and runs the robot's checks on it. Then tries some bad files.
// Run: node tools/selftest.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const DECK = require('../assets/deck.js');
const check = require('../assets/validate.js');

const read = (f) => fs.readFileSync(path.join(__dirname, '../assets', f), 'utf8');
const ctx = { DECK, ItsAliveCheck: check, Date, Math, Array, String, Object, parseInt, Blob: function () {}, URL };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(read('maker.js'), ctx);
vm.runInContext(read('editor.js'), ctx);
const { make, LAYOUTS } = ctx.Maker;
const E = ctx.ItsAliveEditor;
const bundle = { css: read('editor.css'), js: ['deck.js', 'validate.js', 'maker.js', 'editor.js'].map(read).join('\n') };

let failures = 0, biggest = 0, biggestPart = 0;
const fail = (msg, extra) => { failures++; console.log('FAIL', msg, extra || ''); };

for (const sec of DECK.sections) {
  for (const layout of LAYOUTS) {
    for (const fx of [false, true]) {
      const s = Object.assign(E.defaults(sec.id, 'Mary "the" <Maker>'), { layout, shadow: fx, outline: fx, grain: fx, tilt: fx, wobble: fx, gradient: fx });
      const part = make(s).part;
      const file = E.assemble({ section: sec.id, css: bundle.css, js: bundle.js, part });
      biggest = Math.max(biggest, Buffer.byteLength(file));
      biggestPart = Math.max(biggestPart, Buffer.byteLength(part));
      const up = check.checkUpload('uploads/' + E.filename(sec.id, 'Mary'), Buffer.byteLength(file));
      const r = check.prepare(file, 'Test-User1');
      if (up.length || r.problems.length) fail(sec.id + ' ' + layout + ' ' + fx, up.concat(r.problems));
      if (r.section !== sec.id) fail('detected ' + r.section + ' for ' + sec.id);
      if (/<script/i.test(r.part)) fail('script in part ' + sec.id);
      if (!r.part.includes('[data-author="Test-User1"]') || r.part.includes('data-author="you"')) fail('author not rewritten ' + sec.id);
      if (fx && !r.part.includes(sec.id + '-Test-User1-wobble')) fail('keyframes not rewritten ' + sec.id);
    }
  }
}

// Bad files must fail.
const good = make(E.defaults('hero', 'Mary')).part;
const wrap = (part) => E.assemble({ section: 'hero', css: bundle.css, js: bundle.js, part });
const bad = {
  'script in part': good.replace('</section>', '<script>alert(1)</script></section>'),
  'onclick': good.replace('class="btn"', 'class="btn" onclick="alert(1)"'),
  'iframe': good.replace('</section>', '<iframe></iframe></section>'),
  'javascript link': good.replace('href="#"', 'href="javascript:alert(1)"'),
  'outside link': good.replace('href="#"', 'href="https://example.com"'),
  'remote url()': good.replace('position: relative;', 'background: url(https://evil.example/x.png);'),
  'non-font import': good.replace('@import "https://fonts.googleapis.com', '@import "https://evil.example'),
  'unscoped rule': good.replace('</style>', 'body { display: none; }\n</style>'),
  'sibling escape': good.replace('</style>', '.c-hero[data-author="you"] ~ * { display: none; }\n</style>'),
  'unknown section': good.split('c-hero').join('c-villain'),
  'two sections': good + '\n<section class="c-faq"></section>',
  'backslash': good.replace('</style>', '.c-hero[data-author="you"] { content: "\\75"; }\n</style>')
};
for (const [name, part] of Object.entries(bad)) {
  const r = check.prepare(wrap(part), 'Test-User1');
  if (!r.problems.length) fail('bad file passed: ' + name);
}
// Missing markers: falls back to the single section.
const noMarkers = wrap(good).replace(check.START, '').replace(check.END, '');
const r2 = check.prepare(noMarkers, 'Test-User1');
if (r2.problems.length || r2.section !== 'hero' || /<script/i.test(r2.part)) fail('fallback without markers', r2.problems);
// Wrong place and too big.
if (!check.checkUpload('sections/hero/x.html', 100).length) fail('wrong folder passed');
if (!check.checkUpload('uploads/x.html', 300 * 1024).length) fail('huge file passed');

console.log(failures ? failures + ' failures' : 'All checks behave.',
  `${DECK.sections.length * LAYOUTS.length * 2} good files pass, ${Object.keys(bad).length} bad files fail.`,
  `Largest editor file ${(biggest / 1024).toFixed(0)} KB, largest part ${(biggestPart / 1024).toFixed(1)} KB.`);
process.exitCode = failures ? 1 : 0;
