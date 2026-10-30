/*
 * SPDX-FileCopyrightText: 2024 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatCheckboxHarness } from '@angular/material/checkbox/testing';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatErrorHarness } from '@angular/material/form-field/testing';
import { MatInputModule } from '@angular/material/input';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatSelectModule } from '@angular/material/select';
import { MatSelectHarness } from '@angular/material/select/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule, TranslatePipe } from '@ngx-translate/core';
import { MockModule, MockPipe, MockProvider, ngMocks } from 'ng-mocks';
import { of } from 'rxjs';

import { Study } from '../../psa.app.core/models/study';
import { UserService } from '../../psa.app.core/providers/user-service/user.service';

import { DialogAddApiClientComponent } from './dialog-add-api-client.component';

describe('DialogAddApiClientComponent', () => {
  let fixture: ComponentFixture<DialogAddApiClientComponent>;
  let loader: HarnessLoader;
  let dialog: MatDialog;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        DialogAddApiClientComponent,
        NoopAnimationsModule,
        MockModule(TranslateModule),
        MatDialogModule,
        MatInputModule,
        MatButtonModule,
        MatSelectModule,
        ReactiveFormsModule,
      ],
      providers: [
        MockProvider(UserService, {
          getStudies$: () =>
            of([{ name: 'study1' }, { name: 'study2' }] as Study[]),
        }),
      ],
      declarations: [MockPipe(TranslatePipe, (value) => value)],
    }).compileComponents();

    fixture = TestBed.createComponent(DialogAddApiClientComponent);
    fixture.detectChanges();
    loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    dialog = TestBed.inject(MatDialog);
  });

  afterEach(() => {
    dialog.closeAll();
  });

  it('should show a short description', async () => {
    dialog.open(DialogAddApiClientComponent);

    const description = ngMocks.find('[data-unit="dialog-description"]');

    expect(description.nativeElement.innerText).toEqual(
      'PUBLIC_API.CLIENT_ADD_DIALOG_DESCRIPTION'
    );
  });

  it('should present available studies in select field', async () => {
    dialog.open(DialogAddApiClientComponent);
    await fixture.whenStable();
    const selectHarness = await loader.getHarness(MatSelectHarness);

    await selectHarness.open();

    const optionTexts = await Promise.all(
      (await selectHarness.getOptions()).map(async (option) => option.getText())
    );
    expect(optionTexts).toEqual(['study1', 'study2']);
  });

  it('should be required to enter a name', async () => {
    dialog.open(DialogAddApiClientComponent);
    const inputHarness = await loader.getHarness(MatInputHarness);
    const submitButtonHarness = await loader.getHarness(
      MatButtonHarness.with({
        text: 'PUBLIC_API.CLIENT_ADD_DIALOG_SUBMIT_BUTTON',
      })
    );

    let errorHarness = await loader.getHarnessOrNull(MatErrorHarness);
    expect(errorHarness).toBeNull();
    expect(await submitButtonHarness.isDisabled()).toBeTrue();

    await inputHarness.blur();

    errorHarness = await loader.getHarnessOrNull(MatErrorHarness);
    expect(await errorHarness.getText()).toEqual(
      'PUBLIC_API.CLIENT_ADD_NAME_INPUT_ERROR'
    );
    expect(await submitButtonHarness.isDisabled()).toBeTrue();
  });

  it('should be required to select at least one study', async () => {
    dialog.open(DialogAddApiClientComponent);
    const selectHarness = await loader.getHarness(MatSelectHarness);
    const submitButtonHarness = await loader.getHarness(
      MatButtonHarness.with({
        text: 'PUBLIC_API.CLIENT_ADD_DIALOG_SUBMIT_BUTTON',
      })
    );

    let errorHarness = await loader.getHarnessOrNull(MatErrorHarness);
    expect(errorHarness).toBeNull();
    expect(await submitButtonHarness.isDisabled()).toBeTrue();

    await selectHarness.blur();

    errorHarness = await loader.getHarnessOrNull(MatErrorHarness);
    expect(await errorHarness.getText()).toEqual(
      'PUBLIC_API.CLIENT_ADD_STUDIES_INPUT_ERROR'
    );
    expect(await submitButtonHarness.isDisabled()).toBeTrue();
  });

  it('should contain the entered name and selected studies', async () => {
    dialog.open(DialogAddApiClientComponent);
    const inputHarness = await loader.getHarness(MatInputHarness);
    const selectHarness = await loader.getHarness(MatSelectHarness);

    await inputHarness.setValue('test-client');
    await selectHarness.clickOptions({ text: 'study1' });

    expect(fixture.componentInstance.form.value).toEqual({
      name: 'test-client',
      studies: ['study1'],
      permissions: [],
    });
  });

  describe('Permissions', () => {
    it('should display all available permissions as checkboxes', async () => {
      const checkboxes = await loader.getAllHarnesses(
        MatCheckboxHarness.with({
          selector: '[data-unit="permission-checkbox"]',
        })
      );

      expect(checkboxes.length).toBe(4);
      const labels = await Promise.all(
        checkboxes.map(async (cb) => cb.getLabelText())
      );
      expect(labels).toEqual([
        'PUBLIC_API.PERMISSION_MDAT_LAB',
        'PUBLIC_API.PERMISSION_IDAT',
        'PUBLIC_API.PERMISSION_METADATA',
        'PUBLIC_API.PERMISSION_MDAT',
      ]);
    });

    it('should allow checking individual permissions', async () => {
      const checkboxes = await loader.getAllHarnesses(
        MatCheckboxHarness.with({
          selector: '[data-unit="permission-checkbox"]',
        })
      );
      const metadataCheckbox = checkboxes[2]; // METADATA

      await metadataCheckbox.check();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(fixture.componentInstance.form.value.permissions).toEqual([
        'METADATA',
      ]);
    });

    it('should allow unchecking permissions', async () => {
      const checkboxes = await loader.getAllHarnesses(
        MatCheckboxHarness.with({
          selector: '[data-unit="permission-checkbox"]',
        })
      );
      const metadataCheckbox = checkboxes[2]; // METADATA

      await metadataCheckbox.check();
      expect(fixture.componentInstance.form.value.permissions).toEqual([
        'METADATA',
      ]);

      await metadataCheckbox.uncheck();
      expect(fixture.componentInstance.form.value.permissions).toEqual([]);
    });

    it('should allow checking multiple compatible permissions', async () => {
      const checkboxes = await loader.getAllHarnesses(
        MatCheckboxHarness.with({
          selector: '[data-unit="permission-checkbox"]',
        })
      );
      const idatCheckbox = checkboxes[1]; // IDAT
      const metadataCheckbox = checkboxes[2]; // METADATA

      await idatCheckbox.check();
      await metadataCheckbox.check();

      expect(fixture.componentInstance.form.value.permissions).toEqual([
        'IDAT',
        'METADATA',
      ]);
    });

    it('should disable all other permissions when MDAT Lab is selected', async () => {
      const checkboxes = await loader.getAllHarnesses(
        MatCheckboxHarness.with({
          selector: '[data-unit="permission-checkbox"]',
        })
      );
      const mdatLabCheckbox = checkboxes[0]; // MDAT_LAB

      await mdatLabCheckbox.check();

      expect(await checkboxes[1].isDisabled()).toBeTrue(); // IDAT
      expect(await checkboxes[2].isDisabled()).toBeTrue(); // METADATA
      expect(await checkboxes[3].isDisabled()).toBeTrue(); // MDAT Export
    });

    it('should disable MDAT Lab when any other permission is selected', async () => {
      const checkboxes = await loader.getAllHarnesses(
        MatCheckboxHarness.with({
          selector: '[data-unit="permission-checkbox"]',
        })
      );
      const mdatLabCheckbox = checkboxes[0]; // MDAT_LAB
      const idatCheckbox = checkboxes[1]; // IDAT

      await idatCheckbox.check();

      expect(await mdatLabCheckbox.isDisabled()).toBeTrue();
    });

    it('should enable all permissions again when MDAT Lab is unchecked', async () => {
      const checkboxes = await loader.getAllHarnesses(
        MatCheckboxHarness.with({
          selector: '[data-unit="permission-checkbox"]',
        })
      );
      const mdatLabCheckbox = checkboxes[0]; // MDAT_LAB

      await mdatLabCheckbox.check();
      expect(await checkboxes[1].isDisabled()).toBeTrue();

      await mdatLabCheckbox.uncheck();
      expect(await checkboxes[1].isDisabled()).toBeFalse();
      expect(await checkboxes[2].isDisabled()).toBeFalse();
      expect(await checkboxes[3].isDisabled()).toBeFalse();
    });

    it('should display info icon for disabled permissions and show tooltip', async () => {
      fixture.componentInstance.form.patchValue({
        permissions: ['IDAT'],
      });
      fixture.detectChanges();

      const infoIcons = ngMocks.findAll('.info-icon');
      const tooltip =
        fixture.componentInstance.getPermissionTooltip('MDAT_LAB');

      expect(infoIcons.length).toBeGreaterThan(0);
      expect(tooltip).toBe('PUBLIC_API.PERMISSION_MDAT_LAB_EXCLUSIVE');
    });
  });
});
