/*
 * SPDX-FileCopyrightText: 2022 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import Joi from 'joi';
import { dataSource } from '../db';
import { Study } from '../entities/study';
import { assert } from 'ts-essentials';
import { StudyService } from '../services/studyService';

const numericCharactersCount = 10;
const defaultPseudonymSuffixLength = 8; // configured at studies table schema
const minPseudonymSuffixLength = 2;
const duplicatePseudonymConflictAvoidRatio = 0.1;

/**
 * Payload accepted by the create (POST) and update (PUT) study admin
 * endpoints, in the snake_case wire format the clients send. Clients may omit
 * the fields that carry a default in studyPayloadValidation; Joi fills them in,
 * so every field is present (the defaulted ones as null/false) after
 * validation — hence none are optional here.
 */
export interface StudyRequestPayload {
  name: string;
  description: string;
  pm_email: string | null;
  hub_email: string | null;
  has_open_self_registration: boolean;
  has_required_totp: boolean;
  pseudonym_prefix: string | null;
  pseudonym_suffix_length: number | null;
  max_allowed_accounts_count: number | null;
  has_information_portal_enabled: boolean;
}

export interface StudyRequestParams {
  studyName: string;
}

/**
 * Validates, whether "max_allowed_accounts_count" is neither negative
 * nor it is lower than the currently configured value
 */
function assertMaxAllowedAccountsCountLowerLimit(
  maxAllowedAccountsCount: number,
  currentAccountsCount: number,
  previousMaxAllowedAccountsCount: number
): void {
  const lowerLimit = Math.max(
    currentAccountsCount,
    previousMaxAllowedAccountsCount
  );
  assert(
    maxAllowedAccountsCount >= lowerLimit,
    'value of "max_allowed_accounts_count" may not be negative, lower than the current value or lower than the current accounts count'
  );
}

/**
 * Validates, whether "max_allowed_accounts_count" does not exceed the
 * upper limit based on the pseudonym suffix length
 *
 * When creating a study we want to assure that there
 * are enough pseudonyms which can be generated based
 * on the pseudonym suffix length.
 *
 * We calculate the maximum possible number of pseudonyms
 * and take 10% of those as the threshold. By this we lower
 * the chance of duplicate pseudonyms when generating those
 * randomly.
 */
function assertMaxAllowedAccountsCountUpperLimit(
  maxAllowedAccountsCount: number,
  pseudonymSuffixLength: number | null
): void {
  if (!pseudonymSuffixLength) {
    throw new Error(
      'value of "pseudonym_suffix_length" is required when "max_allowed_accounts_count" is set'
    );
  }
  const upperLimit =
    numericCharactersCount ** pseudonymSuffixLength *
    duplicatePseudonymConflictAvoidRatio;
  assert(
    maxAllowedAccountsCount <= upperLimit,
    'value of "max_allowed_accounts_count" exceeds the maximum allowed value'
  );
}

export const studyParamsValidation = Joi.object<StudyRequestParams, true>({
  studyName: Joi.string()
    .description('the name of the study')
    .required()
    .example('Teststudie1'),
});

export const studyPayloadValidation = Joi.object<StudyRequestPayload, true>({
  name: Joi.string()
    .description('the changed name of the study')
    .required()
    .example('NeueTeststudieGeändert'),
  description: Joi.string()
    .description('the changed description of the study')
    .required()
    .example('Beschreibung der neuen teststudie geändert'),
  pm_email: Joi.string()
    .description('the changed central email address of PM')
    .required()
    .lowercase()
    .allow(null)
    .email()
    .example('pm@pia.de'),
  hub_email: Joi.string()
    .description('central email address of hub lab')
    .required()
    .lowercase()
    .allow(null)
    .email()
    .example('hub@pia.de'),
  pseudonym_prefix: Joi.string()
    .description('the prefix of generated pseudonyms of the study')
    .optional()
    .allow(null)
    .default(null)
    .example('PIA'),
  pseudonym_suffix_length: Joi.number()
    .description('the number of digits of generated pseudonyms of the study')
    .optional()
    .allow(null)
    .min(minPseudonymSuffixLength)
    .default(null)
    .example(defaultPseudonymSuffixLength),
  has_open_self_registration: Joi.boolean()
    .description('if true, a self-registration is possible in the study')
    .required()
    .default(false),
  max_allowed_accounts_count: Joi.number()
    .description('limit of maximum allowed active probands in the study')
    .when('has_open_self_registration', {
      is: true,
      then: Joi.required(),
      otherwise: Joi.valid(null),
    })
    .default(null),
  has_required_totp: Joi.boolean()
    .description(
      'if true totp will be required for all professional users of the study'
    )
    .required()
    .default(true),
  has_information_portal_enabled: Joi.boolean()
    .description(
      'if true, the information portal is shown for participants of the study'
    )
    .optional()
    .default(false),
}).external(async (studyPayload: StudyRequestPayload) => {
  const maxAllowedAccountsCount = studyPayload.max_allowed_accounts_count;
  if (maxAllowedAccountsCount === null) {
    return;
  }
  const existingStudy = await dataSource
    .getRepository(Study)
    .findOneBy({ name: studyPayload.name });
  const currentAccountsCount = existingStudy
    ? await StudyService.getCurrentAccountsCount(studyPayload.name)
    : 0;
  const currentMaxAllowedAccountsCount = existingStudy
    ? (await StudyService.getMaxAllowedAccountsCountOfStudy(
        studyPayload.name
      )) ?? 0
    : 0;
  assertMaxAllowedAccountsCountLowerLimit(
    maxAllowedAccountsCount,
    currentAccountsCount,
    currentMaxAllowedAccountsCount
  );
  assertMaxAllowedAccountsCountUpperLimit(
    maxAllowedAccountsCount,
    studyPayload.pseudonym_suffix_length
  );
}, 'validates, whether "max_allowed_accounts_count" is within the allowed limits');
