/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  inject,
  OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { ErrorStateMatcher } from '@angular/material/core';
import {
  MAT_DIALOG_DATA,
  MatDialogRef,
  MatDialogModule,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslateModule } from '@ngx-translate/core';

import { AlertService } from '../../_services/alert.service';
import { CurrentUser } from '../../_services/current-user.service';
import { LoadingSpinnerModule } from '../../features/loading-spinner/loading-spinner.module';
import { isSpecificHttpError } from '../../psa.app.core/models/specificHttpError';
import { Study } from '../../psa.app.core/models/study';
import { UserService } from '../../psa.app.core/providers/user-service/user.service';

import {
  maxAllowedAccountsCountLimit,
  requireMaxAllowedAccountsCountForOpenSelfRegistration,
} from './study-form-validators';

export interface DialogStudyData {
  name?: string;
}

/**
 * Reactive form shape for the study dialog.
 * One control per field the create/update endpoints persist.
 */
export interface StudyForm {
  name: FormControl<string | null>;
  description: FormControl<string | null>;
  pm_email: FormControl<string | null>;
  hub_email: FormControl<string | null>;
  pseudonym_prefix: FormControl<string | null>;
  pseudonym_suffix_length: FormControl<number | null>;
  has_information_portal_enabled: FormControl<boolean>;
  has_required_totp: FormControl<boolean>;
  has_open_self_registration: FormControl<boolean>;
  max_allowed_accounts_count: FormControl<number | null>;
}

/** Payload for the create/update study endpoints. */
export type StudyPayload = {
  [K in keyof StudyForm]: StudyForm[K] extends FormControl<infer V> ? V : never;
};

const minPseudonymSuffixLength = 2;

@Component({
  selector: 'app-study-dialog',
  templateUrl: 'study-dialog.html',
  styleUrls: ['study-dialog.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatCheckboxModule,
    MatButtonModule,
    LoadingSpinnerModule,
  ],
})
export class DialogStudyComponent implements OnInit {
  private readonly dialogRef =
    inject<MatDialogRef<DialogStudyComponent>>(MatDialogRef);
  private readonly existingStudy = inject<DialogStudyData>(MAT_DIALOG_DATA);
  private readonly alertService = inject(AlertService);
  private readonly userService = inject(UserService);
  private readonly user = inject(CurrentUser);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  public readonly form = new FormGroup<StudyForm>(
    {
      name: new FormControl(null, Validators.required),
      description: new FormControl(null, Validators.required),
      pm_email: new FormControl(null, Validators.email),
      hub_email: new FormControl(null, Validators.email),
      pseudonym_prefix: new FormControl(null),
      pseudonym_suffix_length: new FormControl(
        null,
        Validators.min(minPseudonymSuffixLength)
      ),
      has_information_portal_enabled: new FormControl(false, {
        nonNullable: true,
      }),
      has_required_totp: new FormControl(true, { nonNullable: true }),
      has_open_self_registration: new FormControl(false, { nonNullable: true }),
      max_allowed_accounts_count: new FormControl(null),
    },
    {
      validators: [
        requireMaxAllowedAccountsCountForOpenSelfRegistration,
        maxAllowedAccountsCountLimit,
      ],
    }
  );

  // Toggled around the create/update request so the dialog shows a spinner
  // and disables the submit button while the study is being saved.
  public isLoading = false;

  // These fields are immutable here (changed only via the four-eyes flow by a Forscher).
  // They are shown to the SysAdmin for reference but kept out of the form so they never reach the create/update payload.
  public readonlyFields: Pick<
    Study,
    'sample_prefix' | 'sample_suffix_length' | 'has_rna_samples'
  > = {};

  // Surfaces the cross-field recruitment-limit errors (kept on the form group)
  // as a normal <mat-error> on the max-allowed-accounts field.
  public readonly maxAllowedAccountsErrorMatcher: ErrorStateMatcher = {
    isErrorState: (control) =>
      (control?.invalid === true ||
        this.form.hasError(
          'requireMaxAllowedAccountsCountForOpenSelfRegistration'
        ) ||
        this.form.hasError('maxRecruitmentLimit')) &&
      (control?.touched === true || control?.dirty === true),
  };

  public constructor() {
    // The invalid-prefix error comes from the backend, so it is not
    // re-evaluated by validators. Clear it once the user edits the prefix
    // again, otherwise it would stick after the value is corrected.
    this.form.controls.pseudonym_prefix.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const control = this.form.controls.pseudonym_prefix;
        if (control.hasError('invalidPrefix')) {
          // Drop only the backend-set error, keeping any other validator
          // errors on the field intact.
          const remaining = { ...control.errors };
          delete remaining['invalidPrefix'];
          control.setErrors(Object.keys(remaining).length ? remaining : null);
        }
      });
  }

  public ngOnInit(): void {
    void this.initialize();
  }

  public get isEditMode(): boolean {
    return Boolean(this.existingStudy.name);
  }

  public onCancel(): void {
    this.dialogRef.close();
  }

  public async submit(): Promise<void> {
    const study = this.buildPayload();
    this.isLoading = true;
    this.changeDetectorRef.markForCheck();
    try {
      let result: Study;
      // A set name means the study exists and is updated; otherwise it is
      // created and its generated name is kept for the follow-up reload.
      const existingName = this.existingStudy.name;
      if (existingName) {
        result = await this.userService.putStudy(existingName, study);
      } else {
        result = await this.userService.postStudy(study);
        this.existingStudy.name = result.name;
      }
      this.initForm(result);
      this.dialogRef.close(result);
    } catch (err) {
      // The backend validates the pseudonym prefix; surface that rejection
      // inline on the field instead of as a global alert.
      if (this.isInvalidPseudonymPrefixError(err)) {
        this.form.controls.pseudonym_prefix.setErrors({ invalidPrefix: true });
        this.form.controls.pseudonym_prefix.markAsTouched();
        return;
      }
      this.alertService.errorObject(err as Error);
    } finally {
      this.isLoading = false;
      this.changeDetectorRef.markForCheck();
    }
  }

  private async initialize(): Promise<void> {
    // Creating and updating studies is SysAdmin-only; Forscher use the
    // four-eyes pending-study-change flow. Backs up the role-gated opener.
    if (!this.user.hasRole('SysAdmin')) {
      this.alertService.errorMessage('STUDIES.MISSING_PERMISSION');
      this.dialogRef.close();
      return;
    }

    try {
      const existingName = this.existingStudy.name;
      const study = existingName
        ? await this.userService.getStudy(existingName)
        : {};
      this.initForm(study);
    } catch (err) {
      this.alertService.errorObject(err as Error);
    }
  }

  private isInvalidPseudonymPrefixError(err: unknown): boolean {
    return (
      isSpecificHttpError(err) &&
      err.error.errorCode === 'STUDY.INVALID_PSEUDONYM_PREFIX'
    );
  }

  private buildPayload(): StudyPayload {
    const raw = this.form.getRawValue();
    return {
      ...raw,
      // Only meaningful while open self-registration is on.
      max_allowed_accounts_count: raw.has_open_self_registration
        ? raw.max_allowed_accounts_count
        : null,
    };
  }

  private initForm(study: Partial<Study>): void {
    this.readonlyFields = {
      sample_prefix: study.sample_prefix,
      sample_suffix_length: study.sample_suffix_length,
      has_rna_samples: study.has_rna_samples,
    };

    this.form.reset({
      name: study.name ?? null,
      description: study.description ?? null,
      pm_email: study.pm_email ?? null,
      hub_email: study.hub_email ?? null,
      pseudonym_prefix: study.pseudonym_prefix ?? null,
      pseudonym_suffix_length: study.pseudonym_suffix_length ?? null,
      has_information_portal_enabled:
        study.has_information_portal_enabled ?? false,
      has_required_totp: study.has_required_totp ?? true,
      has_open_self_registration: study.has_open_self_registration ?? false,
      max_allowed_accounts_count: study.max_allowed_accounts_count ?? null,
    });

    // The recruitment limit may not drop below the already-recruited count or
    // the current configured maximum; both depend on the loaded study.
    this.form.controls.max_allowed_accounts_count.setValidators(
      Validators.min(
        Math.max(
          study.accounts_count ?? 0,
          study.max_allowed_accounts_count ?? 0
        )
      )
    );
    this.form.controls.max_allowed_accounts_count.updateValueAndValidity();

    // The study name is the immutable identifier once the study exists.
    if (this.isEditMode) {
      this.form.controls.name.disable();
    } else {
      this.form.controls.name.enable();
    }

    // The form is filled after an awaited fetch, so OnPush needs an explicit
    // check to render it.
    this.changeDetectorRef.markForCheck();
  }
}
