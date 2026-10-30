/*
 * SPDX-FileCopyrightText: 2024 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslateModule } from '@ngx-translate/core';
import { map } from 'rxjs/operators';

import { ApiClientPermission } from '../../pages/public-api/api-client.model';
import { UserService } from '../../psa.app.core/providers/user-service/user.service';

@Component({
  selector: 'app-dialog-add-api-client',
  imports: [
    CommonModule,
    TranslateModule,
    MatDialogModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatCheckboxModule,
    MatTooltipModule,
    MatIconModule,
    ReactiveFormsModule,
  ],
  templateUrl: './dialog-add-api-client.component.html',
  styleUrls: ['./dialog-add-api-client.component.scss'],
})
export class DialogAddApiClientComponent {
  public readonly form = new FormGroup({
    name: new FormControl('', Validators.required),
    studies: new FormControl([], Validators.required),
    permissions: new FormControl([]),
  });

  public readonly selectableStudies = this.userService
    .getStudies$()
    .pipe(map((studies) => studies.map((s) => s.name)));

  public readonly availablePermissions: {
    value: ApiClientPermission;
    labelKey: string;
  }[] = [
    { value: 'MDAT_LAB', labelKey: 'PUBLIC_API.PERMISSION_MDAT_LAB' },
    { value: 'IDAT', labelKey: 'PUBLIC_API.PERMISSION_IDAT' },
    { value: 'METADATA', labelKey: 'PUBLIC_API.PERMISSION_METADATA' },
    { value: 'MDAT', labelKey: 'PUBLIC_API.PERMISSION_MDAT' },
  ];

  constructor(private readonly userService: UserService) {}

  public onPermissionChange(
    permission: ApiClientPermission,
    checked: boolean
  ): void {
    const currentPermissions = this.form.value.permissions || [];

    const updatedPermissions = checked
      ? [...currentPermissions, permission]
      : currentPermissions.filter((p) => p !== permission);

    this.form.patchValue({ permissions: updatedPermissions });
  }

  public isPermissionChecked(permission: ApiClientPermission): boolean {
    return this.form.value.permissions?.includes(permission) ?? false;
  }

  public isPermissionDisabled(permission: ApiClientPermission): boolean {
    const currentPermissions = this.form.value.permissions || [];

    if (currentPermissions.includes(permission)) {
      return false;
    }

    // MDAT Lab cannot be combined with any other permission
    if (permission === 'MDAT_LAB' && currentPermissions.length > 0) {
      return true;
    }
    if (permission !== 'MDAT_LAB' && currentPermissions.includes('MDAT_LAB')) {
      return true;
    }

    // IDAT and MDAT Export are mutually exclusive
    if (permission === 'IDAT' && currentPermissions.includes('MDAT')) {
      return true;
    }
    if (permission === 'MDAT' && currentPermissions.includes('IDAT')) {
      return true;
    }

    return false;
  }

  public getPermissionTooltip(permission: ApiClientPermission): string {
    if (!this.isPermissionDisabled(permission)) {
      return '';
    }

    const currentPermissions = this.form.value.permissions || [];

    if (permission === 'MDAT_LAB') {
      return 'PUBLIC_API.PERMISSION_MDAT_LAB_EXCLUSIVE';
    }

    if (currentPermissions.includes('MDAT_LAB')) {
      return 'PUBLIC_API.PERMISSION_BLOCKED_BY_MDAT_LAB';
    }

    if (permission === 'IDAT' && currentPermissions.includes('MDAT')) {
      return 'PUBLIC_API.PERMISSION_IDAT_BLOCKED_BY_MDAT';
    }

    if (permission === 'MDAT' && currentPermissions.includes('IDAT')) {
      return 'PUBLIC_API.PERMISSION_MDAT_BLOCKED_BY_IDAT';
    }

    return '';
  }
}
