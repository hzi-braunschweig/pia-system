/*
 * SPDX-FileCopyrightText: 2025 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { LabResult } from './labResult';

export enum LabResultStatus {
  New = 'new',
  Analyzed = 'analyzed',
  Inactive = 'inactive',
}

export enum StudyStatus {
  Active = 'active',
  Deactivated = 'deactivated',
  DeletionPending = 'deletion_pending',
  Deleted = 'deleted',
}

@Entity()
export class LabObservation {
  @PrimaryGeneratedColumn({ type: 'integer' })
  public id!: number;

  @ManyToOne(() => LabResult)
  @JoinColumn({
    name: 'lab_result_id',
    referencedColumnName: 'id',
  })
  public labResult?: LabResult | null;

  @Column({ type: 'integer', name: 'name_id' })
  public nameId!: number;

  @Column({ type: 'text', nullable: true, name: 'name' })
  public name!: string | null;

  @Column({ type: 'text', nullable: true, name: 'result_value' })
  public resultValue!: string | null;

  @Column({ type: 'text', nullable: true, name: 'comment' })
  public comment!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'date_of_analysis' })
  public dateOfAnalysis!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'date_of_delivery' })
  public dateOfDelivery!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'date_of_announcement' })
  public dateOfAnnouncement!: Date | null;

  @Column({ type: 'text', nullable: true, name: 'lab_name' })
  public labName!: string | null;

  @Column({ type: 'text', nullable: true, name: 'material' })
  public material!: string | null;

  @Column({ type: 'text', nullable: true, name: 'result_string' })
  public resultString!: string | null;

  @Column({ type: 'text', nullable: true, name: 'unit' })
  public unit!: string | null;

  @Column({ type: 'text', nullable: true, name: 'other_unit' })
  public otherUnit!: string | null;

  @Column({ type: 'text', nullable: true, name: 'kit_name' })
  public kitName!: string | null;
}
