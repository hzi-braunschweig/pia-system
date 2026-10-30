/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { MockModule } from 'ng-mocks';

import { SegmentType } from '../../../../psa.app.core/models/Segments';
import { TemplateModule } from '../../template.module';

import { ConsentSwitchRadioComponent } from './consent-switch-radio.component';

describe('ConsentSwitchRadioComponent', () => {
  let component: ConsentSwitchRadioComponent;
  let fixture: ComponentFixture<ConsentSwitchRadioComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MockModule(TemplateModule)],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ConsentSwitchRadioComponent);
    component = fixture.componentInstance;
    component.form = new FormGroup({});
    component.groupName = 'testGroup';
    component.segment = {
      type: SegmentType.CUSTOM_TAG,
      tagName: 'pia-consent-switch-radio-generic',
      attrs: [{ name: 'name', value: 'myGenericConsent' }],
      children: [],
    };
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
