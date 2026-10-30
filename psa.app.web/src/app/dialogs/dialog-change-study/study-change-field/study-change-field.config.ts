/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ChangeableStudy } from '../../../psa.app.core/models/study';

export interface StudyChangeFieldConfig {
  studyKey: keyof ChangeableStudy;
  type: 'text' | 'number' | 'checkbox';
  labelKey: string;
  errorKeys?: Map<string, string>;
}

export const STUDY_CHANGE_FIELDS: StudyChangeFieldConfig[] = [
  {
    studyKey: 'description',
    type: 'text',
    labelKey: 'STUDIES.DESCRIPTION',
  },
  {
    studyKey: 'sample_prefix',
    type: 'text',
    labelKey: 'STUDIES.SAMPLE_PREFIX',
  },
  {
    studyKey: 'sample_suffix_length',
    type: 'number',
    labelKey: 'STUDIES.SAMPLE_SUFFIX_LENGTH',
  },
  {
    studyKey: 'pseudonym_prefix',
    type: 'text',
    labelKey: 'STUDIES.PSEUDONYM_PREFIX',
    errorKeys: new Map([['invalidPrefix', 'STUDIES.INVALID_PSEUDONYM_PREFIX']]),
  },
  {
    studyKey: 'pseudonym_suffix_length',
    type: 'number',
    labelKey: 'STUDIES.PSEUDONYM_SUFFIX_LENGTH',
    errorKeys: new Map([['min', 'DIALOG.MIN_PSEUDONYM_SUFFIX_LENGTH']]),
  },
  {
    studyKey: 'has_rna_samples',
    type: 'checkbox',
    labelKey: 'STUDIES.HAS_RNA_SAMPLES',
  },
  {
    studyKey: 'has_answers_notify_feature',
    type: 'checkbox',
    labelKey: 'STUDIES.HAS_ANSWERS_NOTIFY_FEATURE',
  },
  {
    studyKey: 'has_answers_notify_feature_by_mail',
    type: 'checkbox',
    labelKey: 'STUDIES.HAS_ANSWERS_NOTIFY_FEATURE_BY_MAIL',
  },
  {
    studyKey: 'has_information_portal_enabled',
    type: 'checkbox',
    labelKey: 'STUDIES.HAS_INFORMATION_PORTAL_ENABLED',
  },
  {
    studyKey: 'has_four_eyes_opposition',
    type: 'checkbox',
    labelKey: 'STUDIES.HAS_FOUR_EYES_OPPOSITION',
  },
  {
    studyKey: 'has_partial_opposition',
    type: 'checkbox',
    labelKey: 'STUDIES.HAS_PARTIAL_OPPOSITION',
  },
  {
    studyKey: 'has_total_opposition',
    type: 'checkbox',
    labelKey: 'STUDIES.HAS_TOTAL_OPPOSITION',
  },
  {
    studyKey: 'has_compliance_opposition',
    type: 'checkbox',
    labelKey: 'STUDIES.HAS_COMPLIANCE_OPPOSITION',
  },
  {
    studyKey: 'has_logging_opt_in',
    type: 'checkbox',
    labelKey: 'STUDIES.HAS_LOGGING_OPT_IN',
  },
] as const;
