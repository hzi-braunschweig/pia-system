/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect } from 'chai';
import {
  validateLicenseText,
  extractLicenseIdentifiers,
} from './licenseTextValidator';
import { LICENSE_NOT_FOUND } from '../model';
import spdxExpressionParse from 'spdx-expression-parse';

describe('licenseTextValidator', () => {
  describe('extractLicenseIdentifiers', () => {
    it('should extract single license identifier', () => {
      const parsed = spdxExpressionParse('MIT');
      const result = extractLicenseIdentifiers(parsed);
      expect(result).to.deep.equal(['MIT']);
    });

    it('should extract licenses from OR expression', () => {
      const parsed = spdxExpressionParse('MIT OR Apache-2.0');
      const result = extractLicenseIdentifiers(parsed);
      const expectedLicenseCount = 2;
      expect(result).to.include('MIT');
      expect(result).to.include('Apache-2.0');
      expect(result.length).to.equal(expectedLicenseCount);
    });

    it('should extract licenses from AND expression', () => {
      const parsed = spdxExpressionParse('MIT AND Apache-2.0');
      const result = extractLicenseIdentifiers(parsed);
      const expectedLicenseCount = 2;
      expect(result).to.include('MIT');
      expect(result).to.include('Apache-2.0');
      expect(result.length).to.equal(expectedLicenseCount);
    });

    it('should extract licenses from complex expression', () => {
      const parsed = spdxExpressionParse('(MIT OR Apache-2.0) AND ISC');
      const result = extractLicenseIdentifiers(parsed);
      const expectedLicenseCount = 3;
      expect(result).to.include('MIT');
      expect(result).to.include('Apache-2.0');
      expect(result).to.include('ISC');
      expect(result.length).to.equal(expectedLicenseCount);
    });
  });

  describe('validateLicenseText', () => {
    it('should return false for empty license text', () => {
      const result = validateLicenseText('', 'MIT', 'test-package', '1.0.0');
      expect(result).to.be.false;
    });

    it('should return false for LICENSE_NOT_FOUND', () => {
      const result = validateLicenseText(
        LICENSE_NOT_FOUND,
        'MIT',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.false;
    });

    it('should validate MIT license text', () => {
      const mitText =
        'The MIT License (MIT)\n\nPermission is hereby granted, free of charge';
      const result = validateLicenseText(
        mitText,
        'MIT',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate Apache-2.0 license text', () => {
      const apacheText =
        'TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION\n\nLicensed under the Apache License, Version 2.0';
      const result = validateLicenseText(
        apacheText,
        'Apache-2.0',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate ISC license text', () => {
      const iscText =
        'Permission to use, copy, modify, and/or distribute\nISC License';
      const result = validateLicenseText(
        iscText,
        'ISC',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate BSD-2-Clause license text', () => {
      const bsdText =
        'Redistribution and use in source and binary forms, with or';
      const result = validateLicenseText(
        bsdText,
        'BSD-2-Clause',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate BSD-3-Clause license text', () => {
      const bsdText =
        'Redistribution and use in source and binary forms, with or';
      const result = validateLicenseText(
        bsdText,
        'BSD-3-Clause',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate Unlicense license text', () => {
      const unlicenseText =
        'Anyone is free to copy, modify, publish, use, compile, sell, or';
      const result = validateLicenseText(
        unlicenseText,
        'Unlicense',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate WTFPL license text', () => {
      const wtfplText = 'DO WHAT THE FUCK YOU WANT TO PUBLIC LICENSE';
      const result = validateLicenseText(
        wtfplText,
        'WTFPL',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate CC-BY-3.0 license text', () => {
      const ccText = 'Attribution 3.0\nCreative Commons Attribution';
      const result = validateLicenseText(
        ccText,
        'CC-BY-3.0',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate CC-BY-4.0 license text', () => {
      const ccText =
        'Attribution 4.0 International\nCreative Commons Attribution';
      const result = validateLicenseText(
        ccText,
        'CC-BY-4.0',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate CC0-1.0 license text', () => {
      const cc0Text = 'CC0 1.0 Universal\nPublic Domain';
      const result = validateLicenseText(
        cc0Text,
        'CC0-1.0',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate MPL-2.0 license text', () => {
      const mplText = 'Mozilla Public License, version 2.0';
      const result = validateLicenseText(
        mplText,
        'MPL-2.0',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate EPL-2.0 license text', () => {
      const eplText = 'Eclipse Public License - v 2.0';
      const result = validateLicenseText(
        eplText,
        'EPL-2.0',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate BlueOak-1.0.0 license text', () => {
      const blueOakText =
        'This license gives everyone as much permission to work with\nthis software as possible, while protecting contributors\nfrom liability.\nBlue Oak Model License';
      const result = validateLicenseText(
        blueOakText,
        'BlueOak-1.0.0',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate 0BSD license text', () => {
      const zeroBsdText = 'Zero-Clause BSD\nPermission to use, copy, modify';
      const result = validateLicenseText(
        zeroBsdText,
        '0BSD',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate Zlib license text', () => {
      const zlibText = "zlib License\nThis software is provided 'as-is'";
      const result = validateLicenseText(
        zlibText,
        'Zlib',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate Python-2.0 license text', () => {
      const pythonText =
        'Python Software Foundation License\nPSF LICENSE AGREEMENT\ngrants Licensee a nonexclusive, royalty-free, world-wide license';
      const result = validateLicenseText(
        pythonText,
        'Python-2.0',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate EUPL-1.1 license text', () => {
      const euplText = 'European Union Public Licence\nEUPL';
      const result = validateLicenseText(
        euplText,
        'EUPL-1.1',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate Artistic-2.0 license text', () => {
      const artisticText = 'Artistic License 2.0\nThe Artistic License';
      const result = validateLicenseText(
        artisticText,
        'Artistic-2.0',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate Unicode-DFS-2016 license text', () => {
      const unicodeText = 'Unicode, Inc. All rights reserved.';
      const result = validateLicenseText(
        unicodeText,
        'Unicode-DFS-2016',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate LGPL-3.0 license text', () => {
      const lgplText = 'GNU Lesser General Public License\nLGPL';
      const result = validateLicenseText(
        lgplText,
        'LGPL-3.0',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should return false for invalid license text', () => {
      const invalidText = 'This is not a valid license text';
      const result = validateLicenseText(
        invalidText,
        'MIT',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.false;
    });

    it('should validate OR expression when at least one license matches', () => {
      const mitText =
        'The MIT License (MIT)\n\nPermission is hereby granted, free of charge';
      const result = validateLicenseText(
        mitText,
        'MIT OR Apache-2.0',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should validate OR expression when second license matches', () => {
      const apacheText =
        'TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION\n\nLicensed under the Apache License, Version 2.0';
      const result = validateLicenseText(
        apacheText,
        'MIT OR Apache-2.0',
        'test-package',
        '1.0.0'
      );
      expect(result).to.be.true;
    });

    it('should throw error when all licenses in expression are unknown', () => {
      const unknownText = 'Some license text';
      expect(() => {
        validateLicenseText(
          unknownText,
          'Unknown-License',
          'test-package',
          '1.0.0'
        );
      }).to.throw('Cannot validate license text');
    });

    it('should handle single unknown license identifier', () => {
      const unknownText = 'Some license text';
      expect(() => {
        validateLicenseText(
          unknownText,
          'Unknown-License',
          'test-package',
          '1.0.0'
        );
      }).to.throw('Cannot validate license text');
    });

    it('should handle invalid SPDX expression gracefully', () => {
      const mitText =
        'The MIT License (MIT)\n\nPermission is hereby granted, free of charge';
      // When parsing fails, it treats the whole string as a single identifier
      // Should throw error for unknown license type
      expect(() => {
        validateLicenseText(
          mitText,
          'Invalid Expression',
          'test-package',
          '1.0.0'
        );
      }).to.throw('Cannot validate license text');
    });
  });
});
