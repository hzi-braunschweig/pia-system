/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { Observable } from 'rxjs';
import { map, shareReplay, startWith } from 'rxjs/operators';

import {
  DialogPopUpComponent,
  DialogPopUpData,
} from 'src/app/_helpers/dialog-pop-up';
import { AuthService } from 'src/app/psa.app.core/providers/auth-service/auth-service';

import { AlertService } from '../../_services/alert.service';
import { CreateIDSProbandRequest } from '../../psa.app.core/models/proband';
import { UserService } from '../../psa.app.core/providers/user-service/user.service';

@Component({
  selector: 'dialog-new-ids',
  templateUrl: 'new-ids-dialog.html',
  standalone: false,
})
export class DialogNewIdsComponent implements OnInit {
  public form: FormGroup;
  public isLoading: boolean = false;
  public studiesFilterCtrl: FormControl = new FormControl('');
  public filteredStudies: Observable<string[]>;

  public constructor(
    private readonly dialogRef: MatDialogRef<DialogNewIdsComponent>,
    private readonly authService: AuthService,
    private readonly alertService: AlertService,
    private readonly userService: UserService,
    private readonly dialog: MatDialog
  ) {
    this.form = new FormGroup({
      ids: new FormControl('', Validators.required),
      studyName: new FormControl(null, Validators.required),
    });
  }

  public async ngOnInit(): Promise<void> {
    this.isLoading = true;
    let studies: string[] = [];
    try {
      const result = await this.userService.getStudies();
      // Hard coded filtering of ZIFCO-Studie
      studies = result
        .map((study) => study.name)
        .filter((name) => name !== 'ZIFCO-Studie');
    } catch (err) {
      this.alertService.errorObject(err);
    }
    this.filteredStudies = this.createStudiesFilterObservable(studies);
    this.isLoading = false;
  }

  private createStudiesFilterObservable(
    studies: string[]
  ): Observable<string[]> {
    return this.studiesFilterCtrl.valueChanges.pipe(
      startWith(this.studiesFilterCtrl.value as string),
      map((filterValue) => filterValue.toLowerCase()),
      map((filterValue) => {
        if (!filterValue) {
          return studies;
        } else {
          return studies.filter((study) =>
            study.toLowerCase().includes(filterValue)
          );
        }
      }),
      shareReplay(1)
    );
  }

  public async submit(): Promise<void> {
    try {
      const payload: CreateIDSProbandRequest = {
        ids: this.form.get('ids').value,
      };
      await this.authService.postIDS(payload, this.form.get('studyName').value);
      this.dialogRef.close(payload.ids);
    } catch (err) {
      this.dialog.open<DialogPopUpComponent, DialogPopUpData>(
        DialogPopUpComponent,
        {
          width: '500px',
          data: {
            content: 'DIALOG.CREATE_IDS_ERROR',
            isSuccess: false,
          },
        }
      );
    }
  }
}
