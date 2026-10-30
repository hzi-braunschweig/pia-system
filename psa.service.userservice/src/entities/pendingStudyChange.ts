/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Study } from './study';

@Entity()
export class PendingStudyChange {
  @PrimaryGeneratedColumn()
  public id!: number;
  @Column({ type: 'text' })
  public requestedBy!: string;
  @Column({ type: 'text' })
  public requestedFor!: string;
  @Column({ type: 'text', name: 'study_id' })
  public studyId!: string;
  @Column({ type: 'text', nullable: true })
  public descriptionFrom!: string | null;
  @Column({ type: 'text', nullable: true })
  public descriptionTo!: string | null;
  @Column({ type: 'boolean' })
  public hasRnaSamplesFrom!: boolean;
  @Column({ type: 'boolean' })
  public hasRnaSamplesTo!: boolean;
  @Column({ type: 'text', nullable: true })
  public samplePrefixFrom!: string | null;
  @Column({ type: 'text', nullable: true })
  public samplePrefixTo!: string | null;
  @Column({ type: 'integer', nullable: true })
  public sampleSuffixLengthFrom!: number | null;
  @Column({ type: 'integer', nullable: true })
  public sampleSuffixLengthTo!: number | null;
  @Column({ type: 'text', nullable: true })
  public pseudonymPrefixFrom!: string | null;
  @Column({ type: 'text', nullable: true })
  public pseudonymPrefixTo!: string | null;
  @Column({ type: 'integer', nullable: true })
  public pseudonymSuffixLengthFrom!: number | null;
  @Column({ type: 'integer', nullable: true })
  public pseudonymSuffixLengthTo!: number | null;
  @Column({ type: 'boolean' })
  public hasAnswersNotifyFeatureFrom!: boolean;
  @Column({ type: 'boolean' })
  public hasAnswersNotifyFeatureTo!: boolean;
  @Column({ type: 'boolean' })
  public hasAnswersNotifyFeatureByMailFrom!: boolean;
  @Column({ type: 'boolean' })
  public hasAnswersNotifyFeatureByMailTo!: boolean;
  @Column({ type: 'boolean' })
  public hasFourEyesOppositionFrom!: boolean;
  @Column({ type: 'boolean' })
  public hasFourEyesOppositionTo!: boolean;
  @Column({ type: 'boolean' })
  public hasPartialOppositionFrom!: boolean;
  @Column({ type: 'boolean' })
  public hasPartialOppositionTo!: boolean;
  @Column({ type: 'boolean' })
  public hasTotalOppositionFrom!: boolean;
  @Column({ type: 'boolean' })
  public hasTotalOppositionTo!: boolean;
  @Column({ type: 'boolean' })
  public hasComplianceOppositionFrom!: boolean;
  @Column({ type: 'boolean' })
  public hasComplianceOppositionTo!: boolean;
  @Column({ type: 'boolean' })
  public hasLoggingOptInFrom!: boolean;
  @Column({ type: 'boolean' })
  public hasLoggingOptInTo!: boolean;
  @Column({ type: 'boolean', default: false })
  public hasInformationPortalEnabledFrom!: boolean;
  @Column({ type: 'boolean', default: false })
  public hasInformationPortalEnabledTo!: boolean;

  // Read-only navigation; studyId owns the study_id column; changes to the study will not be persisted.
  @OneToOne(() => Study, (study) => study.pendingStudyChange)
  @JoinColumn({ name: 'study_id', referencedColumnName: 'name' })
  public study?: Study;
}
