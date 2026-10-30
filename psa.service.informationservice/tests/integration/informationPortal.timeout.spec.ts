/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable @typescript-eslint/no-magic-numbers */

import { AuthServerMock } from '@pia/lib-service-core';
import chai, { expect } from 'chai';
import chaiHttp from 'chai-http';
import { StatusCodes } from 'http-status-codes';
import nock from 'nock';
import * as sinon from 'sinon';
import { UserserviceClient } from '@pia-system/lib-http-clients-internal';
import { config } from '../../src/config';
import { Server } from '../../src/server';
import { apiAddress, probandHeader } from './informationPortal.testHelpers';

chai.use(chaiHttp);

/**
 * The trust agency backend is unreachable. The service translates the timeout
 * / connection error into a 503 response with errorCode
 * `EXTERNAL_BACKEND_UNAVAILABLE`.
 */
describe('GET /informationportal/consents — upstream timeout', () => {
  const testSandbox = sinon.createSandbox();

  before(async () => {
    await Server.init();
  });

  after(async () => {
    await Server.stop();
  });

  beforeEach(() => {
    AuthServerMock.probandRealm().returnValid();
    AuthServerMock.adminRealm().returnValid();
    testSandbox
      .stub(UserserviceClient.prototype, 'isInformationPortalEnabled')
      .resolves(true);
  });

  afterEach(() => {
    AuthServerMock.cleanAll();
    nock.cleanAll();
    testSandbox.restore();
  });

  it('responds 503 EXTERNAL_BACKEND_UNAVAILABLE when the upstream call times out', async () => {
    nock(config.ths.baseUrl)
      .get(/^\/consent\/.+$/)
      .delayConnection(config.ths.timeoutMs * 4)
      .reply(StatusCodes.OK, { aggregatedModules: [] });

    const response = await chai
      .request(apiAddress)
      .get('/informationportal/consents')
      .set(probandHeader);

    expect(response).to.have.status(StatusCodes.SERVICE_UNAVAILABLE);
    expect(response.body).to.have.property(
      'errorCode',
      'EXTERNAL_BACKEND_UNAVAILABLE'
    );
  });

  it('responds 503 EXTERNAL_BACKEND_UNAVAILABLE on a refused connection', async () => {
    nock(config.ths.baseUrl)
      .get(/^\/consent\/.+$/)
      .replyWithError({ code: 'ECONNREFUSED', message: 'connection refused' });

    const response = await chai
      .request(apiAddress)
      .get('/informationportal/consents')
      .set(probandHeader);

    expect(response).to.have.status(StatusCodes.SERVICE_UNAVAILABLE);
    expect(response.body).to.have.property(
      'errorCode',
      'EXTERNAL_BACKEND_UNAVAILABLE'
    );
  });
});
