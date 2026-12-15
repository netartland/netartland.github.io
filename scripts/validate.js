// Checks every entry, the links between them, invites, thumbnails and hosted folder sizes.
// Run locally with: node scripts/validate.js

const { loadEntries, checkAll } = require('./lib');

let errors;
try {
  errors = checkAll(loadEntries());
} catch (e) {
  errors = [e.message];
}

if (errors.length) {
  console.error('netart.land found problems:\n');
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log('✓ every entry looks good');
