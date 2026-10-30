/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import chai, { expect } from 'chai';
import sinonChai from 'sinon-chai';
import sinon from 'sinon';
import { LockAnalyzer } from './lockAnalyzer';
import { promisify } from 'node:util';

chai.use(sinonChai);

describe('LockAnalyzer', () => {
  const testSandbox = sinon.createSandbox();

  beforeEach(() => {
    testSandbox.stub(console, 'log').callsFake(() => {
      // nothing to do
    });
  });

  afterEach(() => {
    testSandbox.restore();
  });

  it('should log nothing when the monitored code is fast', async () => {
    await LockAnalyzer.run(async () => {
      // nothing to do
    }, 'test');

    expect(console.log).to.have.been.callCount(0);
  });

  it('should rethrow errors', async () => {
    await expect(
      LockAnalyzer.run(() => {
        throw new Error();
      }, 'test')
    ).to.be.rejected;

    expect(console.log).to.have.been.callCount(0);
  });

  it('should log when the monitored code is too slow', async () => {
    const clock = testSandbox.useFakeTimers();
    const sleep = promisify(setTimeout);

    const thresholdMs = 10000;
    const delay = thresholdMs + 1;

    const run = LockAnalyzer.run(
      async () => {
        await sleep(delay);
      },
      'test',
      thresholdMs
    );
    await clock.tickAsync(delay);
    await run;

    const expectedCallCount = 2;
    expect(console.log).to.have.been.callCount(expectedCallCount);
  });

  it('should log multiple times when the monitored code is too slow', async () => {
    const clock = testSandbox.useFakeTimers();
    const sleep = promisify(setTimeout);

    const intervals = 3;
    const thresholdMs = 10000;
    const delay = intervals * thresholdMs + 1;

    const run = LockAnalyzer.run(
      async () => {
        await sleep(delay);
      },
      'test',
      thresholdMs
    );
    await clock.tickAsync(delay);
    await run;

    const expectedCallCount = 3;
    expect(console.log).to.have.been.callCount(expectedCallCount);
  });

  it('should use a maximum backoff', async () => {
    const clock = testSandbox.useFakeTimers();
    const sleep = promisify(setTimeout);

    const intervals = 3;
    const thresholdMs = 10000;
    const delay = intervals * thresholdMs + 1;

    const run = LockAnalyzer.run(
      async () => {
        await sleep(delay);
      },
      'test',
      thresholdMs
    );
    await clock.tickAsync(delay);
    await run;

    const expectedCallCount = 3;
    expect(console.log).to.have.been.callCount(expectedCallCount);
  });
});
