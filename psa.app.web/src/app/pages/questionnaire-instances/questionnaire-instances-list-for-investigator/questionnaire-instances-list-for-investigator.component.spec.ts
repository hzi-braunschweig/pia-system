/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ActivatedRoute, Router } from '@angular/router';
import {
  MockBuilder,
  MockedComponentFixture,
  MockInstance,
  MockRender,
} from 'ng-mocks';

import { AppModule } from '../../../app.module';
import { AuthService } from '../../../psa.app.core/providers/auth-service/auth-service';
import { QuestionnaireService } from '../../../psa.app.core/providers/questionnaire-service/questionnaire-service';

import { QuestionnaireInstancesListForInvestigatorComponent } from './questionnaire-instances-list-for-investigator.component';

describe('QuestionnaireInstancesListForInvestigatorComponent', () => {
  let fixture: MockedComponentFixture<QuestionnaireInstancesListForInvestigatorComponent>;

  beforeEach(async () => {
    await MockBuilder(
      QuestionnaireInstancesListForInvestigatorComponent,
      AppModule
    )
      .keep(Router)
      .keep(ActivatedRoute);
    MockInstance(
      QuestionnaireService,
      'getQuestionnaireInstancesForUser',
      jasmine.createSpy().and.resolveTo({ questionnaireInstances: [] })
    );
    MockInstance(
      AuthService,
      'getProband',
      jasmine
        .createSpy()
        .and.resolveTo({ ids: '123456789', pseudonym: 'TEST-1234567890' })
    );
  });

  beforeEach(() => {
    fixture = MockRender(QuestionnaireInstancesListForInvestigatorComponent);
  });

  it('should create', () => {
    expect(fixture).toBeDefined();
    fixture.detectChanges();
  });
});
