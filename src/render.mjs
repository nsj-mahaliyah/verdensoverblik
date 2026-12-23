import {readFileSync, writeFileSync} from 'node:fs';
const read = file => readFileSync(new URL(file,import.meta.url),'utf8');
const map = JSON.parse(read('map.json'));
const parts = {
  MAP: '<svg viewBox="40 28 920 392" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Verdenskort – vælg et område">'+map.svg+'</svg>',
  MARKERS: JSON.stringify(map.markers),
  PINS: read('pins.json').trim(),
  QR: read('qr_stem.svg').trim(),
  QRASK: read('qr_spoerg.svg').trim()
};
writeFileSync(new URL('../index.html',import.meta.url),read('index.template.html').replace(/{{([A-Z]+)}}/g,(_,key)=>parts[key]));
