/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { AuthServerMock } from '@pia/lib-service-core';
import chai, { expect } from 'chai';
import chaiHttp from 'chai-http';
import { StatusCodes } from 'http-status-codes';
import * as sinon from 'sinon';
import { Server } from '../../src/server';
import { ConsentService } from '../../src/services/consentService';
import {
  PROBAND_STUDY,
  apiAddress,
  forscherHeader,
  probandHeader,
} from './informationPortal.testHelpers';

chai.use(chaiHttp);

describe('GET /informationportal/visibility', () => {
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
  });

  afterEach(() => {
    AuthServerMock.cleanAll();
    testSandbox.restore();
  });

  it('should return { visible: true } when the study has the information portal enabled', async () => {
    testSandbox
      .stub(ConsentService.prototype, 'isPortalVisible')
      .resolves(true);

    const response = await chai
      .request(apiAddress)
      .get('/informationportal/visibility')
      .set(probandHeader);

    expect(response).to.have.status(StatusCodes.OK);
    expect(response.body).to.deep.equal({ visible: true });
  });

  it('should return { visible: false } when the study has the information portal disabled', async () => {
    testSandbox
      .stub(ConsentService.prototype, 'isPortalVisible')
      .resolves(false);

    const response = await chai
      .request(apiAddress)
      .get('/informationportal/visibility')
      .set(probandHeader);

    expect(response).to.have.status(StatusCodes.OK);
    expect(response.body).to.deep.equal({ visible: false });
  });

  it('should return 401 when no auth token is provided', async () => {
    AuthServerMock.cleanAll();

    const response = await chai
      .request(apiAddress)
      .get('/informationportal/visibility');

    expect(response).to.have.status(StatusCodes.UNAUTHORIZED);
  });

  it('should return 403 when the caller is a Forscher rather than a Proband', async () => {
    const response = await chai
      .request(apiAddress)
      .get('/informationportal/visibility')
      .set(forscherHeader);

    expect(response).to.have.status(StatusCodes.FORBIDDEN);
  });

  it('should pass the study from the authenticated token to the consent service', async () => {
    const stub = testSandbox
      .stub(ConsentService.prototype, 'isPortalVisible')
      .resolves(true);

    await chai
      .request(apiAddress)
      .get('/informationportal/visibility')
      .set(probandHeader);

    expect(stub.calledOnce, 'isPortalVisible should be called exactly once').to
      .be.true;
    // The study is taken from the validated JWT, not from a path parameter or
    // query string.
    const [studyArg] = stub.firstCall.args;
    expect(studyArg).to.equal(PROBAND_STUDY);
  });
});
