/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

const DEFAULT_THRESHOLD_MS = 10000;
const DEFAULT_BACKOFF_EXPONENT = 2;
const DEFAULT_MAX_BACKOFF_MS = 600000;

export class LockAnalyzer {
  public static async run<T>(
    method: () => Promise<T>,
    context: string,
    thresholdMs: number = DEFAULT_THRESHOLD_MS,
    backoffExponent: number = DEFAULT_BACKOFF_EXPONENT,
    maxBackoffMs: number = DEFAULT_MAX_BACKOFF_MS
  ): Promise<T> {
    const start = Date.now();
    let currentThresholdMs = thresholdMs;

    let timer: NodeJS.Timeout;
    const timerCallback: () => void = () => {
      const elapsed = Date.now() - start;
      console.log(`LockAnalyzer[${context}]: still running after ${elapsed}ms`);
      currentThresholdMs *= backoffExponent;
      if (currentThresholdMs > maxBackoffMs) {
        currentThresholdMs = maxBackoffMs;
      }
      timer = setTimeout(timerCallback, currentThresholdMs);
    };
    timer = setTimeout(timerCallback, currentThresholdMs);

    try {
      return await method();
    } finally {
      const elapsed = Date.now() - start;
      if (elapsed > thresholdMs) {
        console.log(`LockAnalyzer[${context}]: finished after ${elapsed}ms`);
      }
      clearTimeout(timer);
    }
  }
}
