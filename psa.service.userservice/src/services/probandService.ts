/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ITask } from 'pg-promise';

import { dataSource, runTransaction } from '../db';
import postgresqlHelper, {
  getPendingComplianceChangesOfStudy,
  getPendingProbandDeletionsOfStudy,
} from './postgresqlHelper';
import { messageQueueService } from './messageQueueService';
import {
  AccountLogoutError,
  CannotGeneratePseudonymError,
  CannotUpdateAuthserverUsername,
  IdsAlreadyExistsError,
  PlannedProbandNotFoundError,
  ParticipantNotFoundError,
  ProbandSaveError,
  PseudonymAlreadyExistsError,
  StudyNotFoundError,
  ParticipantDeleteError,
} from '../errors';
import {
  CreateProbandRequest,
  CreateProbandResponse,
  ProbandDataForExportDto,
  ProbandDataPatch,
  ProbandDto,
} from '../models/proband';
import { SecureRandomPasswordService } from './secureRandomPasswordService';
import { EntityManager, FindOptionsWhere, In } from 'typeorm';
import { RepositoryOptions } from '@pia/lib-service-core';
import { Proband } from '../entities/proband';
import { Study } from '../entities/study';
import { ProbandStatus } from '../models/probandStatus';
import { ProbandAccountService } from './probandAccountService';
import { AccountStatus } from '../models/accountStatus';
import assert from 'assert';
import { generateRandomPseudonym } from '../helpers/generateRandomPseudonym';
import { PlannedProband } from '../entities/plannedProband';
import {
  PersonalDataInternalDtoGet,
  ProbandOrigin,
} from '@pia-system/lib-http-clients-internal';
import { personaldataserviceClient } from '../clients/personaldataserviceClient';
import { PendingComplianceChange } from '../models/pendingComplianceChange';
import { PendingProbandDeletionDto } from '../models/pendingDeletion';
import { PendingPersonalDataDeletion } from '@pia-system/lib-http-clients-internal/dist/dtos/pendingDeletion';
import { stringify } from 'csv-stringify';

/**
 * The type of deletion which is evaluated when deleting a proband.
 * This is not equal to union type ProbandSelfDeletionType.
 */
export type ProbandDeletionType =
  | 'default' // delete all proband data but keep the pseudonym
  | 'keep_usage_data' // delete all proband data but keep usage data like logs and the pseudonym
  | 'full'; // fully delete all proband data

/**
 * The type of deletion a proband can choose when deleting their own account.
 * This is not equal to union type ProbandDeletionType.
 *
 * - 'full' deletes the account and all health data but keeps the pseudonym - equal to 'default' in ProbandDeletionType
 * - 'contact' deletes the account and contact data but keeps all health data
 */
export type ProbandSelfDeletionType = 'full' | 'contact';

interface SaveProbandAndCreateAccountParams {
  transactionEM: EntityManager;
  temporaryPassword: boolean;
  password: string;
  pseudonym: string;
  study: Study;
  newProbandData: CreateProbandRequest;
  existingIdsProband: Proband | null;
  usePlannedProband: boolean;
}

interface ParticipantCreatedEventData {
  pseudonym: string;
  studyName: string;
}

export class ProbandService {
  public static async getAllProbandsOfStudy(
    studyName: string
  ): Promise<ProbandDto[]> {
    const probandAccountsList =
      await ProbandAccountService.getProbandAccountsByStudyName(studyName);
    const probandAccountsSet = new Set(
      probandAccountsList.map((account) => account.username)
    );

    return (
      await dataSource
        .getRepository(Proband)
        .findBy({ study: { name: studyName } })
    ).map((proband) => ({
      ...proband,
      study: studyName,
      accountStatus: probandAccountsSet.has(proband.pseudonym)
        ? AccountStatus.ACCOUNT
        : AccountStatus.NO_ACCOUNT,
    }));
  }

  public static async getExport(studyName: string): Promise<string> {
    const probandsOfStudy = await this.getAllProbandsOfStudy(studyName);
    const pendingComplianceChanges = (await getPendingComplianceChangesOfStudy(
      studyName
    )) as PendingComplianceChange[];
    const pendingProbandDeletions = (await getPendingProbandDeletionsOfStudy(
      studyName
    )) as PendingProbandDeletionDto[];
    const allPersonalData = await personaldataserviceClient.getPersonalData(
      studyName
    );
    const pendingPersonalDataDeletions =
      await personaldataserviceClient.getPendingPersonalDataDeletions(
        studyName
      );

    const pendingComplianceChangesMap = pendingComplianceChanges.reduce(
      (map, item) => map.set(item.proband_id, item),
      new Map<string, PendingComplianceChange>()
    );
    const pendingPersonalDataDeletionsMap = pendingPersonalDataDeletions.reduce(
      (map, item) => map.set(item.proband_id, item),
      new Map<string, PendingPersonalDataDeletion>()
    );
    const personalDataMap = allPersonalData.reduce(
      (map, item) => map.set(item.pseudonym, item),
      new Map<string, PersonalDataInternalDtoGet>()
    );
    const pendingProbandDeletionsMap = pendingProbandDeletions.reduce(
      (map, item) => map.set(item.for_id, item),
      new Map<string, PendingProbandDeletionDto>()
    );

    const table: ProbandDataForExportDto[] = [];
    for (const proband of probandsOfStudy) {
      const personalData = personalDataMap.get(proband.pseudonym);
      const pendingComplianceChange = pendingComplianceChangesMap.get(
        proband.pseudonym
      );
      const pendingPersonalDataDeletion = pendingPersonalDataDeletionsMap.get(
        proband.pseudonym
      );
      const pendingProbandDeletion = pendingProbandDeletionsMap.get(
        proband.pseudonym
      );

      table.push({
        pseudonym: proband.pseudonym,
        study: proband.study,
        anrede: personalData?.anrede,
        titel: personalData?.titel,
        name: personalData?.name,
        vorname: personalData?.vorname,
        strasse: personalData?.strasse,
        haus_nr: personalData?.haus_nr,
        plz: personalData?.plz,
        landkreis: personalData?.landkreis,
        ort: personalData?.ort,
        telefon_privat: personalData?.telefon_privat,
        telefon_dienst: personalData?.telefon_dienst,
        telefon_mobil: personalData?.telefon_mobil,
        email: personalData?.email,
        comment: personalData?.comment,
        ids: proband.ids,
        status: proband.status,
        studyCenter: proband.studyCenter,
        examinationWave: proband.examinationWave,
        needsMaterial: proband.needsMaterial,
        firstLoggedInAt: proband.firstLoggedInAt,
        complianceContact: proband.complianceContact,
        complianceLabresults: proband.complianceLabresults,
        complianceSamples: proband.complianceSamples,
        complianceBloodsamples: proband.complianceBloodsamples,
        isTestProband: proband.isTestProband,
        accountStatus: proband.accountStatus,
        deactivatedAt: proband.deactivatedAt,
        deletedAt: proband.deletedAt,
        pending_compliance_change_labresults_to:
          pendingComplianceChange?.compliance_labresults_to,
        pending_compliance_change_samples_to:
          pendingComplianceChange?.compliance_samples_to,
        pending_compliance_change_bloodsamples_to:
          pendingComplianceChange?.compliance_bloodsamples_to,
        pending_personal_data_deletion: pendingPersonalDataDeletion
          ? true
          : undefined,
        pending_proband_deletion: pendingProbandDeletion ? true : undefined,
      });
    }

    return await this.convertArrayToCSV(table);
  }

  public static async getProbandByPseudonymOrFail(
    pseudonym: string,
    studyAccess?: string[]
  ): Promise<ProbandDto> {
    const studyAccessFilter = studyAccess
      ? { study: { name: In(studyAccess) } }
      : {};
    return await this.getProband({ pseudonym, ...studyAccessFilter });
  }

  public static async getProbandByIdsOrFail(
    ids: string,
    studyAccess?: string[]
  ): Promise<ProbandDto> {
    const studyAccessFilter = studyAccess
      ? { study: { name: In(studyAccess) } }
      : {};
    return await this.getProband({ ids, ...studyAccessFilter });
  }

  public static async assertProbandExistsWithStudyAccess(
    pseudonym: string,
    studyAccess: string[]
  ): Promise<void> {
    await this.getProband({ pseudonym, study: { name: In(studyAccess) } });
  }

  /**
   *
   * @param studyName
   * @param ids
   * @throws PseudonymAlreadyExistsError
   * @throws StudyNotFoundError
   * @throws IdsAlreadyExistsError
   * @throws ProbandSaveError
   */

  public static async createIDSProbandWithoutAccount(
    studyName: string,
    ids: string
  ): Promise<void> {
    const createdParticipant = await dataSource.transaction(
      async (transactionEM): Promise<ParticipantCreatedEventData> => {
        const probandRepo = transactionEM.getRepository(Proband);

        // Check if pseudonym already exists
        const existingPseudonymProband = await probandRepo.findOneBy({
          pseudonym: ids,
        });
        if (existingPseudonymProband) {
          throw new PseudonymAlreadyExistsError(
            'The pseudonym is already assigned'
          );
        }

        // Check if study exists
        const study = await transactionEM
          .getRepository(Study)
          .findOneBy({ name: studyName });
        if (!study) {
          throw new StudyNotFoundError(`Study "${studyName}" does not exist`);
        }

        // Check if IDS already exists
        const existingIdsProband = await probandRepo.findOneBy({
          ids: ids,
        });
        if (existingIdsProband) {
          throw new IdsAlreadyExistsError('The ids is already assigned');
        }

        const pseudonym = ids.toLowerCase();

        const newProband = probandRepo.create({
          pseudonym,
          ids: ids,
          status: ProbandStatus.ACTIVE,
          complianceContact: false,
          complianceLabresults: false,
          complianceSamples: false,
          complianceBloodsamples: false,
          isTestProband: false,
          study,
          // creating an IDS proband is only possible for investigators
          origin: ProbandOrigin.INVESTIGATOR,
        });
        await probandRepo.save(newProband).catch((e) => {
          console.error(e);
          throw new ProbandSaveError('could not create the proband', e);
        });

        return {
          pseudonym: newProband.pseudonym,
          studyName: study.name,
        };
      }
    );

    await messageQueueService.sendProbandCreated(
      createdParticipant.pseudonym,
      createdParticipant.studyName
    );
  }

  /**
   * Creates a proband with a generated pseudonym from registration.
   * We expect the initial account username to be an email address,
   * which will be replaced by the generated pseudonym.
   *
   * @param emailAsUsername
   * @return generated pseudonym
   */
  public static async createProbandForRegistration(
    emailAsUsername: string
  ): Promise<string> {
    const createdParticipant = await dataSource.transaction(
      async (entityManager): Promise<ParticipantCreatedEventData> => {
        const probandRepo = entityManager.getRepository(Proband);
        const account = await ProbandAccountService.getProbandAccount(
          emailAsUsername
        );

        const study = await entityManager
          .getRepository(Study)
          .findOneByOrFail({ name: account.study });

        const newPseudonym = await this.generatePseudonym(study);

        const newProband = probandRepo.create({
          pseudonym: newPseudonym,
          study,
          status: ProbandStatus.ACTIVE,
          complianceContact: true,
          complianceBloodsamples: false,
          complianceLabresults: false,
          complianceSamples: false,
          studyCenter: null,
          examinationWave: null,
          ids: null,
          origin: ProbandOrigin.SELF,
        });

        try {
          await probandRepo.save(newProband);
        } catch (e) {
          throw new ProbandSaveError('could not save the proband', e);
        }

        return {
          pseudonym: newProband.pseudonym,
          studyName: study.name,
        };
      }
    );

    await this.logoutUser(emailAsUsername);
    await this.updateAuthServerUsername(
      emailAsUsername,
      createdParticipant.pseudonym
    );
    await messageQueueService.sendProbandCreated(
      createdParticipant.pseudonym,
      createdParticipant.studyName
    );

    return createdParticipant.pseudonym;
  }

  /**
   * Creates a new Proband or updates an existing with a pseudonym and adds an account.
   * @param studyName
   * @param newProbandData
   * @param usePlannedProband whether to use a planned proband otherwise generate a new password.
   * @param temporaryPassword
   * @returns password the password of the new created user
   * @throws PseudonymAlreadyExistsError
   * @throws StudyNotFoundError
   * @throws PlannedProbandNotFoundError if usePlannedProband is true but it cannot be found
   * @throws IdsAlreadyExistsError if usePlannedProband is false and ids exists for another proband
   * @throws ProbandSaveError
   * @throws ParticipantNotFoundError if usePlannedProband is true but no user with the ids exists
   * @throws AccountCreateError
   */
  public static async createProbandWithAccount(
    studyName: string,
    newProbandData: CreateProbandRequest,
    usePlannedProband: boolean,
    temporaryPassword: boolean
  ): Promise<CreateProbandResponse> {
    const result = await dataSource.transaction(async (transactionEM) => {
      const { study, existingIdsProband, pseudonym } =
        await this.prepareProbandCreation(
          transactionEM,
          studyName,
          newProbandData
        );

      const password = await this.getOrCreatePassword(
        transactionEM,
        studyName,
        pseudonym,
        usePlannedProband
      );

      const { probandCreated, newProband } =
        await this.saveProbandAndCreateAccount({
          transactionEM,
          temporaryPassword,
          password,
          pseudonym,
          study,
          newProbandData,
          existingIdsProband,
          usePlannedProband,
        });

      return {
        probandCreated,
        pseudonym: newProband.pseudonym,
        studyName: study.name,
        password,
      };
    });

    if (result.probandCreated) {
      await messageQueueService.sendProbandCreated(
        result.pseudonym,
        result.studyName
      );
    }
    return {
      pseudonym: result.pseudonym,
      password: result.password,
    };
  }

  public static async updateProband(
    pseudonym: string,
    studyAccess: string[],
    patch: ProbandDataPatch
  ): Promise<ProbandDto> {
    await dataSource.getRepository(Proband).update(
      {
        pseudonym,
        study: { name: In(studyAccess) },
      },
      patch
    );
    return await this.getProbandByPseudonymOrFail(pseudonym, studyAccess);
  }

  public static async revokeComplianceContact(
    pseudonym: string
  ): Promise<void> {
    await dataSource.transaction(async (entityManager) => {
      const studyName = await this.getStudyNameByProband(
        pseudonym,
        entityManager
      );

      if (!studyName) {
        throw new ParticipantDeleteError(
          `The participant ${pseudonym} was not found`
        );
      }

      await entityManager.getRepository(Proband).update(
        { pseudonym },
        {
          complianceContact: false,
          status: ProbandStatus.DEACTIVATED,
          deactivatedAt: new Date(),
        }
      );

      await ProbandAccountService.deleteProbandAccount(pseudonym);
      await messageQueueService.sendProbandDeactivated(pseudonym, studyName);
    });
  }

  /**
   * Delete a proband and all its data
   *
   * It will delete all data of the user, including questionnaire answers, lab results,
   * personal data, user logs, etc. Some data are deleted by the corresponding service
   * and might not be deleted right after the returned Promise resolves.
   *
   * You may influence how many data should be deleted by passing a valid deletionType.
   * @see {@link ProbandDeletionType} for more information.
   */
  public static async delete(
    pseudonym: string,
    deletionType: ProbandDeletionType = 'default',
    options?: RepositoryOptions
  ): Promise<void> {
    if (options?.transaction) {
      return this.deleteWithTransaction(pseudonym, deletionType, options);
    } else {
      return runTransaction<void>(async (t: ITask<unknown>) => {
        return this.deleteWithTransaction(pseudonym, deletionType, {
          transaction: t,
        });
      });
    }
  }

  public static async getProbandAccountStatus(
    pseudonym: string
  ): Promise<AccountStatus> {
    try {
      await ProbandAccountService.getProbandAccount(pseudonym);
      return AccountStatus.ACCOUNT;
    } catch (e) {
      return AccountStatus.NO_ACCOUNT;
    }
  }

  public static async mapProbandToProbandDto(
    proband: Proband
  ): Promise<ProbandDto> {
    assert(proband.study, 'Proband account is not assigned to a study');
    return {
      ...proband,
      accountStatus: await this.getProbandAccountStatus(proband.pseudonym),
      study: proband.study.name,
    };
  }

  /**
   * Loads and validates data required for proband creation.
   * Ensures that the study exists, resolves the pseudonym,
   * validates pseudonym uniqueness, and looks up an existing proband by ids.
   */
  private static async prepareProbandCreation(
    transactionEM: EntityManager,
    studyName: string,
    newProbandData: CreateProbandRequest
  ): Promise<{
    study: Study;
    existingIdsProband: Proband | null;
    pseudonym: string;
  }> {
    const probandRepo = transactionEM.getRepository(Proband);

    // Check if study exists
    const study = await transactionEM
      .getRepository(Study)
      .findOneBy({ name: studyName });
    if (!study) {
      throw new StudyNotFoundError(`Study "${studyName}" does not exist`);
    }

    const pseudonym =
      newProbandData.pseudonym ?? (await this.generatePseudonym(study));

    if (newProbandData.pseudonym) {
      // Check if pseudonym already exists
      const existingPseudonymProband = await probandRepo.findOneBy({
        pseudonym,
      });
      if (existingPseudonymProband) {
        throw new PseudonymAlreadyExistsError(
          'The pseudonym is already in use'
        );
      }
    }

    // Find Proband by IDS
    let existingIdsProband: Proband | null = null;
    if (newProbandData.ids) {
      existingIdsProband = await probandRepo.findOneBy({
        ids: newProbandData.ids,
      });
    }
    return { study, existingIdsProband, pseudonym };
  }

  /**
   * Returns the password to use for proband account creation.
   * For planned probands, activates the matching planned proband and reuses its password.
   * Otherwise, generates a new random password.
   */
  private static async getOrCreatePassword(
    transactionEM: EntityManager,
    studyName: string,
    pseudonym: string,
    usePlannedProband: boolean
  ): Promise<string> {
    if (usePlannedProband) {
      const plannedProbandsRepo = transactionEM.getRepository(PlannedProband);
      const plannedProband = await plannedProbandsRepo
        .createQueryBuilder('plannedProband')
        .leftJoin('plannedProband.studies', 'study')
        .where('study.name = :studyName', { studyName: studyName })
        .andWhere('plannedProband.pseudonym = :pseudonym', {
          pseudonym: pseudonym,
        })
        .getOne();
      if (!plannedProband) {
        throw new PlannedProbandNotFoundError(
          'Could not find a related planned proband'
        );
      }
      plannedProband.activatedAt = new Date();
      await plannedProbandsRepo.save(plannedProband);

      return plannedProband.password;
    }
    return SecureRandomPasswordService.generate();
  }

  /**
   * Creates a new proband or updates an existing one and creates the corresponding account.
   */
  private static async saveProbandAndCreateAccount({
    transactionEM,
    temporaryPassword,
    password,
    pseudonym,
    study,
    newProbandData,
    existingIdsProband,
    usePlannedProband,
  }: SaveProbandAndCreateAccountParams): Promise<{
    probandCreated: boolean;
    newProband: Proband;
  }> {
    const probandRepo = transactionEM.getRepository(Proband);
    let probandCreated = false;
    let newProband: Proband;
    if (usePlannedProband && newProbandData.ids) {
      // proband already exists so update proband with IDS
      if (!existingIdsProband) {
        throw new ParticipantNotFoundError(
          'The proband could not be found by the given ids'
        );
      }
      // change pseudonym from ids to pseudonym
      await probandRepo
        .update(
          { pseudonym: existingIdsProband.pseudonym },
          {
            pseudonym: pseudonym,
          }
        )
        .catch((e) => {
          throw new ProbandSaveError('could not update the proband', e);
        });
      existingIdsProband.pseudonym = pseudonym;
      newProband = existingIdsProband;
    } else {
      // create proband
      if (newProbandData.ids && existingIdsProband) {
        throw new IdsAlreadyExistsError('The ids is already assigned');
      }
      newProband = probandRepo.create({
        pseudonym: pseudonym,
        status: ProbandStatus.ACTIVE,
      });
      probandCreated = true;
    }

    // Apply compliance and other data
    newProband.complianceContact = true;
    newProband.complianceBloodsamples =
      newProbandData.complianceBloodsamples ?? false;
    newProband.complianceLabresults =
      newProbandData.complianceLabresults ?? false;
    newProband.complianceSamples = newProbandData.complianceSamples ?? false;
    newProband.studyCenter = newProbandData.studyCenter ?? null;
    newProband.examinationWave = newProbandData.examinationWave ?? null;
    newProband.ids = newProbandData.ids ?? null;
    newProband.study = study;
    newProband.origin = newProbandData.origin;
    newProband.isTestProband = newProbandData.isTestProband ?? false;

    await probandRepo.save(newProband).catch((e) => {
      throw new ProbandSaveError('could not create the proband', e);
    });

    await ProbandAccountService.createProbandAccount(
      newProband.pseudonym,
      newProband.study.name,
      password,
      temporaryPassword
    );
    return { probandCreated, newProband };
  }

  private static async getProband(
    where: FindOptionsWhere<Proband>
  ): Promise<ProbandDto> {
    return this.mapProbandToProbandDto(
      await dataSource.getRepository(Proband).findOneOrFail({
        where,
        loadRelationIds: {
          relations: ['study'],
          disableMixedMap: true,
        },
      })
    );
  }

  /**
   * Returns the name of the study a proband or null if the proband does not exist.
   */
  private static async getStudyNameByProband(
    pseudonym: string,
    entityManager = dataSource.manager
  ): Promise<string | null> {
    const proband = await entityManager
      .getRepository(Proband)
      .createQueryBuilder()
      .where('pseudonym = :pseudonym', { pseudonym })
      .select('study')
      .getRawOne<{ study: string }>();

    return proband?.study ?? null;
  }

  private static async deleteWithTransaction(
    pseudonym: string,
    deletionType: ProbandDeletionType,
    options: RepositoryOptions
  ): Promise<void> {
    const studyName = await this.getStudyNameByProband(pseudonym);

    if (!studyName) {
      throw new ParticipantDeleteError(
        `The participant ${pseudonym} was not found`
      );
    }

    await postgresqlHelper.deleteProbandData(pseudonym, deletionType, options);

    await ProbandAccountService.deleteProbandAccount(pseudonym, false);

    await messageQueueService.sendProbandDeleted(
      pseudonym,
      deletionType,
      studyName
    );
  }

  private static async generatePseudonym(study: Study): Promise<string> {
    if (!study.pseudonymPrefix) {
      throw new CannotGeneratePseudonymError(
        `study is missing pseudonymPrefix`
      );
    }

    if (!study.pseudonymSuffixLength) {
      throw new CannotGeneratePseudonymError(
        `study is missing pseudonymSuffixLength`
      );
    }

    return await generateRandomPseudonym(
      study.pseudonymPrefix,
      study.pseudonymSuffixLength
    );
  }

  private static async updateAuthServerUsername(
    username: string,
    newUsername: string
  ): Promise<void> {
    try {
      await ProbandAccountService.updateUsername(username, newUsername);
    } catch (e) {
      throw new CannotUpdateAuthserverUsername('could not update username', e);
    }
  }

  private static async logoutUser(username: string): Promise<void> {
    try {
      await ProbandAccountService.logoutUser(username);
    } catch (e) {
      throw new AccountLogoutError('logging user out failed', e);
    }
  }

  private static async convertArrayToCSV(
    data: ProbandDataForExportDto[]
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      stringify(data, { header: true, delimiter: ';' }, (err, output) => {
        if (err) {
          if (err instanceof Error) {
            reject(err);
          } else {
            reject(
              new Error('Error at converting array to csv using stringify')
            );
          }
        } else {
          resolve(output);
        }
      });
    });
  }
}
