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
  PROBAND_PSEUDONYM,
  apiAddress,
  probandHeader,
} from './informationPortal.testHelpers';

chai.use(chaiHttp);

/**
 * Happy path: the participant's study has the information portal enabled,
 * the THS backend is reachable and returns the example payload. The service
 * must return that payload 1:1.
 */
describe('GET /informationportal/consents — happy path', () => {
  const testSandbox = sinon.createSandbox();

  const exampleResponse = {
    aggregatedModules: [
      {
        domainName: 'nako.general',
        consentTemplateName: 'EW_GENERAL_SE',
        consentTemplateTitle: 'Hauptuntersuchung der Zweituntersuchung',
        modules: [
          {
            moduleName: 'M2_SE',
            moduleShortText: 'Basismessungen',
            description:
              'Untersuchung kognitiver Funktionen mittels standardisierter Tests sowie Erhebung von Blutdruck, Körpermaßen und weiteren Basisparametern.',
            orderNumber: 1,
            consentDate: 1718959007289,
            consented: true,
          },
        ],
      },
      {
        domainName: 'nako.mrt',
        consentTemplateName: 'EW_MRT_SE',
        consentTemplateTitle: 'MRT-Untersuchung der Zweituntersuchung',
        modules: [
          {
            moduleName: 'mrt_2_4_SE',
            moduleShortText: 'Datenschutzrechtliche Einwilligung MRT-Daten',
            description:
              'Einwilligung zur Speicherung und Verarbeitung der im Rahmen der MRT-Untersuchung erhobenen Bilddaten und abgeleiteten Messwerte.',
            orderNumber: 2,
            consentDate: 1715776970191,
            consented: false,
          },
        ],
      },
    ],
  };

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

  it('forwards the documented example payload 1:1 to the participant', async () => {
    const upstream = nock(config.ths.baseUrl)
      .get(new RegExp(`^/consent/.+$`))
      .matchHeader('authorization', `Bearer ${config.ths.bearerToken}`)
      .reply(StatusCodes.OK, exampleResponse);

    const response = await chai
      .request(apiAddress)
      .get('/informationportal/consents')
      .set(probandHeader);

    expect(response).to.have.status(StatusCodes.OK);
    expect(response.body).to.deep.equal(exampleResponse);
    expect(upstream.isDone(), 'THS backend must have been called exactly once')
      .to.be.true;
  });

  it('calls the THS backend with the authenticated pseudonym from the JWT', async () => {
    let observedPseudonym: string | undefined;
    nock(config.ths.baseUrl)
      .get(/^\/consent\/.+$/)
      .reply(function (uri) {
        observedPseudonym = uri.replace('/consent/', '');
        return [StatusCodes.OK, exampleResponse];
      });

    await chai
      .request(apiAddress)
      .get('/informationportal/consents')
      .set(probandHeader);

    expect(observedPseudonym).to.equal(PROBAND_PSEUDONYM);
  });
});
