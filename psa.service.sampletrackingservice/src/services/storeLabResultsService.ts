/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { LabResult } from '../models/LabResult';
import { getConnection, Repository } from 'typeorm';
import {
  LabResult as LabResultEntity,
  LabResultStatus,
} from '../entities/labResult';
import { LabObservation as LabObservationEntity } from '../entities/labObservation';

export type ImportSuccess =
  | undefined
  | 'imported_for_existing_sample'
  | 'existing_sample_already_had_labresult'
  | 'imported_for_new_unassigned_sample'
  | 'unassigned_sample_already_had_labresult';

export class StoreLabResultsService {
  private static readonly TAG = 'LAB RESULT IMPORT - LABRESULT STORER:';

  public static async store(labResult: LabResult): Promise<ImportSuccess> {
    if (!labResult.id) {
      console.log(
        StoreLabResultsService.TAG,
        'The lab result has no sample ID'
      );
      return undefined;
    }
    labResult.id = labResult.id.toUpperCase();
    for (const obs of labResult.lab_observations ?? []) {
      obs.lab_result_id = labResult.id;
    }

    const connection = getConnection();
    return await connection.manager
      .transaction<ImportSuccess>(async (manager): Promise<ImportSuccess> => {
        const labResultRepository = manager.getRepository(LabResultEntity);
        const labObservationRepository =
          manager.getRepository(LabObservationEntity);

        const oldResult = await labResultRepository.findOne({
          where: {
            id: labResult.id,
          },
          relations: {
            labObservations: true,
          },
        });

        if (oldResult) {
          if (oldResult.status === 'analyzed') {
            console.log(
              StoreLabResultsService.TAG,
              'Sample',
              labResult.id,
              'is already analyzed. Skip import'
            );
            if (oldResult.pseudonym) {
              return 'existing_sample_already_had_labresult';
            } else {
              return 'unassigned_sample_already_had_labresult';
            }
          }

          await labResultRepository.update(
            { id: labResult.id },
            {
              orderId: labResult.order_id,
              status: LabResultStatus.Analyzed,
              performingDoctor: labResult.performing_doctor,
            }
          );
          await StoreLabResultsService.storeObservations(
            labResult,
            labObservationRepository
          );

          console.log(
            StoreLabResultsService.TAG,
            'Stored lab result for sample with ID:',
            labResult.id
          );
          return 'imported_for_existing_sample';
        } else {
          // New lab result that was not assigned to a proband before, should be imported as well
          await labResultRepository.insert({
            id: labResult.id,
            pseudonym: undefined,
            orderId: labResult.order_id,
            status: LabResultStatus.Analyzed,
            newSamplesSent: false,
            performingDoctor: labResult.performing_doctor,
          });

          await StoreLabResultsService.storeObservations(
            labResult,
            labObservationRepository
          );
          console.log(
            StoreLabResultsService.TAG,
            'Stored lab result for NON EXISTING sample with ID:',
            labResult.id
          );
          return 'imported_for_new_unassigned_sample';
        }
      })
      .catch((e) => {
        console.log(
          StoreLabResultsService.TAG,
          'Error while storing lab result with id:',
          labResult.id,
          e
        );

        return undefined;
      });
  }

  private static async storeObservations(
    this: void,
    labResult: LabResult,
    labObservationRepository: Repository<LabObservationEntity>
  ): Promise<void> {
    if (labResult.lab_observations) {
      await labObservationRepository.upsert(
        labResult.lab_observations.map((observation) => {
          return {
            labResult: () => labResult.id,
            nameId: observation.name_id,
            name: observation.name,
            resultValue: observation.result_value,
            comment: observation.comment,
            dateOfAnalysis: observation.date_of_analysis,
            dateOfDelivery: observation.date_of_delivery,
            dateOfAnnouncement: observation.date_of_announcement,
            labName: observation.lab_name,
            material: observation.material,
            resultString: observation.result_string,
            unit: observation.unit,
            otherUnit: observation.other_unit,
            kitName: observation.kit_name,
          };
        }),
        ['labResult', 'name', 'dateOfAnalysis', 'labName']
      );
    }
  }
}
