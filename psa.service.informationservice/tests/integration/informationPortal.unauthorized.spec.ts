/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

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
 * The trust agency rejects our bearer token with HTTP 401. The service
 * translates the upstream 401 into a 503 with errorCode
 * `EXTERNAL_BACKEND_UNAUTHORIZED`.
 */
describe('GET /informationportal/consents — upstream 401', () => {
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

  it('responds 503 EXTERNAL_BACKEND_UNAUTHORIZED when the trust agency replies 401', async () => {
    nock(config.ths.baseUrl)
      .get(/^\/consent\/.+$/)
      .reply(StatusCodes.UNAUTHORIZED, { message: 'token expired' });

    const response = await chai
      .request(apiAddress)
      .get('/informationportal/consents')
      .set(probandHeader);

    expect(response).to.have.status(StatusCodes.SERVICE_UNAVAILABLE);
    expect(response.body).to.have.property(
      'errorCode',
      'EXTERNAL_BACKEND_UNAUTHORIZED'
    );
  });
});
