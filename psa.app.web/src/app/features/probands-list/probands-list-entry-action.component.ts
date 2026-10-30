/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  Component,
  EventEmitter,
  forwardRef,
  Host,
  Inject,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';

import { Proband } from '../../psa.app.core/models/proband';

import {
  ProbandsListComponent,
  ProbandsListEntryActionButtonConfig,
} from './probands-list.component';

@Component({
  selector: 'app-probands-list-entry-action-button',
  template: ``,
  standalone: false,
})
export class ProbandsListEntryActionButtonComponent implements OnChanges {
  @Input()
  actionId: string;

  @Input()
  actionLabel: string;

  @Input()
  actionIcon = 'visibility';

  @Input()
  disableForDeletedProbands = false;

  @Input()
  showOnlyForIdsAndPseudonymEquality = false;

  @Input()
  showOnlyForIdsAndPseudonymInequality = false;

  @Output()
  // eslint-disable-next-line @angular-eslint/no-output-native
  click: EventEmitter<Proband> = new EventEmitter<Proband>();

  constructor(
    @Inject(forwardRef(() => ProbandsListEntryActionComponent))
    private readonly parent: ProbandsListEntryActionComponent
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if ('actionLabel' in changes) {
      this.parent.addEntryActionButton(this.actionId, {
        label: this.actionLabel,
        icon: this.actionIcon,
        disableForDeletedProbands: this.disableForDeletedProbands,
        showOnlyForIdsAndPseudonymEquality:
          this.showOnlyForIdsAndPseudonymEquality,
        showOnlyForIdsAndPseudonymInequality:
          this.showOnlyForIdsAndPseudonymInequality,
        eventEmitter: this.click,
      });
    }
  }
}

@Component({
  selector: 'app-probands-list-entry-action',
  template: ``,
  standalone: false,
})
export class ProbandsListEntryActionComponent {
  @Input()
  columnName: string;

  @Input()
  actionHeader: string;

  private readonly buttons = new Map<
    string,
    ProbandsListEntryActionButtonConfig
  >();

  constructor(@Host() private readonly parent: ProbandsListComponent) {}

  addEntryActionButton(
    actionId: string,
    buttonConfig: ProbandsListEntryActionButtonConfig
  ): void {
    this.buttons.set(actionId, buttonConfig);

    this.parent.updateEntryAction({
      columnName: this.columnName,
      header: this.actionHeader,
      buttons: Array.from(this.buttons.values()),
    });
  }
}
