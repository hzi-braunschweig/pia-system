/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import spdxExpressionParse, { type Info } from 'spdx-expression-parse';
import { LICENSE_NOT_FOUND } from '../model';

/**
 * Map of SPDX license identifiers to their expected text snippets for validation.
 * Used to verify that license text actually matches the declared license type.
 */
export const LICENSE_SNIPPETS_MAP: Map<string, string[]> = new Map([
  [
    'Apache-2.0',
    [
      'TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION',
      'Licensed under the Apache License, Version 2.0 (the "License")',
    ],
  ],
  [
    'MIT',
    ['The MIT License (MIT)', 'Permission is hereby granted, free of charge'],
  ],
  [
    'MIT-0',
    ['The MIT License (MIT)', 'Permission is hereby granted, free of charge'],
  ],
  [
    'ISC',
    ['Permission to use, copy, modify, and/or distribute', 'ISC License'],
  ],
  [
    'BSD-2-Clause',
    ['Redistribution and use in source and binary forms, with or'],
  ],
  [
    'BSD-3-Clause',
    ['Redistribution and use in source and binary forms, with or'],
  ],
  [
    'Unlicense',
    ['Anyone is free to copy, modify, publish, use, compile, sell, or'],
  ],
  ['WTFPL', ['DO WHAT THE FUCK YOU WANT TO PUBLIC LICENSE']],
  ['CC-BY-3.0', ['Attribution 3.0', 'Creative Commons Attribution']],
  [
    'CC-BY-4.0',
    ['Attribution 4.0 International', 'Creative Commons Attribution'],
  ],
  ['CC0-1.0', ['CC0 1.0 Universal', 'Public Domain']],
  [
    'MPL-2.0',
    [
      'Mozilla Public License, version 2.0',
      'Mozilla Public License Version 2.0',
    ],
  ],
  [
    'EPL-2.0',
    ['Eclipse Public License - v 2.0', 'Eclipse Public License, Version 2.0'],
  ],
  [
    'BlueOak-1.0.0',
    [
      'This license gives everyone as much permission to work with\nthis software as possible, while protecting contributors\nfrom liability.',
      'Blue Oak Model License',
    ],
  ],
  ['0BSD', ['Zero-Clause BSD', 'Permission to use, copy, modify']],
  ['Zlib', ['zlib License', "This software is provided 'as-is'"]],
  [
    'Python-2.0',
    [
      'Python Software Foundation License',
      'PSF LICENSE AGREEMENT',
      'grants Licensee a nonexclusive, royalty-free, world-wide license',
    ],
  ],
  ['EUPL-1.1', ['European Union Public Licence', 'EUPL']],
  ['Artistic-2.0', ['Artistic License 2.0', 'The Artistic License']],
  ['Unicode-DFS-2016', ['Unicode, Inc. All rights reserved.']],
  ['LGPL-3.0', ['GNU Lesser General Public License', 'LGPL']],
]);

/**
 * Recursively extracts all license identifiers from an SPDX expression tree.
 */
export function extractLicenseIdentifiers(node: Info): string[] {
  // Simple license (just a string identifier)
  if ('license' in node) {
    return [node.license];
  }

  // Conjunction (AND) or Disjunction (OR)
  const licenses: string[] = [];
  if ('left' in node) {
    licenses.push(...extractLicenseIdentifiers(node.left));
  }
  if ('right' in node) {
    licenses.push(...extractLicenseIdentifiers(node.right));
  }
  return licenses;
}

/**
 * Validates if license text matches the declared license type(s).
 *
 * @param licenseText The license text content to validate
 * @param licenseType The declared SPDX license identifier or expression (e.g., "MIT", "MIT OR Apache-2.0")
 * @param packageName The package name
 * @param packageVersion The package version
 * @returns true if the license text is valid for the declared type
 * @throws Error if ALL declared license types are unknown (cannot validate)
 */
export function validateLicenseText(
  licenseText: string,
  licenseType: string,
  packageName: string,
  packageVersion: string
): boolean {
  if (!licenseText || licenseText === LICENSE_NOT_FOUND) {
    return false;
  }

  // Parse SPDX expression to extract individual license identifiers
  let licenseIdentifiers: string[];
  try {
    const parsed = spdxExpressionParse(licenseType);
    licenseIdentifiers = extractLicenseIdentifiers(parsed);
  } catch (error) {
    // If parsing fails, treat it as a single license identifier
    // Log unexpected errors (parsing errors are expected and can be ignored)
    const isParsingError =
      error instanceof Error && error.message.startsWith('Unexpected');
    if (!isParsingError) {
      console.warn(
        `Unexpected error while parsing license type "${licenseType}" for package "${packageName}@${packageVersion}": ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
    licenseIdentifiers = [licenseType];
  }

  // Separate licenses into known (have snippets) and unknown (no snippets)
  const knownLicenses = licenseIdentifiers.filter((id) =>
    LICENSE_SNIPPETS_MAP.has(id)
  );
  const unknownLicenses = licenseIdentifiers.filter(
    (id) => !LICENSE_SNIPPETS_MAP.has(id)
  );

  // If ALL licenses are unknown, throw an error (graceful fallback: only fail if we can't validate ANY)
  if (knownLicenses.length === 0) {
    const pkgInfo = `package "${packageName}@${packageVersion}"`;
    throw new Error(
      `Cannot validate license text for ${pkgInfo}: ` +
        `Unknown license type(s): ${unknownLicenses.join(', ')}. ` +
        `Please add validation snippets for these license types to LICENSE_SNIPPETS_MAP.`
    );
  }

  // Check if the text matches at least one of the KNOWN licenses
  return knownLicenses.some((license) => {
    const expectedSnippets = LICENSE_SNIPPETS_MAP.get(license);
    // This should never be undefined due to the check above, but TypeScript needs the safety check
    if (!expectedSnippets) {
      return false;
    }
    return expectedSnippets.some((snippet: string) =>
      licenseText.includes(snippet)
    );
  });
}
