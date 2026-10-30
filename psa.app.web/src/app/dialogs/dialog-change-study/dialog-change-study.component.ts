/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { AsyncPipe } from '@angular/common';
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
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { TranslateModule } from '@ngx-translate/core';
import { catchError, combineLatest, from, map, Observable, of } from 'rxjs';
import { shareReplay, startWith } from 'rxjs/operators';

import { AlertService } from '../../_services/alert.service';
import { MatSelectSearchModule } from '../../features/mat-select-search/mat-select-search.module';
import { ProfessionalAccount } from '../../psa.app.core/models/professionalAccount';
import { isSpecificHttpError } from '../../psa.app.core/models/specificHttpError';
import { PendingStudyChangeTo, Study } from '../../psa.app.core/models/study';
import { AuthService } from '../../psa.app.core/providers/auth-service/auth-service';
import { UserService } from '../../psa.app.core/providers/user-service/user.service';

import { StudyChangeFieldComponent } from './study-change-field/study-change-field.component';
import { STUDY_CHANGE_FIELDS } from './study-change-field/study-change-field.config';

const minPseudonymSuffixLength = 2;

export interface DialogChangeStudyData {
  study: Study;
}

type DialogChangeStudyForm = {
  [K in keyof PendingStudyChangeTo]: FormControl<PendingStudyChangeTo[K]>;
} & {
  requested_for: FormControl<string>;
};

@Component({
  selector: 'app-dialog-change-study',
  templateUrl: 'dialog-change-study.component.html',
  styleUrls: ['dialog-change-study.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    TranslateModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatSelectSearchModule,
    StudyChangeFieldComponent,
  ],
})
export class DialogChangeStudyComponent implements OnInit {
  public readonly data = inject<DialogChangeStudyData>(MAT_DIALOG_DATA);
  private readonly dialogRef =
    inject<MatDialogRef<DialogChangeStudyComponent>>(MatDialogRef);
  private readonly alertService = inject(AlertService);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  public readonly studyChangeFields = STUDY_CHANGE_FIELDS;
  public form: FormGroup<DialogChangeStudyForm> =
    new FormGroup<DialogChangeStudyForm>({
      description_to: new FormControl<string>('', {
        nonNullable: true,
      }),
      sample_prefix_to: new FormControl<string | null>(null),
      sample_suffix_length_to: new FormControl<number | null>(null),
      pseudonym_prefix_to: new FormControl<string | null>(null),
      pseudonym_suffix_length_to: new FormControl<number | null>(
        null,
        Validators.min(minPseudonymSuffixLength)
      ),
      has_rna_samples_to: new FormControl<boolean>(true, { nonNullable: true }),
      has_answers_notify_feature_to: new FormControl<boolean>(false, {
        nonNullable: true,
      }),
      has_answers_notify_feature_by_mail_to: new FormControl<boolean>(false, {
        nonNullable: true,
      }),
      has_four_eyes_opposition_to: new FormControl<boolean>(true, {
        nonNullable: true,
      }),
      has_partial_opposition_to: new FormControl<boolean>(true, {
        nonNullable: true,
      }),
      has_total_opposition_to: new FormControl<boolean>(true, {
        nonNullable: true,
      }),
      has_compliance_opposition_to: new FormControl<boolean>(true, {
        nonNullable: true,
      }),
      has_logging_opt_in_to: new FormControl<boolean>(false, {
        nonNullable: true,
      }),
      has_information_portal_enabled_to: new FormControl<boolean>(false, {
        nonNullable: true,
      }),
      requested_for: new FormControl<string>('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    });
  public usernameFilterCtrl = new FormControl<string>('');
  // Only built and read in request mode (no pending change).
  public filteredUsers!: Observable<ProfessionalAccount[]>;

  public constructor() {
    // The invalid-prefix error comes from the backend, so it is not
    // re-evaluated by validators. Clear it once the user edits the prefix
    // again, otherwise it would stick after the value is corrected.
    this.form.controls.pseudonym_prefix_to.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const control = this.form.controls.pseudonym_prefix_to;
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
    const isChangeConfirmation = this.data.study.pendingStudyChange !== null;

    // New change request
    if (!isChangeConfirmation) {
      this.filteredUsers = this.buildFilteredUsers();
    }
    this.initForm(isChangeConfirmation);
  }

  public onCancelClick(): void {
    this.dialogRef.close();
  }

  public async onNoClick(): Promise<void> {
    const pendingStudyChange = this.data.study.pendingStudyChange;
    if (!pendingStudyChange) {
      return;
    }
    try {
      await this.authService.deletePendingStudyChange(pendingStudyChange.id);
      this.dialogRef.close('rejected');
    } catch (err) {
      this.dialogRef.close(err);
    }
  }

  public async confirmSelection(): Promise<void> {
    try {
      if (this.data.study.pendingStudyChange) {
        await this.authService.putPendingStudyChange(
          this.data.study.pendingStudyChange.id
        );
        this.dialogRef.close('accepted');
      } else {
        await this.authService.postPendingStudyChange({
          ...this.form.getRawValue(),
          study_id: this.data.study.name,
        });
        this.dialogRef.close('requested');
      }
    } catch (err) {
      // The backend validates the pseudonym prefix; surface that rejection
      // inline on the field instead of closing the dialog with a result popup.
      if (this.isInvalidPseudonymPrefixError(err)) {
        const control = this.form.controls.pseudonym_prefix_to;
        control.setErrors({ invalidPrefix: true });
        control.markAsTouched();
        this.changeDetectorRef.markForCheck();
        return;
      }
      this.dialogRef.close(err);
    }
  }

  // Users that have admin access to the study and a valid email as username,
  // narrowed live by the search field value.
  private buildFilteredUsers(): Observable<ProfessionalAccount[]> {
    // shareReplay so the fetch and its error alert run once, not once per
    // subscriber of the combined stream.
    const users$ = from(
      this.userService.getProfessionalAccounts({
        studyName: this.data.study.name,
        onlyMailAddresses: true,
        filterSelf: true,
        accessLevel: 'admin',
      })
    ).pipe(
      catchError((err) => {
        this.alertService.errorObject(err as Error);
        return of<ProfessionalAccount[]>([]);
      }),
      shareReplay({ bufferSize: 1, refCount: true })
    );
    const search$ = this.usernameFilterCtrl.valueChanges.pipe(startWith(''));

    return combineLatest([users$, search$]).pipe(
      map(([users, search]) => {
        const term = (search ?? '').toLowerCase();
        return term
          ? users.filter((user) => user.username.toLowerCase().includes(term))
          : users;
      })
    );
  }

  private initForm(isChangeConfirmation: boolean): void {
    this.form.reset({
      description_to: this.data.study.description,
      sample_prefix_to: this.data.study.sample_prefix,
      sample_suffix_length_to: this.data.study.sample_suffix_length,
      pseudonym_prefix_to: this.data.study.pseudonym_prefix,
      pseudonym_suffix_length_to: this.data.study.pseudonym_suffix_length,
      has_rna_samples_to: this.data.study.has_rna_samples,
      has_answers_notify_feature_to: this.data.study.has_answers_notify_feature,
      has_answers_notify_feature_by_mail_to:
        this.data.study.has_answers_notify_feature_by_mail,
      has_four_eyes_opposition_to: this.data.study.has_four_eyes_opposition,
      has_partial_opposition_to: this.data.study.has_partial_opposition,
      has_total_opposition_to: this.data.study.has_total_opposition,
      has_compliance_opposition_to: this.data.study.has_compliance_opposition,
      has_logging_opt_in_to: this.data.study.has_logging_opt_in,
      has_information_portal_enabled_to:
        this.data.study.has_information_portal_enabled,
      requested_for: '',
    });
    if (isChangeConfirmation) {
      for (const control of Object.values(this.form.controls)) {
        control.disable();
      }
    }
  }

  private isInvalidPseudonymPrefixError(err: unknown): boolean {
    return (
      isSpecificHttpError(err) &&
      err.error.errorCode === 'STUDY.INVALID_PSEUDONYM_PREFIX'
    );
  }
}
