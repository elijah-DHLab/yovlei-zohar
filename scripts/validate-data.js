const fs = require("fs");
const path = require("path");

const dataPath = path.resolve(__dirname, "../data/shemot.synoptic.json");

if (!fs.existsSync(dataPath)) {
  console.error(`Missing data file: ${dataPath}`);
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const units = data.units || [];

let blockCount = 0;
let rowCount = 0;
let placeholderRows = 0;
const issues = [];

for (const unit of units) {
  const witnessSet = new Set();

  for (const witness of unit.witnessLegend || []) {
    if (witness && witness.siglum) {
      witnessSet.add(witness.siglum);
    }
  }

  for (const siglum of unit.witnessesUsed || []) {
    if (siglum) {
      witnessSet.add(siglum);
    }
  }

  for (const block of unit.alignmentBlocks || []) {
    for (const row of block.rows || []) {
      if (row && row.witness) {
        witnessSet.add(row.witness);
      }
    }
  }

  const expectedWitnesses = Array.from(witnessSet);

  for (const block of unit.alignmentBlocks || []) {
    blockCount += 1;
    const seen = new Set();

    for (const row of block.rows || []) {
      rowCount += 1;
      if (row.isPlaceholder) {
        placeholderRows += 1;
      }

      if (!row.witness) {
        issues.push(`Unit ${unit.id} block ${block.alignmentIndex}: row missing witness`);
        continue;
      }

      if (seen.has(row.witness)) {
        issues.push(`Unit ${unit.id} block ${block.alignmentIndex}: duplicate witness ${row.witness}`);
      }
      seen.add(row.witness);
    }

    for (const siglum of expectedWitnesses) {
      if (!seen.has(siglum)) {
        issues.push(`Unit ${unit.id} block ${block.alignmentIndex}: missing witness ${siglum}`);
      }
    }

    for (const siglum of seen) {
      if (!witnessSet.has(siglum)) {
        issues.push(`Unit ${unit.id} block ${block.alignmentIndex}: unexpected witness ${siglum}`);
      }
    }

    if (block.rows.length !== expectedWitnesses.length) {
      issues.push(
        `Unit ${unit.id} block ${block.alignmentIndex}: row-count ${block.rows.length} != expected witnesses ${expectedWitnesses.length}`
      );
    }
  }
}

console.log(`Units: ${units.length}`);
console.log(`Blocks: ${blockCount}`);
console.log(`Rows: ${rowCount}`);
console.log(`Placeholder rows: ${placeholderRows}`);

if (!issues.length) {
  console.log("Validation: OK");
  process.exit(0);
}

console.log(`Validation: FAILED (${issues.length} issues)`);
for (const issue of issues.slice(0, 200)) {
  console.log(`- ${issue}`);
}

if (issues.length > 200) {
  console.log(`... ${issues.length - 200} more issues omitted`);
}

process.exit(1);
