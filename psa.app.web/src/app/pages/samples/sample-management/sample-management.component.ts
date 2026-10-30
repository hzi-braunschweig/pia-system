/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { SelectionModel } from '@angular/cdk/collections';
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { MediaObserver } from '@angular/flex-layout';
import { AbstractControl, FormControl, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator, MatPaginatorIntl } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { fromEvent, Observable } from 'rxjs';
import {
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  startWith,
} from 'rxjs/operators';

import { PersonalDataService } from 'src/app/psa.app.core/providers/personaldata-service/personaldata-service';
import { SampleTrackingService } from 'src/app/psa.app.core/providers/sample-tracking-service/sample-tracking.service';

import { DialogOkCancelComponent } from '../../../_helpers/dialog-ok-cancel';
import { MatPaginatorIntlGerman } from '../../../_helpers/mat-paginator-intl';
import { CurrentUser } from '../../../_services/current-user.service';
import { DataService } from '../../../_services/data.service';
import { AccountStatusPipe } from '../../../pipes/account-status.pipe';
import { PersonalData } from '../../../psa.app.core/models/personalData';
import { ProbandService } from '../../../psa.app.core/providers/proband-service/proband.service';

@Component({
  selector: 'app-sample-management',
  templateUrl: './sample-management.component.html',
  styleUrls: ['./sample-management.component.scss'],
  providers: [
    {
      provide: MatPaginatorIntl,
      useClass: MatPaginatorIntlGerman,
    },
  ],
  standalone: false,
})
export class SampleManagementComponent implements OnInit {
  isLoading = false;
  studyName = new FormControl(null, [Validators.required]);
  dataSource: MatTableDataSource<any>;
  dataWithProbandsWhoNeedsMaterial = [];
  data = [];
  cols: Observable<{ '--columns': number }>;
  sample_id = new FormControl('');
  personalDataAllStudies: PersonalData[];
  readonly mediaColumnMap = new Map([
    ['xs', 1],
    ['sm', 2],
    ['md', 3],
    ['lg', 4],
    ['xl', 4],
  ]);

  displayedColumns = [
    'select',
    'needs_material',
    'username',
    'ids',
    'vorname',
    'name',
    'status',
    'view',
  ];
  selection = new SelectionModel<any>(true, []);
  @ViewChild('filter', { static: true }) filter: ElementRef;
  @ViewChild('filterInputSampleID', { static: true })
  filterInputSampleID: ElementRef;
  @ViewChild(MatPaginator, { static: true }) paginator: MatPaginator;
  @ViewChild(MatSort, { static: true }) sort: MatSort;
  needsMaterialFilterCheckbox: any;

  constructor(
    public currentUser: CurrentUser,
    private readonly probandService: ProbandService,
    private readonly router: Router,
    private readonly matDialog: MatDialog,
    private readonly sampleTrackingService: SampleTrackingService,
    private readonly mediaObserver: MediaObserver,
    private readonly dataService: DataService,
    private readonly personalDataService: PersonalDataService,
    private readonly accountStatusPipe: AccountStatusPipe
  ) {
    this.initializeCols();
  }

  async ngOnInit(): Promise<void> {
    this.personalDataAllStudies =
      await this.personalDataService.getPersonalDataAll();

    this.studyName.valueChanges.subscribe(
      async (studyName) => await this.initTable(studyName)
    );

    fromEvent(this.filter.nativeElement, 'keyup')
      .pipe(filter(() => !!this.dataSource))
      .pipe(debounceTime(150))
      .pipe(distinctUntilChanged())
      .subscribe(
        () => (this.dataSource.filter = this.filter.nativeElement.value)
      );
  }

  initializeCols(): void {
    let startCond2: number;
    this.mediaColumnMap.forEach((cols, mqAlias) => {
      if (this.mediaObserver.isActive(mqAlias)) {
        startCond2 = cols;
      }
    });

    this.cols = this.mediaObserver.asObservable().pipe(
      map((changes) =>
        changes.find((change) => this.mediaObserver.isActive(change.mqAlias))
      ),
      map((media) => this.mediaColumnMap.get(media.mqAlias)),
      startWith(startCond2),
      map((v) => ({ '--columns': v }))
    );
  }

  async initTable(studyName: string): Promise<void> {
    this.isLoading = true;
    this.data = [];
    this.dataWithProbandsWhoNeedsMaterial = [];
    const probands = await this.probandService.getProbands(studyName);

    const data = probands.map((proband) => {
      const probandPersonalData = this.personalDataAllStudies.find(
        (res) => res.pseudonym === proband.pseudonym
      );

      return {
        username:
          proband.pseudonym === proband.ids?.toLowerCase()
            ? ''
            : proband.pseudonym,
        ids: proband.ids,
        vorname: probandPersonalData?.vorname ?? '',
        name: probandPersonalData?.name ?? '',
        needs_material: proband.needsMaterial,
        strasse: probandPersonalData?.strasse ?? '',
        haus_nr: probandPersonalData?.haus_nr ?? '',
        plz: probandPersonalData?.plz ?? '',
        ort: probandPersonalData?.ort ?? '',
        anrede: probandPersonalData?.anrede ?? '',
        titel: probandPersonalData?.titel ?? '',
        status: this.accountStatusPipe.transform(proband),
      };
    });

    this.data = data;
    this.dataWithProbandsWhoNeedsMaterial = data.filter(
      (proband) => proband.needs_material
    );

    this.dataSource = new MatTableDataSource(this.data);
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    this.isLoading = false;
  }

  validateSampleID(control: AbstractControl): any {
    const regexp = new RegExp('^ZIFCO-[0-9]{10}$', 'i');
    if (!control.value || !regexp.test(control.value)) {
      return { sampleWrongFormat: true };
    } else {
      return null;
    }
  }

  onClickViewSampleListForUser(username: string, status: string): void {
    this.router.navigate(['/sample-management/', username], {
      queryParams: { deactivated: status === 'PROBANDEN.STATUS_DEACTIVATED' },
    });
  }

  showOnlyProbandsWhoNeedsMaterial(): void {
    if (this.needsMaterialFilterCheckbox) {
      this.paginator.pageIndex = 0;
      this.dataSource.data = this.dataWithProbandsWhoNeedsMaterial;
    } else {
      this.dataSource.data = this.data;
    }
  }

  filterTableWithProbenID(filterSampleID: string): void {
    const usersArray = [];
    const newData = [];
    filterSampleID = filterSampleID.trim(); // Remove whitespace
    filterSampleID = filterSampleID.toUpperCase(); // MatTableDataSource defaults to lowercase matches

    if (filterSampleID === '') {
      this.sample_id.setValue('');
      this.dataSource.data = this.data;
    } else {
      this.sampleTrackingService.getLabResultsForSampleID(filterSampleID).then(
        (labResult) => {
          usersArray.push(labResult.user_id);
          this.geBloodSamplesForBloodSampleID(
            usersArray,
            filterSampleID,
            newData
          );
        },
        () => {
          this.geBloodSamplesForBloodSampleID(
            usersArray,
            filterSampleID,
            newData
          );
        }
      );
    }
  }

  geBloodSamplesForBloodSampleID(
    usersArray: any[],
    filterSampleID: string,
    newData: any[]
  ): void {
    this.sampleTrackingService
      .getBloodSamplesForBloodSampleID(filterSampleID)
      .then(
        (response) => {
          response.forEach((bloodSample) => {
            usersArray.push(bloodSample.user_id);
          });
          usersArray.forEach((probandUsername) => {
            this.dataSource.data.forEach((proband) => {
              if (proband.username === probandUsername) {
                newData.push(proband);
              }
            });
          });
          this.dataSource.data = newData;
        },
        () => {
          usersArray.forEach((probandUsername) => {
            this.dataSource.data.forEach((proband) => {
              if (proband.username === probandUsername) {
                newData.push(proband);
              }
            });
          });
          this.dataSource.data = newData;
        }
      );
  }

  /** Whether the number of selected elements matches the total number of rows. */
  isAllSelected(): boolean {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSource.data.length;
    return numSelected === numRows;
  }

  /** Selects all rows if they are not all selected; otherwise clear selection. */
  masterToggle(): void {
    this.isAllSelected()
      ? this.selection.clear()
      : this.dataSource.filteredData.forEach((row) =>
          this.selection.select(row)
        );
  }

  createLetters(): void {
    const probandsForLetters = [];
    if (this.selection.selected.length !== 0) {
      this.selection.selected.forEach((proband, probandIndex) => {
        if (
          proband.vorname !== '' &&
          proband.name !== '' &&
          proband.strasse !== '' &&
          proband.haus_nr !== '' &&
          proband.plz !== '' &&
          proband.ort !== ''
        ) {
          probandsForLetters.push(proband);
        }
      });
      if (probandsForLetters.length !== 0) {
        this.dataService.setProbandsForCreateLetters(probandsForLetters);
        this.router.navigate(['/collective-sample-letters']);
      } else {
        this.openDialog();
      }
    }
  }

  openDialog(): void {
    this.matDialog.open(DialogOkCancelComponent, {
      width: '450px',
      data: {
        q: 'SAMPLE_MANAGEMENT.COLLECTIVE_LETTERS',
        content: 'SAMPLE_MANAGEMENT.NO_PROBAND_WITH_ADDRESS',
      },
    });
  }
}
