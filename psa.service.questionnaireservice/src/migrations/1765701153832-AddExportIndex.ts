/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { MigrationInterface, QueryRunner, TableIndex } from 'typeorm';

/**
 * is used to speedup wasExternalConditionMet significantly
 * and therefore make the export usable for larger studies with many conditions
 */
export class AddExportIndex1765701153832 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createIndex(
      'questionnaire_instances',
      new TableIndex({
        name: 'questionnaire_instances_export_conditions_idx',
        columnNames: ['user_id', 'questionnaire_id', 'questionnaire_version'],
      })
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex(
      'questionnaire_instances',
      new TableIndex({
        name: 'questionnaire_instances_export_conditions_idx',
        columnNames: ['user_id', 'questionnaire_id', 'questionnaire_version'],
      })
    );
  }
}
