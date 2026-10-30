/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  getRepositoryFromOptionsOrDataSource,
  TypeOrmRepositoryOptions,
} from '../db';
import { PendingStudyChange as PendingStudyChangeEntity } from '../entities/pendingStudyChange';
import { Study as StudyEntity } from '../entities/study';
import {
  PendingStudyChange,
  PendingStudyChangeRequest,
} from '../models/pendingStudyChange';

export class PendingStudyChangeRepository {
  public static async getPendingStudyChange(
    id: number,
    options?: TypeOrmRepositoryOptions
  ): Promise<PendingStudyChangeEntity> {
    return getRepositoryFromOptionsOrDataSource(
      PendingStudyChangeEntity,
      options
    ).findOneByOrFail({ id });
  }

  public static async getPendingStudyChangeForStudyIdIfExisting(
    studyId: string,
    options?: TypeOrmRepositoryOptions
  ): Promise<PendingStudyChangeEntity | null> {
    return getRepositoryFromOptionsOrDataSource(
      PendingStudyChangeEntity,
      options
    ).findOneBy({
      studyId,
    });
  }

  public static async createPendingStudyChange(
    data: PendingStudyChangeRequest & { requested_by: string },
    options?: TypeOrmRepositoryOptions
  ): Promise<PendingStudyChangeEntity> {
    const repository = getRepositoryFromOptionsOrDataSource(
      PendingStudyChangeEntity,
      options
    );
    const study = await getRepositoryFromOptionsOrDataSource(
      StudyEntity,
      options
    ).findOneByOrFail({ name: data.study_id });

    // Build the new entity in a typesafe way, mapping all columns explicitly.
    return repository.save(
      repository.create({
        requestedBy: data.requested_by,
        requestedFor: data.requested_for,
        studyId: data.study_id,

        descriptionFrom: study.description,
        descriptionTo:
          data.description_to === undefined
            ? study.description
            : data.description_to,

        hasRnaSamplesFrom: study.hasRnaSamples,
        hasRnaSamplesTo: data.has_rna_samples_to ?? study.hasRnaSamples,

        samplePrefixFrom: study.samplePrefix,
        samplePrefixTo:
          data.sample_prefix_to === undefined
            ? study.samplePrefix
            : data.sample_prefix_to,

        sampleSuffixLengthFrom: study.sampleSuffixLength,
        sampleSuffixLengthTo:
          data.sample_suffix_length_to === undefined
            ? study.sampleSuffixLength
            : data.sample_suffix_length_to,

        pseudonymPrefixFrom: study.pseudonymPrefix,
        pseudonymPrefixTo:
          data.pseudonym_prefix_to === undefined
            ? study.pseudonymPrefix
            : data.pseudonym_prefix_to,

        pseudonymSuffixLengthFrom: study.pseudonymSuffixLength,
        pseudonymSuffixLengthTo:
          data.pseudonym_suffix_length_to === undefined
            ? study.pseudonymSuffixLength
            : data.pseudonym_suffix_length_to,

        hasAnswersNotifyFeatureFrom: study.hasAnswersNotifyFeature,
        hasAnswersNotifyFeatureTo:
          data.has_answers_notify_feature_to ?? study.hasAnswersNotifyFeature,

        hasAnswersNotifyFeatureByMailFrom: study.hasAnswersNotifyFeatureByMail,
        hasAnswersNotifyFeatureByMailTo:
          data.has_answers_notify_feature_by_mail_to ??
          study.hasAnswersNotifyFeatureByMail,

        hasFourEyesOppositionFrom: study.hasFourEyesOpposition,
        hasFourEyesOppositionTo:
          data.has_four_eyes_opposition_to ?? study.hasFourEyesOpposition,

        hasPartialOppositionFrom: study.hasPartialOpposition,
        hasPartialOppositionTo:
          data.has_partial_opposition_to ?? study.hasPartialOpposition,

        hasTotalOppositionFrom: study.hasTotalOpposition,
        hasTotalOppositionTo:
          data.has_total_opposition_to ?? study.hasTotalOpposition,

        hasComplianceOppositionFrom: study.hasComplianceOpposition,
        hasComplianceOppositionTo:
          data.has_compliance_opposition_to ?? study.hasComplianceOpposition,

        hasLoggingOptInFrom: study.hasLoggingOptIn,
        hasLoggingOptInTo: data.has_logging_opt_in_to ?? study.hasLoggingOptIn,

        hasInformationPortalEnabledFrom: study.hasInformationPortalEnabled,
        hasInformationPortalEnabledTo:
          data.has_information_portal_enabled_to ??
          study.hasInformationPortalEnabled,
      })
    );
  }

  public static async deletePendingStudyChange(
    id: number,
    options?: TypeOrmRepositoryOptions
  ): Promise<boolean> {
    const repository = getRepositoryFromOptionsOrDataSource(
      PendingStudyChangeEntity,
      options
    );
    const { affected } = await repository.delete(id);
    return (affected ?? 0) > 0;
  }

  public static async applyPendingStudyChange(
    id: number,
    options?: TypeOrmRepositoryOptions
  ): Promise<PendingStudyChangeEntity> {
    const pendingStudyChangeRepository = getRepositoryFromOptionsOrDataSource(
      PendingStudyChangeEntity,
      options
    );
    const studyRepository = getRepositoryFromOptionsOrDataSource(
      StudyEntity,
      options
    );

    const sc = await pendingStudyChangeRepository.findOneByOrFail({ id });

    await studyRepository.update(
      { name: sc.studyId },
      {
        description: sc.descriptionTo,
        hasRnaSamples: sc.hasRnaSamplesTo,
        samplePrefix: sc.samplePrefixTo,
        sampleSuffixLength: sc.sampleSuffixLengthTo,
        pseudonymPrefix: sc.pseudonymPrefixTo,
        pseudonymSuffixLength: sc.pseudonymSuffixLengthTo,
        hasAnswersNotifyFeature: sc.hasAnswersNotifyFeatureTo,
        hasAnswersNotifyFeatureByMail: sc.hasAnswersNotifyFeatureByMailTo,
        hasFourEyesOpposition: sc.hasFourEyesOppositionTo,
        hasPartialOpposition: sc.hasPartialOppositionTo,
        hasTotalOpposition: sc.hasTotalOppositionTo,
        hasComplianceOpposition: sc.hasComplianceOppositionTo,
        hasLoggingOptIn: sc.hasLoggingOptInTo,
        hasInformationPortalEnabled: sc.hasInformationPortalEnabledTo,
      }
    );

    await pendingStudyChangeRepository.delete(id);

    return sc;
  }

  /**
   * Converts a `PendingStudyChange` entity to the snake_case
   * `PendingStudyChange` model used by the HTTP response contract. Apply at the
   * boundary where the legacy shape is needed.
   */
  public static toLegacyModel(
    entity: PendingStudyChangeEntity
  ): PendingStudyChange {
    return {
      id: entity.id,
      requested_by: entity.requestedBy,
      requested_for: entity.requestedFor,
      study_id: entity.studyId,
      description_from: entity.descriptionFrom,
      description_to: entity.descriptionTo,
      has_rna_samples_from: entity.hasRnaSamplesFrom,
      has_rna_samples_to: entity.hasRnaSamplesTo,
      sample_prefix_from: entity.samplePrefixFrom,
      sample_prefix_to: entity.samplePrefixTo,
      sample_suffix_length_from: entity.sampleSuffixLengthFrom,
      sample_suffix_length_to: entity.sampleSuffixLengthTo,
      pseudonym_prefix_from: entity.pseudonymPrefixFrom,
      pseudonym_prefix_to: entity.pseudonymPrefixTo,
      pseudonym_suffix_length_from: entity.pseudonymSuffixLengthFrom,
      pseudonym_suffix_length_to: entity.pseudonymSuffixLengthTo,
      has_answers_notify_feature_from: entity.hasAnswersNotifyFeatureFrom,
      has_answers_notify_feature_to: entity.hasAnswersNotifyFeatureTo,
      has_answers_notify_feature_by_mail_from:
        entity.hasAnswersNotifyFeatureByMailFrom,
      has_answers_notify_feature_by_mail_to:
        entity.hasAnswersNotifyFeatureByMailTo,
      has_four_eyes_opposition_from: entity.hasFourEyesOppositionFrom,
      has_four_eyes_opposition_to: entity.hasFourEyesOppositionTo,
      has_partial_opposition_from: entity.hasPartialOppositionFrom,
      has_partial_opposition_to: entity.hasPartialOppositionTo,
      has_total_opposition_from: entity.hasTotalOppositionFrom,
      has_total_opposition_to: entity.hasTotalOppositionTo,
      has_compliance_opposition_from: entity.hasComplianceOppositionFrom,
      has_compliance_opposition_to: entity.hasComplianceOppositionTo,
      has_logging_opt_in_from: entity.hasLoggingOptInFrom,
      has_logging_opt_in_to: entity.hasLoggingOptInTo,
      has_information_portal_enabled_from:
        entity.hasInformationPortalEnabledFrom,
      has_information_portal_enabled_to: entity.hasInformationPortalEnabledTo,
    };
  }
}
