/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/**
 * Adds the study config flag "has_information_portal_enabled" (story #125).
 * Set boolean columns of studies to NOT NULL.
 * Drop the defaults of sample_prefix and pseudonym_prefix.
 * That aligns the declaration with the expectations from pending_study_changes.
 */

const hasInformationPortalEnabled = new TableColumn({
  name: 'has_information_portal_enabled',
  type: 'boolean',
  isNullable: false,
  default: false,
});

const hasInformationPortalEnabledFrom = new TableColumn({
  name: 'has_information_portal_enabled_from',
  type: 'boolean',
  isNullable: false,
  default: false,
});

const hasInformationPortalEnabledTo = new TableColumn({
  name: 'has_information_portal_enabled_to',
  type: 'boolean',
  isNullable: false,
  default: false,
});

const studiesColumnsWithDefault = [
  { name: 'status', defaultSql: `'active'` },
  { name: 'has_rna_samples', defaultSql: 'true' },
  { name: 'has_answers_notify_feature', defaultSql: 'false' },
  { name: 'has_answers_notify_feature_by_mail', defaultSql: 'false' },
  { name: 'has_four_eyes_opposition', defaultSql: 'true' },
  { name: 'has_partial_opposition', defaultSql: 'true' },
  { name: 'has_total_opposition', defaultSql: 'true' },
  { name: 'has_compliance_opposition', defaultSql: 'true' },
  { name: 'has_logging_opt_in', defaultSql: 'false' },
] as const;

export class AddHasInformationPortalEnabled1781037754000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add the columns to the studies table
    await queryRunner.addColumn('studies', hasInformationPortalEnabled);
    // Add the columns to the pending_study_changes table (first with default, to fill existing rows, then drop the default)
    await queryRunner.addColumn(
      'pending_study_changes',
      hasInformationPortalEnabledFrom
    );
    await queryRunner.addColumn(
      'pending_study_changes',
      hasInformationPortalEnabledTo
    );
    await queryRunner.query(
      `ALTER TABLE pending_study_changes ALTER COLUMN has_information_portal_enabled_from DROP DEFAULT`
    );
    await queryRunner.query(
      `ALTER TABLE pending_study_changes ALTER COLUMN has_information_portal_enabled_to DROP DEFAULT`
    );
    // Use stricter type for the studies columns by setting them to NOT NULL
    for (const column of studiesColumnsWithDefault) {
      // We checked the stages and there were no NULL rows, so this line should not change a thing. But we leave it to prevent any Breaking Update.
      await queryRunner.query(
        `UPDATE studies SET ${column.name} = ${column.defaultSql} WHERE ${column.name} IS NULL`
      );
      await queryRunner.query(
        `ALTER TABLE studies ALTER COLUMN ${column.name} SET NOT NULL`
      );
    }

    // Drop the defaults of sample_prefix, sample_suffix_length, pseudonym_prefix and pseudonym_suffix_length
    await queryRunner.query(
      `ALTER TABLE studies ALTER COLUMN sample_prefix DROP DEFAULT`
    );
    await queryRunner.query(
      `ALTER TABLE studies ALTER COLUMN sample_suffix_length DROP DEFAULT`
    );
    await queryRunner.query(
      `ALTER TABLE studies ALTER COLUMN pseudonym_prefix DROP DEFAULT`
    );
    await queryRunner.query(
      `ALTER TABLE studies ALTER COLUMN pseudonym_suffix_length DROP DEFAULT`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE studies ALTER COLUMN sample_prefix SET DEFAULT 'ZIFCO'`
    );
    await queryRunner.query(
      `ALTER TABLE studies ALTER COLUMN sample_suffix_length SET DEFAULT 10`
    );
    await queryRunner.query(
      `ALTER TABLE studies ALTER COLUMN pseudonym_prefix SET DEFAULT 'PIA'`
    );
    await queryRunner.query(
      `ALTER TABLE studies ALTER COLUMN pseudonym_suffix_length SET DEFAULT 8`
    );
    for (const column of studiesColumnsWithDefault) {
      await queryRunner.query(
        `ALTER TABLE studies ALTER COLUMN ${column.name} DROP NOT NULL`
      );
    }
    await queryRunner.dropColumn('studies', hasInformationPortalEnabled.name);
    await queryRunner.dropColumn(
      'pending_study_changes',
      hasInformationPortalEnabledFrom.name
    );
    await queryRunner.dropColumn(
      'pending_study_changes',
      hasInformationPortalEnabledTo.name
    );
  }
}
