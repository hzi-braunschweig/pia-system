/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  AfterViewInit,
  Component,
  Directive,
  ElementRef,
  Input,
  OnInit,
  ViewChild,
} from '@angular/core';
import { MatPaginator, MatPaginatorIntl } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { fromEvent } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import { QuestionnaireService } from 'src/app/psa.app.core/providers/questionnaire-service/questionnaire-service';

import { MatPaginatorIntlGerman } from '../../../_helpers/mat-paginator-intl';
import { QuestionnaireInstancesOneUserDataSource } from '../../../_helpers/questionnaire-instances-for-one-user-data-source';
import { QuestionnaireInsancesOneUserDatabase } from '../../../_helpers/questionnaire-instances-for-one-user-database';
import { AlertService } from '../../../_services/alert.service';
import { CurrentUser } from '../../../_services/current-user.service';
import {
  QuestionnaireInstance,
  QuestionnaireStatus,
} from '../../../psa.app.core/models/questionnaireInstance';

@Component({
  templateUrl: 'questionnaire-instances.component.html',
  styleUrls: ['questionnaire-instances.component.scss'],
  providers: [
    {
      provide: MatPaginatorIntl,
      useClass: MatPaginatorIntlGerman,
    },
  ],
  standalone: false,
})
export class QuestionnaireInstancesComponent implements OnInit {
  username: string;

  constructor(
    public user: CurrentUser,
    private readonly questionnaireService: QuestionnaireService,
    private readonly activatedRoute: ActivatedRoute,
    private readonly alertService: AlertService,
    private readonly _location: Location,
    private readonly translate: TranslateService,
    private readonly router: Router
  ) {
    if ('username' in this.activatedRoute.snapshot.params) {
      this.username = this.activatedRoute.snapshot.paramMap.get('username');
    }
  }

  displayedColumns = [
    'questionnaire_id',
    'study_id',
    'name',
    'date',
    'status',
    'edit',
  ];
  questionnaireDatabase: QuestionnaireInsancesOneUserDatabase | null;
  dataSource: QuestionnaireInstancesOneUserDataSource | null;
  @ViewChild(MatPaginator, { static: true }) _paginator: MatPaginator;
  @ViewChild(MatSort, { static: true }) sort: MatSort;
  @ViewChild('filter', { static: true }) filter: ElementRef;
  isLoading: boolean = true;
  questionnaireInstances: QuestionnaireInstance[];

  public async ngOnInit(): Promise<void> {
    this.questionnaireDatabase = new QuestionnaireInsancesOneUserDatabase();
    this.dataSource = new QuestionnaireInstancesOneUserDataSource(
      this.questionnaireDatabase,
      this._paginator,
      this.sort,
      this.translate
    );

    this.questionnaireService
      .getQuestionnaireInstancesForUser(this.username)
      .then(
        (questionnaireInstances: QuestionnaireInstance[]) => {
          this.questionnaireInstances = questionnaireInstances;
          this.dataSource.insertData(this.questionnaireInstances);
          this.isLoading = false;
        },
        (err: HttpErrorResponse) => {
          this.alertService.errorObject(err);
        }
      );

    fromEvent(this.filter.nativeElement, 'keyup')
      .pipe(debounceTime(150))
      .pipe(distinctUntilChanged())
      .subscribe(() => {
        if (!this.dataSource) {
          return;
        }
        this.dataSource.filter = this.filter.nativeElement.value;
      });
  }

  viewAnswers(
    questionnaireId: number,
    questionnaireInstanceId: number,
    status: QuestionnaireStatus
  ): void {
    if (
      status === 'released' ||
      status === 'released_once' ||
      status === 'released_twice'
    ) {
      this.router.navigate([
        'questionnaire',
        questionnaireId,
        questionnaireInstanceId,
      ]);
    }
  }

  backClicked(): void {
    this._location.back();
  }
}

@Directive({
  selector: '[appShowColumn]',
  standalone: false,
})
export class ShowColumnDirective implements AfterViewInit {
  @Input() showInput: string;

  constructor(private readonly elRef: ElementRef) {}

  ngAfterViewInit(): void {
    this.elRef.nativeElement.style.display = this.showInput;
  }
}
