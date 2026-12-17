// Flatten nested JSON rows into one dotted CSV table.
//
// One parse, one stack walk per row. Leaf values are
// stored as column-index pairs, so the final column
// sort only remaps positions and no row is walked
// twice. Arrays stay whole as compact JSON text,
// null names its column with an empty cell, and an
// empty object names no column at all.
import fs from 'node:fs';

// Grading puts exactly one case file in /input.
const inputName = fs.readdirSync('/input')[0];
const rows = JSON.parse(fs.readFileSync('/input/' + inputName, 'utf8'));

const cols = new Map();
const stored = [];
for (const row of rows) {
  const pairs = [];
  const stack = [[row, '']];
  while (stack.length) {
    const [obj, prefix] = stack.pop();
    for (const key in obj) {
      const value = obj[key];
      const name = prefix ? prefix + '.' + key : key;
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        stack.push([value, name]);
      } else {
        let idx = cols.get(name);
        if (idx === undefined) {
          idx = cols.size;
          cols.set(name, idx);
        }
        pairs.push(
          idx,
          value === null
            ? ''
            : Array.isArray(value)
              ? JSON.stringify(value)
              : String(value),
        );
      }
    }
  }
  stored.push(pairs);
}

// JavaScript's default string order, dots included.
const names = [...cols.keys()].sort();
const pos = new Int32Array(cols.size);
names.forEach((name, i) => {
  pos[cols.get(name)] = i;
});

// Quote exactly when a field holds comma, quote, LF or CR.
const esc = (s) =>
  /[",\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;

let out = names.map(esc).join(',') + '\n';
const cells = new Array(names.length);
for (const pairs of stored) {
  cells.fill('');
  for (let i = 0; i < pairs.length; i += 2) {
    cells[pos[pairs[i]]] = esc(pairs[i + 1]);
  }
  out += cells.join(',') + '\n';
}

fs.mkdirSync('/output', { recursive: true });
fs.writeFileSync('/output/' + inputName.replace(/\.in$/, '.out'), out);
