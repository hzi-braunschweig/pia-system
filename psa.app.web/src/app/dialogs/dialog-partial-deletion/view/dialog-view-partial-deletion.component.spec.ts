/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { LOCALE_ID } from '@angular/core';
import { MockBuilder, MockedComponentFixture, MockRender } from 'ng-mocks';
import { mock } from 'ts-mockito';

import { AppModule } from '../../../app.module';
import { QuestionnaireInstance } from '../../../psa.app.core/models/questionnaireInstance';

import { DialogViewPartialDeletionComponent } from './dialog-view-partial-deletion.component';

describe('DialogViewPartialDeletionComponent', () => {
  let fixture: MockedComponentFixture;
  let component: DialogViewPartialDeletionComponent;
  beforeEach(async () => {
    await MockBuilder(DialogViewPartialDeletionComponent, AppModule).provide({
      provide: LOCALE_ID,
      useValue: 'de-DE',
    });
    const instance = mock<QuestionnaireInstance>();
    instance.date_of_release_v2 = new Date();
    fixture = MockRender(DialogViewPartialDeletionComponent, {
      labResults: [],
      questionnaireInstances: [instance],
    });
    component = fixture.point.componentInstance;
  });

  it('should resolve, that one array is not empty', () => {
    expect(component).toBeDefined();
    expect(component.containsData()).toBeTrue();
  });

  it('should emit cancelClicked event when cancel button is clicked', () => {
    spyOn(component.cancelClicked, 'emit');

    const cancelButton = fixture.debugElement.nativeElement.querySelector(
      'button[mat-raised-button]:not([color="warn"])'
    );
    expect(cancelButton).toBeTruthy();

    cancelButton.click();

    expect(component.cancelClicked.emit).toHaveBeenCalledWith(
      jasmine.any(MouseEvent)
    );
  });

  it('should emit confirmClicked event when confirm button is clicked', () => {
    spyOn(component.confirmClicked, 'emit');

    const confirmButton = fixture.debugElement.nativeElement.querySelector(
      'button[color="warn"]'
    );
    expect(confirmButton).toBeTruthy();

    confirmButton.click();

    expect(component.confirmClicked.emit).toHaveBeenCalledWith(
      jasmine.any(MouseEvent)
    );
  });
});
