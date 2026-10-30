/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { TranslateModule } from '@ngx-translate/core';

import { Study } from '../../../psa.app.core/models/study';

import { StudyChangeFieldConfig } from './study-change-field.config';

@Component({
  selector: 'app-study-change-field',
  templateUrl: './study-change-field.component.html',
  styleUrls: ['./study-change-field.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatCheckboxModule,
  ],
})
export class StudyChangeFieldComponent {
  public readonly config = input.required<StudyChangeFieldConfig>();
  public readonly control = input.required<FormControl>();
  public readonly study = input.required<Study>();

  public readonly currentValue = computed(
    () => this.study()[this.config().studyKey]
  );

  public readonly pendingValue = computed(() => {
    const studyKey = this.config().studyKey;
    return this.study().pendingStudyChange?.[`${studyKey}_to`];
  });

  public readonly hasChange = computed(
    () =>
      Boolean(this.study().pendingStudyChange) &&
      this.pendingValue() !== this.currentValue()
  );
}
