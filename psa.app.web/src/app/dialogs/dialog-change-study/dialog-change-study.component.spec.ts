/*
 * SPDX-FileCopyrightText: 2022 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { HttpErrorResponse } from '@angular/common/http';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { MockComponent, MockProvider } from 'ng-mocks';

import { AlertService } from '../../_services/alert.service';
import { MatSelectSearchComponent } from '../../features/mat-select-search/mat-select-search.component';
import { MatSelectSearchModule } from '../../features/mat-select-search/mat-select-search.module';
import {
  createPendingStudyChange,
  createStudy,
} from '../../psa.app.core/models/instance.helper.spec';
import { ProfessionalAccount } from '../../psa.app.core/models/professionalAccount';
import { AuthService } from '../../psa.app.core/providers/auth-service/auth-service';
import { UserService } from '../../psa.app.core/providers/user-service/user.service';

import {
  DialogChangeStudyComponent,
  DialogChangeStudyData,
} from './dialog-change-study.component';
import { StudyChangeFieldComponent } from './study-change-field/study-change-field.component';

import createSpyObj = jasmine.createSpyObj;
import SpyObj = jasmine.SpyObj;

describe('DialogChangeStudyComponent', () => {
  let fixture: ComponentFixture<DialogChangeStudyComponent>;
  let component: DialogChangeStudyComponent;

  let dialogRef: SpyObj<MatDialogRef<DialogChangeStudyComponent>>;
  let userService: SpyObj<UserService>;
  let authService: SpyObj<AuthService>;
  let dialogData: DialogChangeStudyData;

  beforeEach(async () => {
    dialogRef = createSpyObj<MatDialogRef<DialogChangeStudyComponent>>([
      'close',
    ]);

    userService = createSpyObj<UserService>(['getProfessionalAccounts']);
    userService.getProfessionalAccounts.and.resolveTo([
      {
        username: 'Test-PM2',
        studies: ['Teststudy'],
        role: 'ProbandenManager',
      },
    ]);

    authService = createSpyObj<AuthService>([
      'postPendingStudyChange',
      'putPendingStudyChange',
      'deletePendingStudyChange',
    ]);
    authService.postPendingStudyChange.and.resolveTo();
    authService.putPendingStudyChange.and.resolveTo();
    authService.deletePendingStudyChange.and.resolveTo();

    dialogData = createDialogData();

    await TestBed.configureTestingModule({
      imports: [
        DialogChangeStudyComponent,
        NoopAnimationsModule,
        TranslateModule.forRoot(),
      ],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: dialogData },
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: UserService, useValue: userService },
        { provide: AuthService, useValue: authService },
        MockProvider(AlertService),
      ],
    })
      // Stub the presentational children so the template renders without the
      // real Material select internals, which need a host MatSelect and crash
      // on getLabelId in a unit test.
      .overrideComponent(DialogChangeStudyComponent, {
        remove: {
          imports: [StudyChangeFieldComponent, MatSelectSearchModule],
        },
        add: {
          imports: [
            MockComponent(StudyChangeFieldComponent),
            MockComponent(MatSelectSearchComponent),
          ],
        },
      })
      .compileComponents();
  });

  it('should create', fakeAsync(() => {
    createComponent();

    expect(component).toBeTruthy();
  }));

  it('should call userservice to fetch professional accounts', fakeAsync(() => {
    createComponent();

    expect(userService.getProfessionalAccounts).toHaveBeenCalledOnceWith({
      studyName: 'Teststudy',
      onlyMailAddresses: true,
      filterSelf: true,
      accessLevel: 'admin',
    });
  }));

  it('should initialize filtered users', fakeAsync(() => {
    createComponent();

    const emitted = collectEmittedUsers();
    tick();

    expect(emitted()).toEqual([
      {
        username: 'Test-PM2',
        studies: ['Teststudy'],
        role: 'ProbandenManager',
      },
    ]);
  }));

  it('should create the has_information_portal_enabled_to control from the study', fakeAsync(() => {
    // Arrange
    dialogData.study.has_information_portal_enabled = true;

    // Act
    createComponent();

    // Assert
    const control = component.form.get('has_information_portal_enabled_to');
    expect(control).not.toBeNull();
    expect(control?.value).toBeTrue();
  }));

  describe('filtered users', () => {
    beforeEach(() => {
      userService.getProfessionalAccounts.and.resolveTo([
        { username: 'alice@example.com', studies: [], role: 'Forscher' },
        { username: 'bob@example.com', studies: [], role: 'Forscher' },
      ]);
    });

    it('should narrow the users by the search term', fakeAsync(() => {
      createComponent();
      const emitted = collectEmittedUsers();

      component.usernameFilterCtrl.setValue('ALICE');
      tick();

      expect(emitted().map((user) => user.username)).toEqual([
        'alice@example.com',
      ]);
    }));

    it('should emit all users when the search term is empty', fakeAsync(() => {
      createComponent();
      const emitted = collectEmittedUsers();

      tick();

      expect(emitted().length).toBe(2);
    }));

    it('should alert and emit an empty list when loading users fails', fakeAsync(() => {
      userService.getProfessionalAccounts.and.rejectWith('boom');
      const alertService = TestBed.inject(AlertService);
      createComponent();
      const emitted = collectEmittedUsers();

      tick();

      expect(emitted()).toEqual([]);
      expect(alertService.errorObject).toHaveBeenCalledTimes(1);
    }));
  });

  describe('request mode (no pending change)', () => {
    it('should add a required requested_for control', fakeAsync(() => {
      createComponent();

      const control = component.form.get('requested_for');
      expect(control).not.toBeNull();
      expect(control?.hasError('required')).toBeTrue();
    }));

    it('should send study_id and the form values when confirming', fakeAsync(() => {
      dialogData.study.name = 'Teststudy';
      createComponent();

      void component.confirmSelection();
      tick();

      expect(authService.postPendingStudyChange).toHaveBeenCalledOnceWith(
        jasmine.objectContaining({ study_id: 'Teststudy' })
      );
      expect(dialogRef.close).toHaveBeenCalledOnceWith('requested');
    }));

    it('should send has_information_portal_enabled_to', fakeAsync(() => {
      // Arrange
      dialogData.study.has_information_portal_enabled = true;
      createComponent();

      // Act
      void component.confirmSelection();
      tick();

      // Assert
      expect(authService.postPendingStudyChange).toHaveBeenCalledOnceWith(
        jasmine.objectContaining({ has_information_portal_enabled_to: true })
      );
    }));

    it('should close with the error when posting fails', fakeAsync(() => {
      authService.postPendingStudyChange.and.rejectWith('post-error');
      createComponent();

      void component.confirmSelection();
      tick();

      expect(dialogRef.close).toHaveBeenCalledOnceWith('post-error');
    }));

    it('should mark the pseudonym prefix field invalid instead of closing on an invalid prefix', fakeAsync(() => {
      authService.postPendingStudyChange.and.rejectWith(
        new HttpErrorResponse({
          status: 422,
          error: {
            error: 'Unprocessable Entity',
            errorCode: 'STUDY.INVALID_PSEUDONYM_PREFIX',
            message: 'The given pseudonym prefix is not valid',
            statusCode: 422,
          },
        })
      );
      createComponent();

      void component.confirmSelection();
      tick();

      expect(
        component.form.get('pseudonym_prefix_to')?.hasError('invalidPrefix')
      ).toBeTrue();
      expect(component.form.get('pseudonym_prefix_to')?.touched).toBeTrue();
      expect(dialogRef.close).not.toHaveBeenCalled();
    }));

    it('should clear the invalid pseudonym prefix error once the field is edited again', fakeAsync(() => {
      authService.postPendingStudyChange.and.rejectWith(
        new HttpErrorResponse({
          status: 422,
          error: {
            error: 'Unprocessable Entity',
            errorCode: 'STUDY.INVALID_PSEUDONYM_PREFIX',
            message: 'The given pseudonym prefix is not valid',
            statusCode: 422,
          },
        })
      );
      createComponent();
      void component.confirmSelection();
      tick();

      component.form.get('pseudonym_prefix_to')?.setValue('NEWPREFIX');
      tick();

      expect(
        component.form.get('pseudonym_prefix_to')?.hasError('invalidPrefix')
      ).toBeFalse();
    }));
  });

  describe('confirmation mode (pending change)', () => {
    const pendingStudyChangeId = 42;

    beforeEach(() => {
      dialogData.study.pendingStudyChange = createPendingStudyChange({
        id: pendingStudyChangeId,
        requested_by: 'forscher@example.com',
      });
    });

    it('should not fetch professional accounts', fakeAsync(() => {
      createComponent();

      expect(userService.getProfessionalAccounts).not.toHaveBeenCalled();
    }));

    it('should disable every study-change control', fakeAsync(() => {
      createComponent();

      for (const field of component.studyChangeFields) {
        expect(component.form.get(`${field.studyKey}_to`)?.disabled)
          .withContext(`${field.studyKey}_to`)
          .toBeTrue();
      }
    }));

    it('should accept the pending change when confirming', fakeAsync(() => {
      createComponent();

      void component.confirmSelection();
      tick();

      expect(authService.putPendingStudyChange).toHaveBeenCalledOnceWith(
        pendingStudyChangeId
      );
      expect(dialogRef.close).toHaveBeenCalledOnceWith('accepted');
    }));

    it('should reject the pending change on onNoClick', fakeAsync(() => {
      createComponent();

      void component.onNoClick();
      tick();

      expect(authService.deletePendingStudyChange).toHaveBeenCalledOnceWith(42);
      expect(dialogRef.close).toHaveBeenCalledOnceWith('rejected');
    }));

    it('should close with the error when rejecting fails', fakeAsync(() => {
      authService.deletePendingStudyChange.and.rejectWith('delete-error');
      createComponent();

      void component.onNoClick();
      tick();

      expect(dialogRef.close).toHaveBeenCalledOnceWith('delete-error');
    }));
  });

  it('should close without a result on cancel', fakeAsync(() => {
    createComponent();

    component.onCancelClick();

    expect(dialogRef.close).toHaveBeenCalledOnceWith();
  }));

  function createComponent(): void {
    fixture = TestBed.createComponent(DialogChangeStudyComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    tick(); // wait for the async account fetch to settle
  }

  // Subscribe once and keep the latest emission; the filtered stream is cold,
  // so a fresh subscription per assertion would restart it from startWith('').
  function collectEmittedUsers(): () => ProfessionalAccount[] {
    let latest: ProfessionalAccount[] = [];
    component.filteredUsers.subscribe((users) => (latest = users));
    return () => latest;
  }

  function createDialogData(): DialogChangeStudyData {
    return {
      study: createStudy({ name: 'Teststudy' }),
    };
  }
});
