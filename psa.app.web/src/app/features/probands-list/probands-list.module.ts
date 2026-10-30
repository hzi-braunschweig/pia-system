/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FlexLayoutModule } from '@angular/flex-layout';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatOptionModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSortModule } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { TranslateModule } from '@ngx-translate/core';

import { LoadingSpinnerModule } from '../loading-spinner/loading-spinner.module';

import { ProbandsListActionComponent } from './probands-list-action.component';
import {
  ProbandsListEntryActionComponent,
  ProbandsListEntryActionButtonComponent,
} from './probands-list-entry-action.component';
import { ProbandsListComponent } from './probands-list.component';
import { TranslatedUserFactory } from './translated-user/translated-user.factory';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    TranslateModule.forChild(),
    FlexLayoutModule,
    MatInputModule,
    MatSelectModule,
    MatOptionModule,
    MatRadioModule,
    MatTableModule,
    MatPaginatorModule,
    MatIconModule,
    MatButtonModule,
    MatSortModule,
    MatCardModule,
    LoadingSpinnerModule,
  ],
  declarations: [
    ProbandsListComponent,
    ProbandsListActionComponent,
    ProbandsListEntryActionComponent,
    ProbandsListEntryActionButtonComponent,
  ],
  exports: [
    ProbandsListComponent,
    ProbandsListActionComponent,
    ProbandsListEntryActionComponent,
    ProbandsListEntryActionButtonComponent,
  ],
  providers: [TranslatedUserFactory],
})
export class ProbandsListModule {}
