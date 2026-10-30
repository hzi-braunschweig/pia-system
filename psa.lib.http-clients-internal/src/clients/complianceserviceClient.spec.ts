/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import chai, { expect } from 'chai';
import chaiAsPromised from 'chai-as-promised';
import fetchMocker from 'fetch-mock';
import { StatusCodes } from 'http-status-codes';
import { createSandbox } from 'sinon';

import { HttpClient } from '../core/httpClient';
import {
  ComplianceserviceClient,
  SystemComplianceType,
} from './complianceserviceClient';

chai.use(chaiAsPromised);

const testSandbox = createSandbox();

describe('ComplianceserviceClient', () => {
  const fetchMock = fetchMocker.sandbox();

  let client: ComplianceserviceClient;

  beforeEach(() => {
    client = new ComplianceserviceClient('http://complianceservice:5000');
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    testSandbox.stub(HttpClient, 'fetch').callsFake(fetchMock);
    fetchMock.catch(StatusCodes.SERVICE_UNAVAILABLE);
  });

  afterEach(() => {
    testSandbox.restore();
    fetchMock.restore();
  });

  describe('hasAgreedToCompliance', () => {
    it('should call complianceservice to check whether one compliance has been agreed', async () => {
      // Arrange
      const pseudonym = 'TEST-1234';
      fetchMock.get(
        {
          url: 'express:/compliance/:study/agree/:pseudonym',
          query: { system: SystemComplianceType.LABRESULTS },
        },
        {
          status: StatusCodes.OK,
          body: true,
        }
      );

      const result = await client.hasAgreedToCompliance(
        pseudonym,
        'Teststudy',
        SystemComplianceType.LABRESULTS
      );

      // Assert
      expect(
        fetchMock.called('express:/compliance/:study/agree/:pseudonym', {
          method: 'GET',
          query: { system: SystemComplianceType.LABRESULTS },
        })
      ).to.be.true;
      expect(result).to.be.true;
    });

    it('should call complianceservice to check whether multiple compliances have been agreed', async () => {
      // Arrange
      const pseudonym = 'TEST-1234';
      fetchMock.get(
        {
          url: 'express:/compliance/:study/agree/:pseudonym',
          query: {
            'system[]': [
              SystemComplianceType.LABRESULTS,
              SystemComplianceType.SAMPLES,
            ],
          },
        },
        {
          status: StatusCodes.OK,
          body: true,
        }
      );

      const result = await client.hasAgreedToCompliance(
        pseudonym,
        'Teststudy',
        [SystemComplianceType.LABRESULTS, SystemComplianceType.SAMPLES]
      );

      // Assert
      expect(
        fetchMock.called('express:/compliance/:study/agree/:pseudonym', {
          method: 'GET',
          query: {
            'system[]': [
              SystemComplianceType.LABRESULTS,
              SystemComplianceType.SAMPLES,
            ],
          },
        })
      ).to.be.true;
      expect(result).to.be.true;
    });
  });
});
