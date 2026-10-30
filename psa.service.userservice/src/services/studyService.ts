/*
 * SPDX-FileCopyrightText: 2022 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { asyncMapParallel, MailService } from '@pia/lib-service-core';
import {
  adminAuthClient,
  probandAuthClient,
} from '../clients/authServerClient';
import { personaldataserviceClient } from '../clients/personaldataserviceClient';
import { AdditionalAuthserverFields, DbStudy, Study } from '../models/study';
import { StudyRequestPayload } from '../routes/studyRequestValidators';
import { GroupsByName } from './accountService';
import { ProbandAccountService } from './probandAccountService';
import { ProfessionalAccountService } from './professionalAccountService';
import { StudyWelcomeMailService } from './studyWelcomeMailService';

export class StudyService {
  private static readonly requireTotpRole = 'feature:RequireTotp';

  private static readonly maxAccountsCountAttributeName = 'maxAccountsCount';

  /**
   * How many studies are resolved against the authserver concurrently in
   * {@link mapDbStudiesToStudies}. Bounds the number of in-flight requests to
   * the authserver to avoid overwhelming it while still parallelizing.
   */
  private static readonly maxParallelStudyMappings = 10;

  /**
   * Resolves the authserver-derived fields for many studies.
   *
   * Loads each realm's group list once up front and hands every study those
   * maps, so the group-by-name lookups do not repeat per study; the genuinely
   * per-study calls run with bounded parallelism.
   */
  public static async mapDbStudiesToStudies(
    studies: DbStudy[]
  ): Promise<Study[]> {
    const [probandGroups, adminGroups] = await Promise.all([
      ProbandAccountService.getGroups(probandAuthClient),
      ProfessionalAccountService.getGroups(adminAuthClient),
    ]);
    return asyncMapParallel(
      studies,
      async (study) =>
        this.mapDbStudyToStudy(study, probandGroups, adminGroups),
      this.maxParallelStudyMappings
    );
  }

  /**
   * Resolves the authserver-derived fields for a single study.
   *
   * The caller may pass each realm's group map (see {@link mapDbStudiesToStudies})
   * so the study's lookups hit the map instead of fetching; a single-study caller
   * omits them and each realm's list is loaded once here, shared across this
   * study's lookups. A `deleted` study needs no authserver lookup.
   */
  public static async mapDbStudyToStudy(
    study: DbStudy,
    probandGroups?: GroupsByName,
    adminGroups?: GroupsByName
  ): Promise<Study> {
    const additionalFields: AdditionalAuthserverFields = {
      proband_realm_group_id: null,
      has_required_totp: false,
      has_open_self_registration: false,
      max_allowed_accounts_count: null,
      accounts_count: 0,
    };

    if (study.status === 'deleted') {
      return { ...study, ...additionalFields };
    }

    // Single-study caller: filter each realm's fetch to this study's group
    // instead of loading the whole list, and share the result across its lookups.
    probandGroups ??= await ProbandAccountService.getGroups(
      probandAuthClient,
      study.name
    );
    adminGroups ??= await ProfessionalAccountService.getGroups(
      adminAuthClient,
      study.name
    );

    const [
      probandGroupId,
      maxAllowedAccountsCount,
      accountsCount,
      hasRequiredTotp,
    ] = await Promise.all([
      ProbandAccountService.getGroupIdOfStudy(study.name, probandGroups),
      this.getMaxAllowedAccountsCountOfStudy(study.name, probandGroups),
      this.getCurrentAccountsCount(study.name, probandGroups),
      ProfessionalAccountService.hasGroupRealmRoleMapping(
        this.requireTotpRole,
        study.name,
        adminGroups
      ),
    ]);

    additionalFields.proband_realm_group_id = probandGroupId;
    additionalFields.has_required_totp = hasRequiredTotp;
    additionalFields.max_allowed_accounts_count = maxAllowedAccountsCount;
    additionalFields.has_open_self_registration =
      maxAllowedAccountsCount !== null;
    additionalFields.accounts_count = accountsCount;

    return { ...study, ...additionalFields };
  }

  public static async setTotpRequiredForStudy(
    isTotpRequired: boolean | null,
    studyName: string
  ): Promise<void> {
    if (isTotpRequired === true) {
      await ProfessionalAccountService.addRealmRoleMappingToGroup(
        this.requireTotpRole,
        studyName
      );
    } else if (
      isTotpRequired === false &&
      (await ProfessionalAccountService.hasGroupRealmRoleMapping(
        this.requireTotpRole,
        studyName
      ))
    ) {
      await ProfessionalAccountService.removeRealmRoleMappingFromGroup(
        this.requireTotpRole,
        studyName
      );
    }
  }

  public static async updateMaxAllowedAccountsCountOfStudy(
    study: StudyRequestPayload
  ): Promise<void> {
    if (
      study.has_open_self_registration &&
      study.max_allowed_accounts_count !== null
    ) {
      await ProbandAccountService.setGroupAttribute(
        this.maxAccountsCountAttributeName,
        study.max_allowed_accounts_count,
        study.name
      );
    } else {
      await ProbandAccountService.deleteGroupAttribute(
        this.maxAccountsCountAttributeName,
        study.name
      );
    }
  }

  public static async getMaxAllowedAccountsCountOfStudy(
    studyName: string,
    groups?: GroupsByName
  ): Promise<number | null> {
    const groupAttributes = await ProbandAccountService.getGroupAttributes(
      studyName,
      groups
    );
    return groupAttributes[this.maxAccountsCountAttributeName]
      ? Number(groupAttributes[this.maxAccountsCountAttributeName])
      : null;
  }

  public static async saveVerifiedEmailAddress(
    pseudonym: string
  ): Promise<string> {
    const email = await ProbandAccountService.getProbandAccountEmailAddress(
      pseudonym
    );
    await personaldataserviceClient.updatePersonalData(
      pseudonym,
      {
        email,
      },
      true
    );
    console.log(
      `onProbandEmailVerified: saved verified email address of proband "${pseudonym}" in personaldataservice`
    );
    return email;
  }

  public static async sendWelcomeMail(
    pseudonym: string,
    email: string
  ): Promise<void> {
    const content = await StudyWelcomeMailService.getStudyWelcomeMailContent(
      pseudonym
    );
    const isSent = await MailService.sendMail(email, content);
    if (isSent) {
      console.log(
        `onProbandEmailVerified: successfully sent welcome mail to proband with pseudonym "${pseudonym}"`
      );
    } else {
      console.log(
        `onProbandEmailVerified: welcome mail to proband "${pseudonym}" has not been accepted`
      );
    }
  }

  public static async getCurrentAccountsCount(
    studyName: string,
    groups?: GroupsByName
  ): Promise<number> {
    return (
      await ProbandAccountService.getProbandAccountsByStudyName(
        studyName,
        groups
      )
    ).length;
  }
}
