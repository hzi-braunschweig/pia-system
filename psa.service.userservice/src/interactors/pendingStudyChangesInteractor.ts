/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import Boom from '@hapi/boom';
import { AccessLevel } from '@pia-system/lib-http-clients-internal';
import {
  assertStudyAccess,
  MailContent,
  MailService,
  RequestAuthCredentials,
} from '@pia/lib-service-core';
import { EntityNotFoundError } from 'typeorm';
import { loggingserviceClient } from '../clients/loggingserviceClient';
import { config } from '../config';
import { dataSource } from '../db';
import { StudyAccess } from '../entities/studyAccess';
import {
  AccountNotFound,
  FourEyeOppositionPartnerLacksPermissionError,
  FourEyeOppositionPartnerNotFoundError,
  FourEyeOppositionPendingChangeAlreadyExistsError,
  FourEyeOppositionSelfNotAllowedAsPartnerError,
  MissingPermissionError,
} from '../errors';
import { assertValidPseudonymPrefix } from '../helpers/studyHelper';
import { ProfessionalAccount } from '../models/account';
import {
  PendingStudyChange,
  PendingStudyChangeRequest,
} from '../models/pendingStudyChange';
import { PendingStudyChangeRepository } from '../repositories/pendingStudyChangeRepository';
import { ProfessionalAccountService } from '../services/professionalAccountService';

export class PendingStudyChangesInteractor {
  /**
   * Creates the pending study change in DB if it does not exist and the requester is allowed to
   */
  public static async createPendingStudyChange(
    decodedToken: RequestAuthCredentials,
    data: PendingStudyChangeRequest
  ): Promise<PendingStudyChange> {
    const requestedByUsername = decodedToken.username;

    if (
      !(await this.hasStudyAccessLevel(
        requestedByUsername,
        data.study_id,
        'admin'
      ))
    ) {
      throw new MissingPermissionError(
        'You do not have permission to change this study.'
      );
    }

    let requestedFor: ProfessionalAccount;
    try {
      requestedFor = await ProfessionalAccountService.getProfessionalAccount(
        data.requested_for
      );
    } catch (err) {
      if (err instanceof AccountNotFound) {
        throw new FourEyeOppositionPartnerNotFoundError(
          'The person to confirm does not exist as a "Forscher"'
        );
      }
      throw err;
    }

    if (requestedFor.role !== 'Forscher') {
      throw new FourEyeOppositionPartnerNotFoundError(
        'The person to confirm does not exist as a "Forscher"'
      );
    }

    if (requestedFor.username === requestedByUsername) {
      throw new FourEyeOppositionSelfNotAllowedAsPartnerError(
        'You cannot request for yourself'
      );
    }

    if (
      !(await this.hasStudyAccessLevel(
        requestedFor.username,
        data.study_id,
        'admin'
      ))
    ) {
      throw new FourEyeOppositionPartnerLacksPermissionError(
        'The person to confirm does not have permission to change a study.'
      );
    }

    assertValidPseudonymPrefix(data.pseudonym_prefix_to);

    const existingPendingStudyChange =
      await PendingStudyChangeRepository.getPendingStudyChangeForStudyIdIfExisting(
        data.study_id
      );

    if (existingPendingStudyChange) {
      throw new FourEyeOppositionPendingChangeAlreadyExistsError(
        'Other changes to this study where already requested'
      );
    }

    const pendingStudyChange = PendingStudyChangeRepository.toLegacyModel(
      await PendingStudyChangeRepository.createPendingStudyChange({
        ...data,
        requested_by: decodedToken.username,
      })
    );

    const result = await MailService.sendMail(
      data.requested_for,
      PendingStudyChangesInteractor.createStudyChangeEmailContent(
        pendingStudyChange.study_id,
        pendingStudyChange.id
      )
    ).catch((err) => {
      console.log(err);
      return false;
    });

    if (!result) {
      await PendingStudyChangeRepository.deletePendingStudyChange(
        pendingStudyChange.id
      );
      throw Boom.badData('Forscher could not be reached via email');
    }
    return pendingStudyChange;
  }

  /**
   * Updates a pending study change in DB, confirms changes and changes all data
   */
  public static async updatePendingStudyChange(
    decodedToken: RequestAuthCredentials,
    id: number
  ): Promise<PendingStudyChange> {
    try {
      return await dataSource.transaction(async (entityManager) => {
        const pendingStudyChange = PendingStudyChangeRepository.toLegacyModel(
          await PendingStudyChangeRepository.getPendingStudyChange(id, {
            entityManager,
          })
        );
        if (pendingStudyChange.requested_for !== decodedToken.username) {
          throw Boom.forbidden(
            'The requester is not allowed to update this pending study change'
          );
        }
        await PendingStudyChangeRepository.applyPendingStudyChange(id, {
          entityManager,
        });
        await loggingserviceClient.createSystemLog({
          requestedBy: pendingStudyChange.requested_by,
          requestedFor: pendingStudyChange.requested_for,
          type: 'study_change',
        });
        return pendingStudyChange;
      });
    } catch (err) {
      if (Boom.isBoom(err)) {
        // Already a deliberate, client-safe error (e.g. the forbidden check).
        throw err;
      }
      if (err instanceof EntityNotFoundError) {
        throw Boom.notFound('The pending study change does not exist');
      }
      // Applying the change or logging it failed (e.g. loggingservice is
      // unreachable). The transaction has rolled back. Do not surface the
      // internal error details to the client.
      console.error(err);
      throw Boom.internal('The pending study change could not be applied');
    }
  }

  /**
   * Deletes a pending study change and cancels the change request
   */
  public static async deletePendingStudyChange(
    decodedToken: RequestAuthCredentials,
    id: number
  ): Promise<PendingStudyChange> {
    const pendingStudyChange =
      await PendingStudyChangeRepository.getPendingStudyChange(id).catch(
        (err) => {
          console.log(err);
          throw Boom.notFound(
            'The pending compliance change could not be found'
          );
        }
      );
    assertStudyAccess(pendingStudyChange.studyId, decodedToken);
    await PendingStudyChangeRepository.deletePendingStudyChange(id);
    return PendingStudyChangeRepository.toLegacyModel(pendingStudyChange);
  }

  private static createStudyChangeEmailContent(
    study_name: string,
    id: number
  ): MailContent {
    const confirmationURL =
      config.adminAppUrl +
      `/extlink/study/${study_name}/pendingstudychange?id=${id}`;
    return {
      subject: 'PIA - Sie wurden gebeten eine Studienänderung zu bestätigen',
      text:
        'Ein:e andere:r Forscher:in möchte die Daten der Studie "' +
        study_name +
        '" ändern und hat Sie als Änderungspartner ausgewählt. \n\n' +
        'Bitte öffnen Sie den folgenden Link in Ihrem Browser und bestätigen Sie die Änderung:' +
        '\n\n' +
        confirmationURL +
        '\n\n' +
        'Sollte Ihnen dies nicht möglich sein (weil sie PIA beispielsweise nur über den Thin-Client nutzen können), ' +
        'gehen Sie bitte wie folgt vor:\n' +
        '- Öffnen Sie PIA über Ihren üblichen Weg und melden sich an.\n' +
        '- Klicken Sie links im Menü auf "Studien" und suchen Sie in der Liste nach "' +
        study_name +
        '".\n' +
        '- Klicken Sie auf den Bestätigungsknopf rechts und bestätigen Sie die Änderung.\n',
      html:
        'Ein:e andere:r Forscher:in möchte die Daten der Studie "' +
        study_name +
        '" ändern und hat Sie als Änderungspartner ausgewählt.<br><br>' +
        'Bitte öffnen Sie den folgenden Link in Ihrem Browser und bestätigen Sie die Änderung:' +
        '<br><br><a href="' +
        confirmationURL +
        '">' +
        confirmationURL +
        '</a><br><br>' +
        'Sollte Ihnen dies nicht möglich sein (weil sie PIA beispielsweise nur über den Thin-Client nutzen können), ' +
        'gehen Sie bitte wie folgt vor:<br>' +
        '- Öffnen Sie PIA über Ihren üblichen Weg und melden sich an.<br>' +
        '- Klicken Sie links im Menü auf "Studien" und suchen Sie in der Liste nach "' +
        study_name +
        '".<br>' +
        '- Klicken Sie auf den Bestätigungsknopf rechts und bestätigen Sie die Änderung.<br>',
    };
  }

  private static async hasStudyAccessLevel(
    username: string,
    studyName: string,
    accessLevel: AccessLevel
  ): Promise<boolean> {
    const requestedByStudyAccess = await dataSource
      .getRepository(StudyAccess)
      .findBy({
        username,
        studyName,
      });

    return requestedByStudyAccess.some(
      (access) =>
        access.studyName === studyName && access.accessLevel === accessLevel
    );
  }
}
