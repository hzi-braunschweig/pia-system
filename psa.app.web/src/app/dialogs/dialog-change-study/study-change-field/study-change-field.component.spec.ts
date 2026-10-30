/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule, TranslatePipe } from '@ngx-translate/core';
import { MockPipe } from 'ng-mocks';

import {
  createPendingStudyChange,
  createStudy,
} from '../../../psa.app.core/models/instance.helper.spec';
import { Study } from '../../../psa.app.core/models/study';

import { StudyChangeFieldComponent } from './study-change-field.component';
import { StudyChangeFieldConfig } from './study-change-field.config';

describe('StudyChangeFieldComponent', () => {
  let fixture: ComponentFixture<StudyChangeFieldComponent>;
  let component: StudyChangeFieldComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        StudyChangeFieldComponent,
        NoopAnimationsModule,
        TranslateModule.forRoot(),
      ],
      declarations: [MockPipe(TranslatePipe, (value) => value)],
    }).compileComponents();
  });

  it('should render a text input for a text field', () => {
    render(textConfig(), createStudy());

    expect(queryFormField()).not.toBeNull();
    expect(queryTextInput()?.type).toBe('text');
    expect(queryCheckbox()).toBeNull();
  });

  it('should render a number input for a number field', () => {
    render(numberConfig(), createStudy());

    expect(queryTextInput()?.type).toBe('number');
  });

  it('should render a checkbox for a checkbox field', () => {
    render(checkboxConfig(), createStudy());

    expect(queryCheckbox()).not.toBeNull();
    expect(queryFormField()).toBeNull();
  });

  it('should expose the matching control from the form', () => {
    const { control } = render(textConfig(), createStudy());

    expect(component.control()).toBe(control);
  });

  describe('without a pending change', () => {
    it('should not flag a change', () => {
      render(textConfig(), createStudy({ description: 'a' }));

      expect(component.hasChange()).toBeFalse();
    });
  });

  describe('with a pending change', () => {
    it('should flag a change when current and pending values differ', () => {
      const study = createStudy({
        description: 'old',
        pendingStudyChange: createPendingStudyChange({ description_to: 'new' }),
      });
      render(textConfig(), study);

      expect(component.currentValue()).toBe('old');
      expect(component.pendingValue()).toBe('new');
      expect(component.hasChange()).toBeTrue();
    });

    it('should not flag a change when the values are equal', () => {
      const study = createStudy({
        description: 'same',
        pendingStudyChange: createPendingStudyChange({
          description_to: 'same',
        }),
      });
      render(textConfig(), study);

      expect(component.hasChange()).toBeFalse();
    });
  });

  it('should show a mat-error for a configured error key when the control is invalid', () => {
    const config: StudyChangeFieldConfig = {
      studyKey: 'pseudonym_suffix_length',
      type: 'number',
      labelKey: 'STUDIES.PSEUDONYM_SUFFIX_LENGTH',
      errorKeys: new Map([['min', 'DIALOG.MIN_PSEUDONYM_SUFFIX_LENGTH']]),
    };
    render(config, createStudy(), new FormControl(1, Validators.min(2)));

    expect(queryError()?.textContent).toContain(
      'DIALOG.MIN_PSEUDONYM_SUFFIX_LENGTH'
    );
  });

  function render(
    config: StudyChangeFieldConfig,
    study: Study,
    control: FormControl = new FormControl(null)
  ): {
    config: StudyChangeFieldConfig;
    control: FormControl;
  } {
    fixture = TestBed.createComponent(StudyChangeFieldComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('config', config);
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('study', study);
    fixture.detectChanges();
    return { config, control };
  }

  function nativeElement(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function queryTextInput(): HTMLInputElement | null {
    return nativeElement().querySelector('input[matInput]');
  }

  function queryFormField(): HTMLElement | null {
    return nativeElement().querySelector('mat-form-field');
  }

  function queryCheckbox(): HTMLElement | null {
    return nativeElement().querySelector('mat-checkbox');
  }

  function queryError(): HTMLElement | null {
    return nativeElement().querySelector('mat-error');
  }

  function textConfig(): StudyChangeFieldConfig {
    return {
      studyKey: 'description',
      type: 'text',
      labelKey: 'STUDIES.DESCRIPTION',
    };
  }

  function numberConfig(): StudyChangeFieldConfig {
    return {
      studyKey: 'sample_suffix_length',
      type: 'number',
      labelKey: 'STUDIES.SAMPLE_SUFFIX_LENGTH',
    };
  }

  function checkboxConfig(): StudyChangeFieldConfig {
    return {
      studyKey: 'has_rna_samples',
      type: 'checkbox',
      labelKey: 'STUDIES.HAS_RNA_SAMPLES',
    };
  }
});
