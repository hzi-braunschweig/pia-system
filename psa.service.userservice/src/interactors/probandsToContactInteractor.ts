/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { asyncMap, RequestAuthCredentials } from '@pia/lib-service-core';
import { AccountStatus } from '../models/accountStatus';
import {
  ProbandsToContactRequest,
  ProbandToContact,
  ProbandToContactDto,
} from '../models/probandsToContact';
import pgHelper from '../services/postgresqlHelper';
import { ProbandAccountService } from '../services/probandAccountService';

export class ProbandsToContactInteractor {
  public static async getProbandsToContact(
    decodedToken: RequestAuthCredentials
  ): Promise<ProbandToContactDto[]> {
    try {
      const probandsToContact = (await pgHelper.getProbandsToContact(
        decodedToken.studies
      )) as ProbandToContact[];

      const studiesOfProbandsToContact = new Set(
        probandsToContact.map((proband) => proband.study)
      );

      const probandsWithAccount: string[] = (
        await asyncMap(
          Array.from(studiesOfProbandsToContact),
          async (study) =>
            await ProbandAccountService.getProbandAccountsByStudyName(study)
        )
      )
        .flat()
        .map((account) => account.username);

      return probandsToContact.map((proband) => ({
        ...proband,
        accountStatus: probandsWithAccount.includes(proband.user_id)
          ? AccountStatus.ACCOUNT
          : AccountStatus.NO_ACCOUNT,
      }));
    } catch (err) {
      console.log(err);
      throw new Error('Could not get the probands to contact');
    }
  }

  public static async updateProbandsToContact(
    id: number,
    data: ProbandsToContactRequest
  ): Promise<void> {
    await pgHelper.updateProbandToContact(id, data).catch((err) => {
      console.log(err);
      throw new Error('The proband to contact could not be updated');
    });
  }
}
