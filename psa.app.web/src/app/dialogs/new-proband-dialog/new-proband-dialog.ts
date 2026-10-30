/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from '@angular/material/dialog';
import { Observable } from 'rxjs';
import { map, shareReplay, startWith } from 'rxjs/operators';

import {
  DialogPopUpComponent,
  DialogPopUpData,
} from 'src/app/_helpers/dialog-pop-up';
import { AuthService } from 'src/app/psa.app.core/providers/auth-service/auth-service';

import { AlertService } from '../../_services/alert.service';
import {
  CreateProbandRequest,
  ProbandOrigin,
} from '../../psa.app.core/models/proband';
import { UserService } from '../../psa.app.core/providers/user-service/user.service';

export interface DialogNewProbandComponentData {
  ids: string;
}

@Component({
  selector: 'dialog-new-proband',
  styleUrls: ['new-proband-dialog.scss'],
  templateUrl: 'new-proband-dialog.html',
  standalone: false,
})
export class DialogNewProbandComponent implements OnInit {
  public form: FormGroup;
  public isLoading: boolean = false;
  public studiesFilterCtrl: FormControl = new FormControl('');
  public filteredStudies: Observable<string[]>;

  public constructor(
    private readonly dialogRef: MatDialogRef<DialogNewProbandComponent>,
    private readonly authService: AuthService,
    private readonly alertService: AlertService,
    private readonly userService: UserService,
    private readonly dialog: MatDialog,
    @Inject(MAT_DIALOG_DATA) public data?: DialogNewProbandComponentData
  ) {
    this.form = new FormGroup({
      pseudonym: new FormControl('', Validators.required),
      complianceLabresults: new FormControl(false, Validators.required),
      complianceSamples: new FormControl(false, Validators.required),
      complianceBloodsamples: new FormControl(false, Validators.required),
      studyCenter: new FormControl('', Validators.required),
      examinationWave: new FormControl(1, Validators.required),
      studyName: new FormControl(null, Validators.required),
    });
  }

  public async ngOnInit(): Promise<void> {
    this.isLoading = true;
    let studies: string[] = [];
    try {
      if (this.data) {
        const idsUser = await this.authService.getProbandByIDS(this.data.ids);
        studies = [idsUser.study];
      } else {
        studies = (await this.userService.getStudies()).map(
          (study) => study.name
        );
      }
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
      const payload: CreateProbandRequest = {
        pseudonym: this.form.get('pseudonym').value,
        complianceBloodsamples: this.form.get('complianceBloodsamples').value,
        complianceLabresults: this.form.get('complianceLabresults').value,
        complianceSamples: this.form.get('complianceSamples').value,
        examinationWave: this.form.get('examinationWave').value,
        studyCenter: this.form.get('studyCenter').value,
        origin: ProbandOrigin.INVESTIGATOR,
      };
      if (this.data) {
        payload.ids = this.data.ids;
      }
      await this.authService.postProband(
        payload,
        this.form.get('studyName').value
      );
      this.dialogRef.close(payload.pseudonym);
    } catch (err) {
      this.dialog.open<DialogPopUpComponent, DialogPopUpData>(
        DialogPopUpComponent,
        {
          width: '500px',
          data: {
            content: 'DIALOG.CREATE_PROBAND_ERROR',
            isSuccess: false,
          },
        }
      );
    }
  }
}
