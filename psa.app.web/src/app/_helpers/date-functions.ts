/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

function padTwoDigits(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function dateToTimeString(d: Date | null): string | null {
  if (!d) return null;
  return `${padTwoDigits(d.getHours())}:${padTwoDigits(d.getMinutes())}`;
}

export function timeStringToDate(value: string | null): Date | null {
  if (!value) return null;
  const [h, m] = value.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  const d = new Date(1970, 0, 1, h, m, 0, 0);
  return d;
}
