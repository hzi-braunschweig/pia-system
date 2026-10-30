/*
 * SPDX-FileCopyrightText: 2024 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { Pseudonym } from '@pia/lib-publicapi';
import { Repository } from 'typeorm';
import { LabResult, StudyStatus } from '../entities/labResult';
import {
  LabResultDeleted,
  LabResultDummyIdDoesNotMatch,
  LabResultNotFound,
} from '../errors';
import { SampleId } from '../models/customTypes';

export class CustomLabResultRepository {
  public constructor(private readonly repository: Repository<LabResult>) {}

  public async save(labResult: LabResult): Promise<LabResult> {
    return await this.repository.save(labResult);
  }

  public async findOneForParticipant(
    id: SampleId,
    pseudonym: Pseudonym,
    dummyId?: SampleId
  ): Promise<LabResult> {
    const labResult = await this.repository.findOne({
      where: { id, pseudonym },
    });

    if (!labResult) {
      throw new LabResultNotFound('Lab result does not exist');
    }

    if (!this.doesLabResultExist(labResult)) {
      throw new LabResultDeleted('Lab result is deleted');
    }

    if (dummyId && !this.isDummyIdValid(labResult, dummyId)) {
      throw new LabResultDummyIdDoesNotMatch(
        'Lab result dummy ID does not match'
      );
    }

    return labResult;
  }

  private doesLabResultExist(labResult: LabResult): labResult is LabResult {
    return (
      labResult.studyStatus !== StudyStatus.Deleted &&
      labResult.studyStatus !== StudyStatus.Deactivated
    );
  }

  private isDummyIdValid(labResult: LabResult, dummyId: SampleId): boolean {
    return labResult.dummyId === dummyId;
  }
}
