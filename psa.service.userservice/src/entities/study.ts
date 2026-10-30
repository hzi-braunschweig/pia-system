/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Column, Entity, OneToOne, PrimaryColumn } from 'typeorm';
import { StudyStatus } from '../models/study';
import { PendingStudyChange } from './pendingStudyChange';

@Entity()
export class Study {
  @PrimaryColumn()
  public name!: string;
  @Column({ type: 'text', nullable: true })
  public description!: string | null;
  @Column({ type: 'text', nullable: true })
  public pmEmail!: string | null;
  @Column({ type: 'text', nullable: true })
  public hubEmail!: string | null;
  @Column({ type: 'text', default: 'active' })
  public status!: StudyStatus;
  @Column({ type: 'text', nullable: true })
  public address!: string | null;
  @Column({ type: 'boolean', default: true })
  public hasRnaSamples!: boolean;
  @Column({ type: 'text', nullable: true })
  public samplePrefix!: string | null;
  @Column({ type: 'integer', nullable: true })
  public sampleSuffixLength!: number | null;
  @Column({ type: 'text', nullable: true })
  public pseudonymPrefix!: string | null;
  @Column({ type: 'integer', nullable: true })
  public pseudonymSuffixLength!: number | null;
  @Column({ type: 'boolean', default: false })
  public hasAnswersNotifyFeature!: boolean;
  @Column({ type: 'boolean', default: false })
  public hasAnswersNotifyFeatureByMail!: boolean;
  @Column({ type: 'boolean', default: true })
  public hasFourEyesOpposition!: boolean;
  @Column({ type: 'boolean', default: true })
  public hasPartialOpposition!: boolean;
  @Column({ type: 'boolean', default: true })
  public hasTotalOpposition!: boolean;
  @Column({ type: 'boolean', default: true })
  public hasComplianceOpposition!: boolean;
  @Column({ type: 'boolean', default: false })
  public hasLoggingOptIn!: boolean;
  @Column({ type: 'boolean', default: false })
  public hasInformationPortalEnabled!: boolean;

  // Inverse side; the FK (study_id) lives on PendingStudyChange.
  @OneToOne(
    () => PendingStudyChange,
    (pendingStudyChange) => pendingStudyChange.study
  )
  public pendingStudyChange?: PendingStudyChange | null;
}
