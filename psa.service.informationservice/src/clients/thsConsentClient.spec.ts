/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable @typescript-eslint/no-magic-numbers */

import { expect } from 'chai';
import nock from 'nock';
import * as sinon from 'sinon';
import { config } from '../config';
import { ThsConsentClient } from './thsConsentClient';
import {
  ExternalBackendUnauthorizedError,
  ExternalBackendUnavailableError,
} from '../errors';

describe('ThsConsentClient', () => {
  const client = new ThsConsentClient();
  const sandbox = sinon.createSandbox();

  before(() => {
    // The unit test runner uses IGNORE_MISSING_CONFIG=1, so explicitly pin
    // the THS configuration the test will assert against.
    config.ths.baseUrl = 'http://thsmock.test';
    config.ths.bearerToken = 'unit-test-token';
    config.ths.timeoutMs = 500;
  });

  afterEach(() => {
    nock.cleanAll();
    sandbox.restore();
  });

  it('returns the parsed payload when the upstream replies 200', async () => {
    const payload = { aggregatedModules: [] };
    nock(config.ths.baseUrl)
      .get('/consent/test-1')
      .matchHeader('authorization', `Bearer ${config.ths.bearerToken}`)
      .reply(200, payload);

    const result = await client.fetchConsent('test-1');
    expect(result).to.deep.equal(payload);
  });

  it('throws ExternalBackendUnauthorizedError on upstream 401', async () => {
    nock(config.ths.baseUrl).get('/consent/test-1').reply(401);

    let caught: unknown;
    try {
      await client.fetchConsent('test-1');
    } catch (err) {
      caught = err;
    }
    expect(caught).to.be.instanceOf(ExternalBackendUnauthorizedError);
  });

  it('throws ExternalBackendUnavailableError on upstream 500', async () => {
    nock(config.ths.baseUrl).get('/consent/test-1').reply(500);

    let caught: unknown;
    try {
      await client.fetchConsent('test-1');
    } catch (err) {
      caught = err;
    }
    expect(caught).to.be.instanceOf(ExternalBackendUnavailableError);
  });

  it('throws ExternalBackendUnavailableError on connection error', async () => {
    nock(config.ths.baseUrl)
      .get('/consent/test-1')
      .replyWithError({ code: 'ECONNREFUSED', message: 'refused' });

    let caught: unknown;
    try {
      await client.fetchConsent('test-1');
    } catch (err) {
      caught = err;
    }
    expect(caught).to.be.instanceOf(ExternalBackendUnavailableError);
  });

  it('returns a fully populated payload that matches the schema', async () => {
    const payload = {
      aggregatedModules: [
        {
          domainName: 'nako.general',
          consentTemplateName: 'EW_GENERAL_SE',
          consentTemplateTitle: 'Hauptuntersuchung',
          modules: [
            {
              moduleName: 'M2_SE',
              moduleShortText: 'Basismessungen',
              description: 'Untersuchung kognitiver Funktionen.',
              orderNumber: 1,
              consentDate: 1718959007289,
              consented: true,
            },
          ],
        },
      ],
    };
    nock(config.ths.baseUrl).get('/consent/test-1').reply(200, payload);

    const result = await client.fetchConsent('test-1');
    expect(result).to.deep.equal(payload);
  });

  it('strips unknown fields from the validated payload', async () => {
    nock(config.ths.baseUrl).get('/consent/test-1').reply(200, {
      aggregatedModules: [],
      unexpectedExtra: 'should-be-removed',
    });

    const result = await client.fetchConsent('test-1');
    expect(result).to.deep.equal({ aggregatedModules: [] });
  });

  it('throws ExternalBackendUnavailableError and logs the offending field when the payload violates the schema', async () => {
    const errorLog = sandbox.stub(console, 'error');
    nock(config.ths.baseUrl)
      .get('/consent/test-1')
      .reply(200, {
        aggregatedModules: [
          {
            domainName: 'nako.general',
            consentTemplateName: 'EW_GENERAL_SE',
            consentTemplateTitle: 'Hauptuntersuchung',
            modules: [
              {
                // moduleName missing -> schema violation
                moduleShortText: 'Basismessungen',
                description: 'Untersuchung kognitiver Funktionen.',
                orderNumber: 1,
                consentDate: 1718959007289,
                consented: true,
              },
            ],
          },
        ],
      });

    let caught: unknown;
    try {
      await client.fetchConsent('test-1');
    } catch (err) {
      caught = err;
    }
    expect(caught).to.be.instanceOf(ExternalBackendUnavailableError);
    expect(errorLog.calledOnce).to.be.true;
    expect(errorLog.firstCall.args[0]).to.contain('moduleName');
  });

  it('throws ExternalBackendUnavailableError on malformed JSON', async () => {
    nock(config.ths.baseUrl)
      .get('/consent/test-1')
      .reply(200, 'not-json', { 'Content-Type': 'application/json' });

    let caught: unknown;
    try {
      await client.fetchConsent('test-1');
    } catch (err) {
      caught = err;
    }
    expect(caught).to.be.instanceOf(ExternalBackendUnavailableError);
  });

  it('url-encodes the pseudonym in the request path', async () => {
    const scope = nock(config.ths.baseUrl)
      .get('/consent/with%20space')
      .reply(200, { aggregatedModules: [] });

    await client.fetchConsent('with space');
    expect(scope.isDone()).to.be.true;
  });
});
