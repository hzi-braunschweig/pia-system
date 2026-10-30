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
import {
  apiAddress,
  forscherHeader,
  probandHeader,
} from './informationPortal.testHelpers';

chai.use(chaiHttp);

/**
 * The participant's study has not opted into the information portal. The
 * consents endpoint must respond 403 *and* the THS backend must not be
 * contacted at all.
 */
describe('GET /informationportal/consents — portal disabled for study', () => {
  const testSandbox = sinon.createSandbox();
  let thsInterceptor: nock.Scope;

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
      .resolves(false);

    // Spy: if the THS endpoint is hit while the portal is disabled, the
    // call shows up in `pendingMocks()` below and the assertion fails.
    thsInterceptor = nock(config.ths.baseUrl)
      .get(/^\/consent\/.+$/)
      .reply(StatusCodes.OK, { aggregatedModules: [] });
  });

  afterEach(() => {
    AuthServerMock.cleanAll();
    nock.cleanAll();
    testSandbox.restore();
  });

  it('returns 403 without contacting the trust agency backend', async () => {
    const response = await chai
      .request(apiAddress)
      .get('/informationportal/consents')
      .set(probandHeader);

    expect(response).to.have.status(StatusCodes.FORBIDDEN);
    expect(
      thsInterceptor.isDone(),
      'THS backend must not have been called when portal is disabled'
    ).to.be.false;
  });

  it('rejects Forscher tokens with 403 even if the study had the portal enabled', async () => {
    const response = await chai
      .request(apiAddress)
      .get('/informationportal/consents')
      .set(forscherHeader);

    expect(response).to.have.status(StatusCodes.FORBIDDEN);
  });
});
