/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

export interface ChangeableStudy {
  description: string;
  sample_prefix: string | null;
  sample_suffix_length: number | null;
  pseudonym_prefix: string | null;
  pseudonym_suffix_length: number | null;
  has_rna_samples: boolean;
  has_answers_notify_feature: boolean;
  has_answers_notify_feature_by_mail: boolean;
  has_four_eyes_opposition: boolean;
  has_partial_opposition: boolean;
  has_total_opposition: boolean;
  has_compliance_opposition: boolean;
  has_logging_opt_in: boolean;
  has_information_portal_enabled: boolean;
}

export type PendingStudyChangeTo = {
  [K in Extract<
    keyof ChangeableStudy,
    string
  > as `${K}_to`]: ChangeableStudy[K];
};

export type PendingStudyChangeRequest = {
  requested_for: string;
  study_id: string;
} & Partial<PendingStudyChangeTo>;

export type PendingStudyChangeFrom = {
  [K in Extract<
    keyof ChangeableStudy,
    string
  > as `${K}_from`]: ChangeableStudy[K];
};

export interface PendingStudyChange
  extends PendingStudyChangeFrom,
    PendingStudyChangeTo {
  id: number;
  requested_by: string;
  requested_for: string; // email
  study_id: string;
}

export interface Study {
  name: string;
  description: string;
  proband_realm_group_id?: string | null;
  pm_email: string;
  hub_email: string;
  status: StudyStatus;
  has_rna_samples?: boolean;
  sample_prefix?: string;
  sample_suffix_length?: number;
  pseudonym_prefix?: string;
  pseudonym_suffix_length?: number;
  has_open_self_registration: boolean;
  max_allowed_accounts_count: number | null;
  accounts_count?: number;
  has_answers_notify_feature: boolean;
  has_answers_notify_feature_by_mail: boolean;
  has_four_eyes_opposition: boolean;
  has_partial_opposition: boolean;
  has_total_opposition: boolean;
  has_compliance_opposition: boolean;
  has_logging_opt_in: boolean;
  has_information_portal_enabled: boolean;
  has_required_totp: boolean;
  pendingStudyChange: PendingStudyChange | null;
}

export type StudyStatus = 'active' | 'deletion_pending' | 'deleted';
