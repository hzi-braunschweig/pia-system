/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/* eslint-disable @typescript-eslint/no-magic-numbers */
import chai, { expect } from 'chai';
import chaiHttp from 'chai-http';
import { StatusCodes } from 'http-status-codes';
import { getRepository } from 'typeorm';

import { AuthServerMock, AuthTokenMockBuilder } from '@pia/lib-service-core';
import { Server } from '../../src/server';
import { config } from '../../src/config';

import { cleanup, setup } from './laboratoryResult.spec.data/setup.helper';
import {
  LabResult,
  LabResultStatus,
  StudyStatus,
} from '../../src/entities/labResult';
import { LabResult as LabResultDto } from '../../src/controllers/public/dtos/labResult';
import { LabObservation as LabObservationDto } from '../../src/controllers/public/dtos/labObservation';
import { LabObservation } from '../../src/entities/labObservation';

chai.use(chaiHttp);

const apiAddress = `http://localhost:${config.public.port}`;

function normalizeLabResult(labResult: LabResult | null): LabResult | null {
  if (!labResult) {
    return labResult;
  }
  return {
    ...labResult,
    labObservations: (labResult.labObservations ?? [])
      .map((observation) => {
        return {
          ...observation,
          id: -1,
        };
      })
      .sort((a, b) => a.nameId - b.nameId),
  };
}

function dtoToEntity(sampleId: string, labResult: LabResultDto): LabResult {
  return {
    id: sampleId,
    dateOfSampling: null,
    dummyId: null,
    newSamplesSent: false,
    orderId: labResult.order_id ?? null,
    pseudonym: null,
    remark: null,
    status: LabResultStatus.Analyzed,
    studyStatus: StudyStatus.Active, // db default

    performingDoctor: labResult.performing_doctor ?? null,
    labObservations: labResult.lab_observations.map((observation) => {
      return {
        id: -1,
        nameId: observation.name_id,
        name: observation.name ?? null,
        resultValue: observation.result_value ?? null,
        comment: observation.comment ?? null,
        dateOfAnalysis: observation.date_of_analysis
          ? new Date(observation.date_of_analysis)
          : null,
        dateOfDelivery: observation.date_of_delivery
          ? new Date(observation.date_of_delivery)
          : null,
        dateOfAnnouncement: observation.date_of_announcement
          ? new Date(observation.date_of_announcement)
          : null,
        labName: observation.lab_name ?? null,
        material: observation.material ?? null,
        resultString: observation.result_string ?? null,
        unit: observation.unit ?? null,
        otherUnit: observation.other_unit ?? null,
        kitName: observation.kit_name ?? null,
      };
    }),
  };
}

async function storeLabResult(labResult: LabResult): Promise<void> {
  await getRepository(LabResult).insert({
    ...labResult,
    status: LabResultStatus.New,
    labObservations: [],
  });
  if (labResult.labObservations) {
    await getRepository(LabObservation).insert(
      labResult.labObservations.map((observation) => {
        return { ...observation, id: undefined, labResult: () => labResult.id };
      })
    );
  }
}

describe('/public/studies/{studyName}/sample', function () {
  before(async () => {
    await Server.init();
  });

  after(async () => {
    await Server.stop();
  });

  beforeEach(async () => {
    await setup();

    await getRepository(LabResult).deleteAll();
    AuthServerMock.adminRealm().returnValid();
  });

  afterEach(async () => {
    await cleanup();

    AuthServerMock.cleanAll();
  });

  const sampleId1 = '11111';
  const sampleId2 = '11112';
  const sampleId3 = '11113';
  const sampleId4 = '11114';

  const minSample: LabResultDto = {
    order_id: 0,
    performing_doctor: 'Sample Doctor',
    lab_observations: [],
  };

  const authHeader = AuthTokenMockBuilder.createAuthHeader({
    roles: ['public-api-mdat-lab'],
    username: '',
    studies: ['ApiTestStudie1'],
  });

  describe('POST public/studies/{studyName}/sample/{sampleId}', function () {
    it('should fail for unauthorized access', async function () {
      const result = await chai
        .request(apiAddress)
        .post(`/public/studies/ApiTestStudie1/sample/${sampleId1}/result`)
        .send(minSample);

      expect(result).to.have.status(StatusCodes.UNAUTHORIZED);
    });

    it('should fail for no access to study', async function () {
      const result = await chai
        .request(apiAddress)
        .post(
          `/public/studies/ApiTestStudieNotExisting/sample/${sampleId1}/result`
        )
        .set(authHeader)
        .send(minSample);

      expect(result).to.have.status(StatusCodes.FORBIDDEN);
    });

    it('should save the posted lab result', async function () {
      const sample: LabResultDto = {
        order_id: 0,
        performing_doctor: 'Sample Doctor',
        lab_observations: [
          {
            name_id: 0,
            name: 'Observation 1 Name',
            result_value: 'Observation 1 Result Value',
            comment: 'Observation 1 Comment',
            date_of_analysis: '2025-11-27T13:01:52.572Z',
            date_of_delivery: '2025-11-27T13:01:52.572Z',
            date_of_announcement: '2025-11-27T13:01:52.572Z',
            lab_name: 'Observation 1 Lab Name',
            material: 'Observation 1 Material',
            result_string: 'Observation 1 Result String',
            unit: 'Observation 1 Unit',
            other_unit: 'Observation 1 Other Unit',
            kit_name: 'Observation 1 Kit Name',
          },
          {
            name_id: 1,
            name: 'Observation 2 Name',
            result_value: 'Observation 2 Result Value',
            comment: 'Observation 2 Comment',
            date_of_analysis: '2025-12-27T13:01:52.572Z',
            date_of_delivery: '2025-12-27T13:01:52.572Z',
            date_of_announcement: '2025-12-27T13:01:52.572Z',
            lab_name: 'Observation 2 Lab Name',
            material: 'Observation 2 Material',
            result_string: 'Observation 2 Result String',
            unit: 'Observation 2 Unit',
            other_unit: 'Observation 2 Other Unit',
            kit_name: 'Observation 2 Kit Name',
          },
        ],
      };

      const result = await chai
        .request(apiAddress)
        .post(`/public/studies/ApiTestStudie1/sample/${sampleId1}/result`)
        .set(authHeader)
        .send(sample);

      expect(result).to.have.status(StatusCodes.NO_CONTENT);

      expect(
        normalizeLabResult(
          await getRepository(LabResult).findOne({
            where: {
              id: sampleId1,
            },
            relations: {
              labObservations: true,
            },
          })
        )
      ).to.deep.equal(normalizeLabResult(dtoToEntity(sampleId1, sample)));
    });

    it('should save the posted lab result empty dates', async function () {
      const sample2: LabResultDto = {
        order_id: 0,
        performing_doctor: 'Sample Doctor',
        lab_observations: [
          {
            name_id: 0,
            name: 'Observation 1 Name',
            result_value: 'Observation 1 Result Value',
            comment: 'Observation 1 Comment',
            lab_name: 'Observation 1 Lab Name',
            material: 'Observation 1 Material',
            result_string: 'Observation 1 Result String',
            unit: 'Observation 1 Unit',
            other_unit: 'Observation 1 Other Unit',
            kit_name: 'Observation 1 Kit Name',
          },
          {
            name_id: 1,
            name: 'Observation 2 Name',
            result_value: 'Observation 2 Result Value',
            comment: 'Observation 2 Comment',
            lab_name: 'Observation 2 Lab Name',
            material: 'Observation 2 Material',
            result_string: 'Observation 2 Result String',
            unit: 'Observation 2 Unit',
            other_unit: 'Observation 2 Other Unit',
            kit_name: 'Observation 2 Kit Name',
          },
        ],
      };

      const result = await chai
        .request(apiAddress)
        .post(`/public/studies/ApiTestStudie1/sample/${sampleId2}/result`)
        .set(authHeader)
        .send(sample2);

      expect(result).to.have.status(StatusCodes.NO_CONTENT);
      expect(
        normalizeLabResult(
          await getRepository(LabResult).findOne({
            where: {
              id: sampleId2,
            },
            relations: {
              labObservations: true,
            },
          })
        )
      ).to.deep.equal(normalizeLabResult(dtoToEntity(sampleId2, sample2)));
    });

    it('should add observations to lab results', async function () {
      const observation1: LabObservationDto = {
        name_id: 1,
      };
      const observation2: LabObservationDto = {
        name_id: 2,
      };

      const sample1: LabResultDto = {
        lab_observations: [observation1],
      };
      const sample2: LabResultDto = {
        lab_observations: [observation2],
      };

      await storeLabResult(dtoToEntity(sampleId3, sample1));

      expect(
        await chai
          .request(apiAddress)
          .post(`/public/studies/ApiTestStudie1/sample/${sampleId3}/result`)
          .set(authHeader)
          .send(sample2)
      ).to.have.status(StatusCodes.NO_CONTENT);

      expect(
        normalizeLabResult(
          await getRepository(LabResult).findOne({
            where: {
              id: sampleId3,
            },
            relations: {
              labObservations: true,
            },
          })
        )
      ).to.deep.equal(
        normalizeLabResult(
          dtoToEntity(sampleId3, {
            lab_observations: [observation1, observation2],
          })
        )
      );
    });

    it('should update observations', async function () {
      const observation1: LabObservationDto = {
        name_id: 1,
        name: '1',
        comment: 'old-comment',
        result_string: 'old-result-string',
        result_value: 'old-result-value',
        date_of_analysis: '2025-12-27T13:01:52.572Z',
        lab_name: 'test',
      };
      const observation2: LabObservationDto = {
        name_id: 2,
        name: '2',
      };

      const observation1New: LabObservationDto = {
        name_id: 1,
        name: '1',
        comment: 'new-comment',
        result_string: 'new-result-string',
        result_value: 'new-result-value',
        date_of_analysis: '2025-12-27T13:01:52.572Z',
        lab_name: 'test',
      };

      const sample1: LabResultDto = {
        lab_observations: [observation1, observation2],
      };
      const sample2: LabResultDto = {
        lab_observations: [observation1New],
      };

      await storeLabResult(dtoToEntity(sampleId4, sample1));

      expect(
        await chai
          .request(apiAddress)
          .post(`/public/studies/ApiTestStudie1/sample/${sampleId4}/result`)
          .set(authHeader)
          .send(sample2)
      ).to.have.status(StatusCodes.NO_CONTENT);

      expect(
        normalizeLabResult(
          await getRepository(LabResult).findOne({
            where: {
              id: sampleId4,
            },
            relations: {
              labObservations: true,
            },
          })
        )
      ).to.deep.equal(
        normalizeLabResult(
          dtoToEntity(sampleId4, {
            lab_observations: [observation1New, observation2],
          })
        )
      );
    });
  });
});
