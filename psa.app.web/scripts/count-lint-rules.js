#!/usr/bin/env node
/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

const fs = require('fs');
const path = require('path');

const inputPath =
  process.argv[2] ?? path.join(__dirname, '..', 'lint-output.json');

const projectRoot = path.join(__dirname, '..');
const results = JSON.parse(fs.readFileSync(inputPath, 'utf8'));

const counts = new Map();
const locationsByRule = new Map();

for (const fileResult of results) {
  const relPath = path.relative(projectRoot, fileResult.filePath);

  for (const message of fileResult.messages ?? []) {
    if (message.severity !== 2) continue;

    const ruleId = message.ruleId ?? '(no rule)';
    counts.set(ruleId, (counts.get(ruleId) ?? 0) + 1);

    if (!locationsByRule.has(ruleId)) {
      locationsByRule.set(ruleId, []);
    }
    locationsByRule.get(ruleId).push({
      filePath: relPath,
      line: message.line,
      endLine: message.endLine ?? message.line,
    });
  }
}

const sorted = [...counts.entries()].sort(
  (b, a) => b[1] - a[1] || a[0].localeCompare(b[0])
);

const total = sorted.reduce((sum, [, count]) => sum + count, 0);

console.log(
  `Lint rule counts (${total} messages in ${results.length} files)\n`
);

// print all rules with error severity, that need to be changed to warn
for (const [ruleId, count] of sorted) {
  console.log(`"${ruleId}": ["warn"], // ${count}`);
}

console.log('\nOnly few bugs left:\n');

// print rules with less than 5 occurrences - think about fixing them
for (const [ruleId, count] of sorted) {
  if (count < 5) break;
  console.log(`${ruleId} (${count})`);

  for (const { filePath, line, endLine } of locationsByRule.get(ruleId)) {
    if (line === endLine) {
      console.log(`  ${filePath}:${line}`);
    } else {
      console.log(`  ${filePath}:${line}-${endLine}`);
    }
  }

  console.log();
}
