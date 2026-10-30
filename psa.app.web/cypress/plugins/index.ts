/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { rm } from 'fs/promises';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

import * as cypressLogToOutput from 'cypress-log-to-output';

export default function nodeEvents(
  on: Cypress.PluginEvents,
  _config: Cypress.PluginConfigOptions
): void {
  cypressLogToOutput.install(on);

  // Remove video files if tests pass to avoid additional execution time by compressing it
  on('after:spec', async (_spec, results) => {
    if (results.stats.failures === 0 && results.video) {
      await rm(results.video, { force: true });
    }
  });

  on('task', {
    async deleteFolder(folderName: string): Promise<null> {
      await rm(folderName, { maxRetries: 10, recursive: true, force: true });
      return null;
    },
    async deleteFileIfExists(filePath: string): Promise<null> {
      await rm(filePath, { force: true });
      return null;
    },
    readFileMaybe(filename: string): string | null {
      if (existsSync(filename)) {
        return readFileSync(filename, 'utf8');
      }
      return null;
    },
    async findPdfInFolder(folderPath: string): Promise<string | null> {
      // Retry for up to 60 seconds to wait for the PDF download to complete
      const maxRetries = 120; // 120 * 500ms = 60 seconds
      const retryDelay = 500; // 500ms between retries

      for (let i = 0; i < maxRetries; i++) {
        if (!existsSync(folderPath)) {
          await new Promise((resolve) => setTimeout(resolve, retryDelay));
          continue;
        }

        const files = readdirSync(folderPath);
        const pdfFile = files.find((file) => file.endsWith('.pdf'));

        if (pdfFile) {
          return pdfFile;
        }

        // Wait before retrying
        await new Promise((resolve) => setTimeout(resolve, retryDelay));
      }

      return null;
    },
  });

  on('before:browser:launch', (browser = {} as any, launchOptions) => {
    // needed to be able to read/write local storage when connecting via http (in pipeline e2e-tests)
    if (browser.family === 'chromium') {
      launchOptions.args.push('--unsafely-treat-insecure-origin-as-secure');
    }

    return launchOptions;
  });
}
