/*
 * SPDX-FileCopyrightText: 2022 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

const numericCharactersCount = 10;
// We allow only 10% of the possible pseudonyms as the recruitment limit to
// lower the chance of generating duplicate pseudonyms.
const duplicatePseudonymConflictAvoidRatio = 0.1;

export const requireMaxAllowedAccountsCountForOpenSelfRegistration: ValidatorFn =
  (control: AbstractControl): ValidationErrors | null => {
    const hasOpenSelfRegistration = control.get('has_open_self_registration')
      ?.value as boolean | null | undefined;
    const maxAllowedAccountsCount = control.get('max_allowed_accounts_count')
      ?.value as number | null | undefined;

    return hasOpenSelfRegistration && !maxAllowedAccountsCount
      ? { requireMaxAllowedAccountsCountForOpenSelfRegistration: true }
      : null;
  };

// Cross-field validator: the recruitment limit is bounded by the pseudonym
// suffix length, which is editable in the same form. Reading the sibling
// control keeps the upper limit in sync when the suffix length changes.
export const maxAllowedAccountsCountLimit: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const maxAllowedAccountsCount = control.get('max_allowed_accounts_count')
    ?.value as number | null | undefined;
  const pseudonymSuffixLength = control.get('pseudonym_suffix_length')
    ?.value as number | null | undefined;
  const possiblePseudonymsCount =
    numericCharactersCount ** (pseudonymSuffixLength ?? 0);
  const maxRecruitmentLimit =
    possiblePseudonymsCount * duplicatePseudonymConflictAvoidRatio;

  return maxAllowedAccountsCount &&
    maxAllowedAccountsCount > maxRecruitmentLimit
    ? { maxRecruitmentLimit: true }
    : null;
};
