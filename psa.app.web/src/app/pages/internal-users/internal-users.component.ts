/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Component, OnInit, ViewChild } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator, MatPaginatorIntl } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';

import { AuthService } from 'src/app/psa.app.core/providers/auth-service/auth-service';

import { DialogDeleteComponent } from '../../_helpers/dialog-delete';
import { DialogUserDataComponent } from '../../_helpers/dialog-user-data';
import { MatPaginatorIntlGerman } from '../../_helpers/mat-paginator-intl';
import { AlertService } from '../../_services/alert.service';
import { DialogNewUserComponent } from '../../dialogs/new-user-dialog/new-user-dialog.component';
import { ProfessionalAccount } from '../../psa.app.core/models/professionalAccount';
import {
  ProfessionalRole,
  ProfessionalUser,
} from '../../psa.app.core/models/user';
import { UserService } from '../../psa.app.core/providers/user-service/user.service';

@Component({
  templateUrl: 'internal-users.component.html',
  styleUrls: ['internal-users.component.scss'],
  providers: [
    {
      provide: MatPaginatorIntl,
      useClass: MatPaginatorIntlGerman,
    },
  ],
  standalone: false,
})
export class InternalUsersComponent implements OnInit {
  @ViewChild(MatPaginator, { static: true })
  private readonly paginator: MatPaginator;
  @ViewChild(MatSort, { static: true }) private readonly sort: MatSort;

  public roles: { value: ProfessionalRole; viewValue: string }[] = [
    { value: 'Forscher', viewValue: 'ROLES.RESEARCHER' },
    { value: 'ProbandenManager', viewValue: 'ROLES.PROBANDS_MANAGER' },
    { value: 'EinwilligungsManager', viewValue: 'ROLES.COMPLIANCE_MANAGER' },
    { value: 'Untersuchungsteam', viewValue: 'ROLES.RESEARCH_TEAM' },
  ];
  public selectedRole = new FormControl<ProfessionalRole>('Forscher');

  public dataSource: MatTableDataSource<ProfessionalAccount> =
    new MatTableDataSource<ProfessionalAccount>();
  public displayedColumns = ['username', 'role', 'view'];
  public filterKeyword: string = '';
  public isLoading: boolean = true;

  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
    private readonly alertService: AlertService,
    public dialog: MatDialog
  ) {}

  public async ngOnInit(): Promise<void> {
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;

    await this.fetchAccountsForSelectedRole();
    this.selectedRole.valueChanges.subscribe(async () => {
      await this.fetchAccountsForSelectedRole();
    });
  }

  public applyFilter(): void {
    this.dataSource.filter = this.filterKeyword.trim().toLowerCase();
  }

  public resetFilter(): void {
    this.dataSource.filter = '';
    this.filterKeyword = '';
  }

  public addUser(): void {
    this.dialog
      .open<DialogNewUserComponent, null, ProfessionalUser>(
        DialogNewUserComponent,
        {
          width: '700px',
        }
      )
      .afterClosed()
      .subscribe((result) => {
        if (result !== undefined) {
          this.dialog
            .open<DialogUserDataComponent, ProfessionalUser>(
              DialogUserDataComponent,
              {
                width: '500px',
                data: result,
              }
            )
            .afterClosed()
            .subscribe(() => {
              this.fetchAccountsForSelectedRole();
            });
        }
      });
  }

  public openDialog(username: string): void {
    const dialogRef = this.dialog.open(DialogDeleteComponent, {
      width: '500px',
      data: { data: 'den Nutzer ' + username },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result === true) {
        this.deleteUser(username);
      }
    });
  }

  private async fetchAccountsForSelectedRole(): Promise<void> {
    this.isLoading = true;
    try {
      this.dataSource.data = await this.userService.getProfessionalAccounts({
        role: this.selectedRole.value,
      });
    } catch (err) {
      this.alertService.errorObject(err);
    }
    this.isLoading = false;
  }

  private async deleteUser(username: string): Promise<void> {
    try {
      await this.authService.deleteUser(username);
      await this.fetchAccountsForSelectedRole();
    } catch (err) {
      this.alertService.errorObject(err);
    }
  }
}
