// Landegrænser fra assets/land.js (Natural Earth 1:50m) som linjer i grader. Bruges af byg.py.
import fs from 'node:fs';
import vm from 'node:vm';
global.window = global;
for (const f of ['geo.js', 'land.js']) vm.runInThisContext(fs.readFileSync(new URL('../../assets/' + f, import.meta.url), 'utf8'));
const t = window.worldData;
fs.writeFileSync(process.argv[2], JSON.stringify(window.GlobeGeo.mesh(t, t.objects.countries, (a, b) => a !== b).coordinates));
