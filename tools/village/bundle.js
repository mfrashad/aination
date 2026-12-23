#!/usr/bin/env node
/* Packs the kit, the three worlds and the questions into one file for the web page: site/how/village-kit.js. The page then runs the very same code as the test.
 * node tools/village/bundle.js [--check] */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), OUT = path.join(ROOT, 'site/how/village-kit.js');
const files = {}, walk = f => { const id = path.relative(ROOT, f); if (files[id]) return; const src = fs.readFileSync(f, 'utf8'); files[id] = src; src.replace(/require\('(\.[^']+)'\)/g, (m, r) => { walk(path.resolve(path.dirname(f), r)); return m; }); };
const QS = fs.readdirSync(path.join(ROOT, 'questions')).filter(f => f.endsWith('.js')).sort();
['worlds/village/village.js', 'worlds/village/players.js', 'worlds/pot/pot.js', 'worlds/race/race.js'].concat(QS.map(f => 'questions/' + f)).forEach(f => walk(path.join(ROOT, f))); fs.readdirSync(path.join(ROOT, 'worlds/village/pieces')).forEach(f => walk(path.join(ROOT, 'worlds/village/pieces', f)));
const body = Object.keys(files).sort().map(id => JSON.stringify(id) + ': function (module, exports, require) {\n' + files[id].replace(/\nconst P = n => require\('\.\/pieces\/' \+ n \+ '\.js'\);/, "\nconst P = n => require('./pieces/' + n + '.js');") + '\n}').join(',\n');
const out = `/* Made by tools/village/bundle.js from worlds/. Do not edit. */
(function () {
var M = {${body}}, C = {};
function load(id) { if (C[id]) return C[id].exports; var m = C[id] = { exports: {} }; M[id].call({}, m, m.exports, function (r) { var a = id.split('/').slice(0, -1); r.split('/').forEach(function (x) { if (x === '..') a.pop(); else if (x !== '.') a.push(x); }); return load(a.join('/')); }); return m.exports; }
window.AINation = { Kit: load('worlds/kit/kit.js'), village: load('worlds/village/village.js'), worlds: { village: load('worlds/village/village.js'), pot: load('worlds/pot/pot.js'), race: load('worlds/race/race.js') }, questions: {${QS.map(f => "'" + f.slice(0, -3) + "': load('questions/" + f + "')").join(', ')}}, players: load('worlds/village/players.js'), characters: load('worlds/kit/characters.js'), character: load('worlds/village/pieces/character.js'), numbers: load('worlds/village/numbers.js') };
})();
`;
if (process.argv[2] === '--check') { if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== out) { console.error('site/how/village-kit.js is old. Run node tools/village/bundle.js'); process.exit(1); } console.log('up to date'); } else { fs.writeFileSync(OUT, out); console.log(path.relative(ROOT, OUT) + ' ' + Math.round(out.length / 1024) + ' kB'); }
