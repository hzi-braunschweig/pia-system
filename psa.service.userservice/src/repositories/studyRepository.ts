/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { EntityNotFoundError as TypeOrmEntityNotFoundError } from 'typeorm';
import {
  getRepositoryFromOptionsOrDataSource,
  TypeOrmRepositoryOptions,
} from '../db';
import { Study as StudyEntity } from '../entities/study';
import { EntityNotFoundError } from '../errors';
import { DbStudy } from '../models/study';
import { StudyRequestPayload } from '../routes/studyRequestValidators';
import { PendingStudyChangeRepository } from './pendingStudyChangeRepository';

export interface GetStudyOptions extends TypeOrmRepositoryOptions {
  includePendingStudyChange?: boolean;
}

export class StudyRepository {
  /**
   * `includePendingStudyChange` eager-loads the study's pending change. It
   * defaults to false so the pending change is never exposed unless a caller
   * explicitly asks for it.
   */
  public static async getStudy(
    studyName: string,
    { includePendingStudyChange = false, ...options }: GetStudyOptions = {}
  ): Promise<StudyEntity> {
    try {
      return await getRepositoryFromOptionsOrDataSource(
        StudyEntity,
        options
      ).findOneOrFail({
        where: { name: studyName },
        relations: includePendingStudyChange ? ['pendingStudyChange'] : [],
      });
    } catch (err) {
      if (err instanceof TypeOrmEntityNotFoundError) {
        throw new EntityNotFoundError();
      }
      throw err;
    }
  }

  public static async createStudy(
    study: StudyRequestPayload,
    options?: TypeOrmRepositoryOptions
  ): Promise<StudyEntity> {
    await getRepositoryFromOptionsOrDataSource(StudyEntity, options).insert({
      name: study.name,
      description: study.description,
      pmEmail: study.pm_email,
      hubEmail: study.hub_email,
      pseudonymPrefix: study.pseudonym_prefix,
      pseudonymSuffixLength: study.pseudonym_suffix_length,
      hasInformationPortalEnabled: study.has_information_portal_enabled,
    });
    return this.getStudy(study.name, options);
  }

  public static async updateStudyAsAdmin(
    id: string,
    study: StudyRequestPayload,
    options?: TypeOrmRepositoryOptions
  ): Promise<StudyEntity> {
    const repository = getRepositoryFromOptionsOrDataSource(
      StudyEntity,
      options
    );

    // `update()` (not `save()`) so a change to `name` — the primary key —
    // renames the row in place instead of inserting a new one.
    const { affected } = await repository.update(
      { name: id },
      {
        name: study.name,
        description: study.description,
        pmEmail: study.pm_email,
        hubEmail: study.hub_email,
        pseudonymPrefix: study.pseudonym_prefix,
        pseudonymSuffixLength: study.pseudonym_suffix_length,
        hasInformationPortalEnabled: study.has_information_portal_enabled,
      }
    );
    if (!affected) {
      throw new EntityNotFoundError();
    }

    // Reload by the new name: `update` may have renamed the primary key.
    return repository.findOneByOrFail({ name: study.name });
  }

  /**
   * Converts a `Study` entity to the snake_case `DbStudy` model used by the
   * HTTP response contract. Apply at the boundary where the legacy shape is
   * needed.
   */
  public static toLegacyModel(entity: StudyEntity): DbStudy {
    return {
      name: entity.name,
      description: entity.description,
      pm_email: entity.pmEmail,
      hub_email: entity.hubEmail,
      status: entity.status,
      address: entity.address,
      has_rna_samples: entity.hasRnaSamples,
      sample_prefix: entity.samplePrefix,
      sample_suffix_length: entity.sampleSuffixLength,
      pseudonym_prefix: entity.pseudonymPrefix,
      pseudonym_suffix_length: entity.pseudonymSuffixLength,
      has_answers_notify_feature: entity.hasAnswersNotifyFeature,
      has_answers_notify_feature_by_mail: entity.hasAnswersNotifyFeatureByMail,
      has_four_eyes_opposition: entity.hasFourEyesOpposition,
      has_partial_opposition: entity.hasPartialOpposition,
      has_total_opposition: entity.hasTotalOpposition,
      has_compliance_opposition: entity.hasComplianceOpposition,
      has_logging_opt_in: entity.hasLoggingOptIn,
      has_information_portal_enabled: entity.hasInformationPortalEnabled,
      pendingStudyChange: entity.pendingStudyChange
        ? PendingStudyChangeRepository.toLegacyModel(entity.pendingStudyChange)
        : null,
    };
  }
}
