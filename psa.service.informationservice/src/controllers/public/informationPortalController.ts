/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  AuthenticatedRequest,
  UserAccessToken,
  getProbandStudy,
  probandSecurity,
} from '@pia/lib-service-core';
import { Controller, Get, Request, Route, Security, Tags } from 'tsoa';
import {
  InformationPortalConsentResponse,
  InformationPortalVisibilityResponse,
} from '../../models/informationPortal';
import { consentService } from '../../services/consentService';

const PROBAND_ROLE = 'Proband';

@Route('informationportal')
@Tags('InformationPortal')
export class InformationPortalController extends Controller {
  /**
   * Returns whether the information portal is enabled for the authenticated
   * participant's study.
   */
  @Security(probandSecurity, [PROBAND_ROLE])
  @Get('visibility')
  public async getVisibility(
    @Request() request: AuthenticatedRequest<UserAccessToken>
  ): Promise<InformationPortalVisibilityResponse> {
    const study = getProbandStudy(request.user);
    const visible = await consentService.isPortalVisible(study);
    return { visible };
  }

  /**
   * Returns the aggregated consent state of the authenticated participant
   * as reported by the configured external backend.
   */
  @Security(probandSecurity, [PROBAND_ROLE])
  @Get('consents')
  public async getConsents(
    @Request() request: AuthenticatedRequest<UserAccessToken>
  ): Promise<InformationPortalConsentResponse> {
    const study = getProbandStudy(request.user);
    return consentService.getConsents(study, request.user.username);
  }
}
