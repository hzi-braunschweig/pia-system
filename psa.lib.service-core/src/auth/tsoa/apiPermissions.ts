/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

export type ApiPermission = 'MDAT_LAB' | 'MDAT' | 'IDAT' | 'METADATA';
export type ApiRole =
  | 'public-api-mdat-lab'
  | 'public-api-mdat'
  | 'public-api-idat'
  | 'public-api-metadata';

export const API_PERMISSION_ROLE_MAP: Record<ApiPermission, ApiRole> = {
  MDAT_LAB: 'public-api-mdat-lab',
  MDAT: 'public-api-mdat',
  IDAT: 'public-api-idat',
  METADATA: 'public-api-metadata',
} as const;

export const API_PERMISSIONS = Object.keys(
  API_PERMISSION_ROLE_MAP
) as ApiPermission[];
