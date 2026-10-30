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
 * The trust agency backend responds with an empty `aggregatedModules` array.
 * That is a valid state and must surface to the participant as a regular 200
 * response with an empty list, not as an error.
 */
describe('GET /informationportal/consents — empty aggregatedModules', () => {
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

  it('returns 200 with an empty array when the trust agency reports no consents', async () => {
    nock(config.ths.baseUrl)
      .get(/^\/consent\/.+$/)
      .reply(StatusCodes.OK, { aggregatedModules: [] });

    const response = await chai
      .request(apiAddress)
      .get('/informationportal/consents')
      .set(probandHeader);

    expect(response).to.have.status(StatusCodes.OK);
    expect(response.body).to.deep.equal({ aggregatedModules: [] });
  });
});
