#!/usr/bin/env node
/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Argument, Command, Option } from 'commander';
import { writeFile } from 'node:fs/promises';
import { collectLicenses } from './core/collector';
import { createLicenseTextFile } from './core/textWriter';
import { getUnusedCompleterEntries } from './resolver/usageTracking';

export interface CommandOptions {
  target: string;
  excludePackages?: string;
  onlyProduction: boolean;
  format: 'text' | 'json';
  addDocker: boolean;
  allowNetwork: boolean;
  reportUnusedCompleter: boolean;
}

async function main(): Promise<void> {
  const program = new Command();
  program
    .description('Creating files with license information (pnpm native)')
    .addOption(
      new Option(
        '-t, --target <target>',
        'The path where to save the licenses'
      ).default('./THIRD_PARTY_LICENSES')
    )
    .addOption(
      new Option(
        '-e, --excludePackages <excludePackages>',
        "You can specify a list of packages separated by ';'"
      )
    )
    .addOption(
      new Option(
        '-p, --onlyProduction',
        'Use this option, if you only want to include production dependencies'
      )
    )
    .addOption(
      new Option('-f, --format <format>', 'json or text')
        .choices(['json', 'text'])
        .default('text')
    )
    .addOption(new Option('-d, --addDocker', 'Add additional Docker licenses'))
    .addOption(
      new Option(
        '--allowNetwork',
        'Allow network to fetch license texts'
      ).default(false)
    )
    .addOption(
      new Option(
        '--reportUnusedCompleter',
        'Report unused entries in LicenseTextCompleter map (for cleanup)'
      ).default(false)
    )
    .addArgument(
      new Argument('[root]', 'Set the root directory to scan').default('./')
    )
    .action(async (root: string, options: CommandOptions) => {
      try {
        const licenses = await collectLicenses({
          root,
          excludePackages: options.excludePackages,
          onlyProduction: options.onlyProduction,
          addDocker: options.addDocker,
          allowNetwork: options.allowNetwork,
        });

        switch (options.format) {
          case 'text':
            // eslint-disable-next-line security/detect-non-literal-fs-filename
            await writeFile(options.target, createLicenseTextFile(licenses));
            break;
          case 'json':
            // eslint-disable-next-line security/detect-non-literal-fs-filename
            await writeFile(options.target, JSON.stringify({ licenses }));
            break;
        }

        // Report unused completer entries if requested
        if (options.reportUnusedCompleter) {
          const unused = getUnusedCompleterEntries();
          if (unused.length > 0) {
            console.log(
              `\nUnused package-specific license files (${
                unused.length
              }):\n${unused.join('\n')}`
            );
          } else {
            console.log('\nAll package-specific license files are in use.');
          }
        }
      } catch (e) {
        console.error(e);
        process.exit(1);
      }
    });

  await program.parseAsync();
}

void main();
