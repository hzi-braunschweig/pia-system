/*
 * SPDX-FileCopyrightText: 2023 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { ClipboardModule } from '@angular/cdk/clipboard';
import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialogModule } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslateModule } from '@ngx-translate/core';

import { HintComponent } from '../../features/hint/hint.component';
import { LoadingSpinnerModule } from '../../features/loading-spinner/loading-spinner.module';

import { EventHistorySettingsComponent } from './event-history-settings/event-history-settings.component';
import { PublicApiRoutingModule } from './public-api-routing.module';
import { PublicApiComponent } from './public-api.component';

@NgModule({
  declarations: [PublicApiComponent, EventHistorySettingsComponent],
  imports: [
    CommonModule,
    PublicApiRoutingModule,
    TranslateModule.forChild(),
    LoadingSpinnerModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatDividerModule,
    MatChipsModule,
    MatTooltipModule,
    MatFormFieldModule,
    MatInputModule,
    ClipboardModule,
    MatDialogModule,
    MatSlideToggleModule,
    ReactiveFormsModule,
    HintComponent,
  ],
})
export class PublicApiModule {}
