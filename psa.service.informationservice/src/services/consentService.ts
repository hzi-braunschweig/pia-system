/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { thsConsentClient } from '../clients/thsConsentClient';
import { userserviceClient } from '../clients/userserviceClient';
import { InformationPortalDisabledError } from '../errors';
import { InformationPortalConsentResponse } from '../models/informationPortal';

/**
 * Orchestrates the information portal use cases:
 *  1. Visibility lookup against the userservice for the participant's study.
 *  2. Aggregated consent retrieval from the external backend, gated by the
 *     visibility check, with pseudonym-safe logging of upstream failures.
 */
export class ConsentService {
  public async isPortalVisible(study: string): Promise<boolean> {
    return userserviceClient.isInformationPortalEnabled(study);
  }

  public async getConsents(
    study: string,
    pseudonym: string
  ): Promise<InformationPortalConsentResponse> {
    if (!(await this.isPortalVisible(study))) {
      throw new InformationPortalDisabledError();
    }
    return thsConsentClient.fetchConsent(pseudonym);
  }
}

export const consentService = new ConsentService();
