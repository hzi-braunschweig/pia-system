/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable @typescript-eslint/no-magic-numbers */

import { expect } from 'chai';
import {
  parsePnpmLicensesOutput,
  cleanupRecursiveOutput,
  parseConcatenatedJson,
  PnpmLicensesOutput,
} from './pnpmOutputParser';

describe('pnpmOutputParser', () => {
  describe('parsePnpmLicensesOutput', () => {
    it('should parse pnpm licenses output grouped by license type', () => {
      const input: PnpmLicensesOutput = {
        MIT: [
          {
            name: 'lodash',
            versions: ['4.17.21'],
            paths: ['/path/to/lodash'],
            homepage: 'https://lodash.com',
          },
        ],
        'Apache-2.0': [
          {
            name: 'typescript',
            versions: ['5.0.0'],
            paths: ['/path/to/typescript'],
            homepage: 'https://typescriptlang.org',
          },
        ],
      };

      const result = parsePnpmLicensesOutput(input);

      expect(result).to.have.length(2);
      expect(result).to.deep.include({
        name: 'lodash',
        version: '4.17.21',
        license: 'MIT',
        website: 'https://lodash.com',
        path: '/path/to/lodash',
      });
      expect(result).to.deep.include({
        name: 'typescript',
        version: '5.0.0',
        license: 'Apache-2.0',
        website: 'https://typescriptlang.org',
        path: '/path/to/typescript',
      });
    });

    it('should use the latest version and path when multiple versions exist', () => {
      const input: PnpmLicensesOutput = {
        MIT: [
          {
            name: 'lodash',
            versions: ['4.17.20', '4.17.21'],
            paths: ['/path/to/lodash-old', '/path/to/lodash-new'],
          },
        ],
      };

      const result = parsePnpmLicensesOutput(input);

      expect(result).to.have.length(1);
      expect(result[0]).to.deep.equal({
        name: 'lodash',
        version: '4.17.21',
        license: 'MIT',
        website: undefined,
        path: '/path/to/lodash-new',
      });
    });

    it('should skip packages without name', () => {
      const input: PnpmLicensesOutput = {
        MIT: [
          {
            name: '',
            versions: ['1.0.0'],
            paths: ['/path/to/package'],
          },
        ],
      };

      const result = parsePnpmLicensesOutput(input);

      expect(result).to.have.length(0);
    });

    it('should skip packages with empty versions array', () => {
      const input: PnpmLicensesOutput = {
        MIT: [
          {
            name: 'test-package',
            versions: [],
            paths: ['/path/to/package'],
          },
        ],
      };

      const result = parsePnpmLicensesOutput(input);

      expect(result).to.have.length(0);
    });

    it('should skip packages with only null version', () => {
      const input: PnpmLicensesOutput = {
        MIT: [
          {
            name: 'test-package',
            versions: [null],
            paths: ['/path/to/package'],
          },
        ],
      };

      const result = parsePnpmLicensesOutput(input);

      expect(result).to.have.length(0);
    });

    it('should skip non-array values in output', () => {
      const input = {
        MIT: 'not an array',
      } as unknown as PnpmLicensesOutput;

      const result = parsePnpmLicensesOutput(input);

      expect(result).to.have.length(0);
    });

    it('should throw error when path is missing but version exists', () => {
      const input: PnpmLicensesOutput = {
        MIT: [
          {
            name: 'test-package',
            versions: ['1.0.0'],
            paths: [],
          },
        ],
      };

      expect(() => parsePnpmLicensesOutput(input)).to.throw(
        'Invalid package data'
      );
    });

    it('should handle empty input', () => {
      const input: PnpmLicensesOutput = {};

      const result = parsePnpmLicensesOutput(input);

      expect(result).to.have.length(0);
    });
  });

  describe('cleanupRecursiveOutput', () => {
    it('should remove "No licenses in packages found" messages', () => {
      const input = `{"MIT": []}
No licenses in packages found
{"Apache-2.0": []}`;

      const result = cleanupRecursiveOutput(input);

      expect(result).to.equal('{"MIT": []}\n{"Apache-2.0": []}');
    });

    it('should return empty string for empty input', () => {
      const result = cleanupRecursiveOutput('');

      expect(result).to.equal('');
    });

    it('should return empty string for whitespace-only input', () => {
      const result = cleanupRecursiveOutput('   \n  \t  ');

      expect(result).to.equal('');
    });

    it('should preserve valid JSON lines', () => {
      const input = `{"MIT": [{"name": "lodash"}]}
{"Apache-2.0": [{"name": "typescript"}]}`;

      const result = cleanupRecursiveOutput(input);

      expect(result).to.equal(input);
    });
  });

  describe('parseConcatenatedJson', () => {
    it('should parse single JSON object', () => {
      const input = '{"MIT": []}';

      const result = parseConcatenatedJson(input);

      expect(result).to.deep.equal([{ MIT: [] }]);
    });

    it('should parse multiple concatenated JSON objects', () => {
      const input = `{"MIT": []}
{"Apache-2.0": []}`;

      const result = parseConcatenatedJson(input);

      expect(result).to.deep.equal([{ MIT: [] }, { 'Apache-2.0': [] }]);
    });

    it('should handle complex nested JSON', () => {
      const input = `{"MIT": [{"name": "lodash", "versions": ["4.17.21"], "paths": ["/path"]}]}
{"Apache-2.0": [{"name": "typescript", "versions": ["5.0.0"], "paths": ["/ts"]}]}`;

      const result = parseConcatenatedJson(input);

      expect(result).to.have.length(2);
      expect(result[0]).to.have.property('MIT');
      expect(result[1]).to.have.property('Apache-2.0');
    });

    it('should throw error for invalid JSON', () => {
      const input = 'not valid json';

      expect(() => parseConcatenatedJson(input)).to.throw(
        'Failed to parse concatenated JSON objects'
      );
    });

    it('should throw error for malformed concatenated JSON', () => {
      const input = '{"MIT": [}\n{"Apache": []}';

      expect(() => parseConcatenatedJson(input)).to.throw(
        'Failed to parse concatenated JSON objects'
      );
    });
  });
});
