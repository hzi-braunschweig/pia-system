/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { HttpErrorResponse } from '@angular/common/http';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MockBuilder, MockedComponentFixture, MockRender } from 'ng-mocks';

import { AlertService } from '../../_services/alert.service';
import { CurrentUser } from '../../_services/current-user.service';
import { createStudy } from '../../psa.app.core/models/instance.helper.spec';
import { Study } from '../../psa.app.core/models/study';
import { UserService } from '../../psa.app.core/providers/user-service/user.service';

import { DialogStudyComponent } from './study-dialog';

import createSpyObj = jasmine.createSpyObj;
import SpyObj = jasmine.SpyObj;

describe('DialogStudyComponent', () => {
  let fixture: MockedComponentFixture<DialogStudyComponent>;
  let component: DialogStudyComponent;

  let existingStudy: { name?: string };
  let userService: SpyObj<UserService>;
  let user: SpyObj<CurrentUser>;

  beforeEach(async () => {
    // Provider and Services
    existingStudy = {};
    userService = createSpyObj<UserService>('UserService', [
      'getStudy',
      'putStudy',
      'postStudy',
    ]);
    user = createSpyObj<CurrentUser>('CurrentUser', ['hasRole']);
    // The dialog is SysAdmin-only; default to that so the form is built.
    user.hasRole.and.callFake((role) => role === 'SysAdmin');

    // Build Base Module
    await MockBuilder(DialogStudyComponent)
      .mock(AlertService)
      .mock(MAT_DIALOG_DATA, existingStudy)
      .mock(MatDialogRef)
      .mock(UserService, userService)
      // Provide the exact spy instance so per-test hasRole() changes take
      // effect; .mock(CurrentUser, user) would inject an ng-mocks clone.
      .provide({ provide: CurrentUser, useValue: user });
  });

  describe('ngOnInit()', () => {
    it('should initialize an existing study', fakeAsync(() => {
      // Arrange
      existingStudy.name = 'Teststudy';
      userService.getStudy.and.resolveTo(
        createStudy({ name: 'Teststudy', description: 'the description' })
      );

      // Act
      createComponent();

      // Assert
      expect(userService.getStudy).toHaveBeenCalledOnceWith('Teststudy');
      expect(component.isEditMode).toBeTrue();
      expect(component.form.controls.name.value).toEqual('Teststudy');
      expect(component.form.controls.description.value).toEqual(
        'the description'
      );
    }));

    it('should initialize a new study', fakeAsync(() => {
      // Arrange
      existingStudy.name = undefined;

      // Act
      createComponent();

      // Assert
      expect(userService.getStudy).not.toHaveBeenCalled();
      expect(component.isEditMode).toBeFalse();
      expect(component.form.controls.name.value).toEqual(null);
      expect(component.form.controls.description.value).toEqual(null);
    }));

    it('should initialize a new study with has_information_portal_enabled defaulting to false', fakeAsync(() => {
      // Arrange
      existingStudy.name = undefined;

      // Act
      createComponent();

      // Assert
      const control = component.form.controls.has_information_portal_enabled;
      expect(control).not.toBeNull();
      expect(control.value).toEqual(false);
    }));

    it('should keep has_information_portal_enabled editable', fakeAsync(() => {
      // Act
      createComponent();

      // Assert
      expect(
        component.form.controls.has_information_portal_enabled.enabled
      ).toBeTrue();
    }));

    it('should expose sample identifiers and the RNA flag as read-only values', fakeAsync(() => {
      // Arrange
      existingStudy.name = 'Teststudy';
      userService.getStudy.and.resolveTo(
        createStudy({
          sample_prefix: '',
          sample_suffix_length: undefined,
          has_rna_samples: false,
        })
      );

      // Act
      createComponent();

      // Assert
      expect(component.readonlyFields).toEqual({
        sample_prefix: '',
        sample_suffix_length: undefined,
        has_rna_samples: false,
      });
    }));

    it('should not register sample identifiers and the RNA flag as form controls', fakeAsync(() => {
      // Arrange
      existingStudy.name = 'Teststudy';
      userService.getStudy.and.resolveTo(createStudy());

      // Act
      createComponent();

      // Assert
      expect(component.form.get('sample_prefix')).toBeNull();
      expect(component.form.get('sample_suffix_length')).toBeNull();
      expect(component.form.get('has_rna_samples')).toBeNull();
    }));

    it('should initialize the pseudonym fields as editable form controls', fakeAsync(() => {
      // Arrange
      existingStudy.name = 'Teststudy';
      userService.getStudy.and.resolveTo(
        createStudy({ pseudonym_prefix: 'PREFIX', pseudonym_suffix_length: 5 })
      );

      // Act
      createComponent();

      // Assert
      const prefix = component.form.controls.pseudonym_prefix;
      const suffixLength = component.form.controls.pseudonym_suffix_length;
      expect(prefix.value).toEqual('PREFIX');
      expect(prefix.enabled).toBeTrue();
      expect(suffixLength.value).toEqual(5);
      expect(suffixLength.enabled).toBeTrue();
    }));

    it('should reject a pseudonym suffix length below the minimum', fakeAsync(() => {
      // Arrange
      existingStudy.name = 'Teststudy';
      userService.getStudy.and.resolveTo(createStudy());
      createComponent();

      // Act
      component.form.controls.pseudonym_suffix_length.setValue(1);

      // Assert
      expect(
        component.form.controls.pseudonym_suffix_length.hasError('min')
      ).toBeTrue();
    }));

    it('should bound the recruitment limit by the edited pseudonym suffix length', fakeAsync(() => {
      // Arrange
      existingStudy.name = 'Teststudy';
      userService.getStudy.and.resolveTo(createStudy());
      createComponent();
      component.form.controls.has_open_self_registration.setValue(true);
      // 10 ** 2 * 0.1 = 10 is the limit for suffix length 2
      component.form.controls.pseudonym_suffix_length.setValue(2);

      // Act
      component.form.controls.max_allowed_accounts_count.setValue(11);

      // Assert
      expect(component.form.hasError('maxRecruitmentLimit')).toBeTrue();
    }));

    it('should be invalid when open self-registration is set without a pseudonym suffix length', fakeAsync(() => {
      // Arrange
      existingStudy.name = 'Teststudy';
      userService.getStudy.and.resolveTo(createStudy());
      createComponent();
      component.form.controls.pseudonym_suffix_length.setValue(null);
      component.form.controls.has_open_self_registration.setValue(true);

      // Act
      component.form.controls.max_allowed_accounts_count.setValue(100);

      // Assert
      // Without a suffix length the recruitment limit collapses to 0.1, so any
      // positive limit is rejected — mirroring the backend rule that a suffix
      // length is required once a max is set.
      expect(component.form.hasError('maxRecruitmentLimit')).toBeTrue();
      expect(component.form.valid).toBeFalse();
    }));
  });

  describe('access control', () => {
    it('should close the dialog and alert when the user is not a SysAdmin', fakeAsync(() => {
      // Arrange
      user.hasRole.and.returnValue(false);

      // Act
      createComponent();

      // Assert
      expect(
        TestBed.inject(AlertService).errorMessage
      ).toHaveBeenCalledOnceWith('STUDIES.MISSING_PERMISSION');
      expect(TestBed.inject(MatDialogRef).close).toHaveBeenCalledTimes(1);
      expect(userService.getStudy).not.toHaveBeenCalled();
    }));
  });

  describe('submit()', () => {
    it('should update an existing study', fakeAsync(() => {
      // Arrange
      existingStudy.name = 'Teststudy';
      userService.getStudy.and.resolveTo(
        createStudy({
          name: 'Teststudy',
          pseudonym_prefix: 'PREFIX',
          pseudonym_suffix_length: 5,
        })
      );
      createComponent();
      component.form.controls.description.setValue('a description');
      component.form.controls.pm_email.setValue('test@example.com');
      component.form.controls.hub_email.setValue('test@example.com');
      component.form.controls.has_required_totp.setValue(true);
      component.form.controls.has_information_portal_enabled.setValue(true);

      // Act
      component.submit();

      // Assert
      expect(userService.putStudy).toHaveBeenCalledOnceWith('Teststudy', {
        name: 'Teststudy',
        description: 'a description',
        pseudonym_prefix: 'PREFIX',
        pseudonym_suffix_length: 5,
        has_open_self_registration: false,
        max_allowed_accounts_count: null,
        pm_email: 'test@example.com',
        hub_email: 'test@example.com',
        has_required_totp: true,
        has_information_portal_enabled: true,
      });
    }));

    it('should not send read-only sample fields and the RNA flag when updating', fakeAsync(() => {
      // Arrange
      existingStudy.name = 'Teststudy';
      userService.getStudy.and.resolveTo(createStudy());
      createComponent();

      // Act
      component.submit();

      // Assert
      const payload = userService.putStudy.calls.mostRecent().args[1];
      expect(payload).not.toEqual(
        jasmine.objectContaining({ sample_prefix: jasmine.anything() })
      );
      expect(payload).not.toEqual(
        jasmine.objectContaining({ sample_suffix_length: jasmine.anything() })
      );
      expect(payload).not.toEqual(
        jasmine.objectContaining({ has_rna_samples: jasmine.anything() })
      );
    }));

    it('should send the editable pseudonym fields when updating', fakeAsync(() => {
      // Arrange
      existingStudy.name = 'Teststudy';
      userService.getStudy.and.resolveTo(createStudy({ name: 'Teststudy' }));
      createComponent();
      component.form.controls.pseudonym_prefix.setValue('NEWPREFIX');
      component.form.controls.pseudonym_suffix_length.setValue(6);

      // Act
      component.submit();

      // Assert
      expect(userService.putStudy).toHaveBeenCalledOnceWith(
        'Teststudy',
        jasmine.objectContaining({
          pseudonym_prefix: 'NEWPREFIX',
          pseudonym_suffix_length: 6,
        })
      );
    }));

    it('should send has_information_portal_enabled when updating an existing study', fakeAsync(() => {
      // Arrange
      existingStudy.name = 'Teststudy';
      userService.getStudy.and.resolveTo(createStudy({ name: 'Teststudy' }));
      createComponent();
      component.form.controls.has_information_portal_enabled.setValue(true);

      // Act
      component.submit();

      // Assert
      expect(userService.putStudy).toHaveBeenCalledOnceWith(
        'Teststudy',
        jasmine.objectContaining({ has_information_portal_enabled: true })
      );
    }));

    it('should create a new study', fakeAsync(() => {
      // Arrange
      existingStudy.name = undefined;
      createComponent();
      component.form.controls.name.setValue('a new study');
      component.form.controls.description.setValue('a description');
      component.form.controls.pm_email.setValue('test@example.com');

      // Act
      component.submit();

      // Assert
      expect(userService.postStudy).toHaveBeenCalledOnceWith({
        name: 'a new study',
        description: 'a description',
        pseudonym_prefix: null,
        pseudonym_suffix_length: null,
        has_open_self_registration: false,
        max_allowed_accounts_count: null,
        pm_email: 'test@example.com',
        hub_email: null,
        has_required_totp: true,
        has_information_portal_enabled: false,
      });
    }));

    it('should send has_information_portal_enabled when creating a new study', fakeAsync(() => {
      // Arrange
      existingStudy.name = undefined;
      createComponent();
      component.form.controls.name.setValue('a new study');
      component.form.controls.description.setValue('a description');

      // Act
      component.submit();

      // Assert
      expect(userService.postStudy).toHaveBeenCalledOnceWith(
        jasmine.objectContaining({ has_information_portal_enabled: false })
      );
    }));

    it('should close the dialog', fakeAsync(() => {
      // Arrange
      userService.postStudy.and.resolveTo(createStudy());
      createComponent();
      const dialogRef = TestBed.inject(MatDialogRef);

      // Act
      component.submit();
      tick();

      // Assert
      expect(dialogRef.close).toHaveBeenCalledTimes(1);
    }));

    it('should show error alert', fakeAsync(() => {
      // Arrange
      userService.postStudy.and.rejectWith('some error');
      createComponent();
      const alertService = TestBed.inject(AlertService);

      // Act
      component.submit();
      tick();

      // Assert
      expect(alertService.errorObject).toHaveBeenCalledTimes(1);
    }));

    it('should show the loading spinner while the study is saved', fakeAsync(() => {
      // Arrange
      let resolveSave: (study: Study) => void = () => undefined;
      userService.postStudy.and.returnValue(
        new Promise<Study>((resolve) => (resolveSave = resolve))
      );
      createComponent();

      // Act
      component.submit();

      // Assert: loading while the request is in flight
      expect(component.isLoading).toBeTrue();

      // Act: resolve the request
      resolveSave(createStudy());
      tick();

      // Assert: loading cleared once it resolves
      expect(component.isLoading).toBeFalse();
    }));

    it('should clear the loading state when saving fails', fakeAsync(() => {
      // Arrange
      userService.postStudy.and.rejectWith('some error');
      createComponent();

      // Act
      component.submit();
      tick();

      // Assert
      expect(component.isLoading).toBeFalse();
    }));

    it('should mark the pseudonym prefix field invalid instead of alerting on an invalid prefix', fakeAsync(() => {
      // Arrange
      userService.postStudy.and.rejectWith(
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
      const alertService = TestBed.inject(AlertService);

      // Act
      component.submit();
      tick();

      // Assert
      expect(
        component.form.controls.pseudonym_prefix.hasError('invalidPrefix')
      ).toBe(true);
      expect(component.form.controls.pseudonym_prefix.touched).toBe(true);
      expect(alertService.errorObject).not.toHaveBeenCalled();
    }));

    it('should clear the invalid pseudonym prefix error once the field is edited again', fakeAsync(() => {
      // Arrange
      userService.postStudy.and.rejectWith(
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
      component.submit();
      tick();

      // Act
      component.form.controls.pseudonym_prefix.setValue('NEWPREFIX');
      tick();

      // Assert
      expect(
        component.form.controls.pseudonym_prefix.hasError('invalidPrefix')
      ).toBe(false);
    }));
  });

  function createComponent(): void {
    // Create component
    fixture = MockRender(DialogStudyComponent);
    component = fixture.point.componentInstance;
    tick(); // wait for ngOnInit to finish
  }
});
