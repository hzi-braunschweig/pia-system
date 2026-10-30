/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import Joi from 'joi';

/**
 * Single consent module within an aggregated consent template group.
 */
export interface ConsentModule {
  /** Technical identifier of the module, e.g. `M2_SE`. */
  moduleName: string;
  /** Short label used for list rendering. */
  moduleShortText: string;
  /** Long-form description shown when the module is expanded in the UI. */
  description: string;
  /** Sort order within the surrounding consent template group. */
  orderNumber: number;
  /** Unix timestamp in milliseconds (int64) of the most recent consent decision. */
  consentDate: number;
  /** `true` if consent was given, `false` otherwise. */
  consented: boolean;
}

/**
 * Group of consent modules sharing the same consent template.
 */
export interface AggregatedConsentModule {
  domainName: string;
  consentTemplateName: string;
  consentTemplateTitle: string;
  modules: ConsentModule[];
}

/**
 * Internal, PIA-neutral response shape for the information portal consent
 * endpoint. Structurally identical to the NAKO `AggregatedConsentResponse`
 * but renamed so that future cross-source unification is a rename plus
 * mapping rather than a structural break.
 */
export interface InformationPortalConsentResponse {
  aggregatedModules: AggregatedConsentModule[];
}

export interface InformationPortalVisibilityResponse {
  visible: boolean;
}

const consentModuleValidator = Joi.object<ConsentModule>({
  moduleName: Joi.string().required(),
  moduleShortText: Joi.string().required(),
  description: Joi.string().required(),
  orderNumber: Joi.number().integer().required(),
  consentDate: Joi.number().integer().required(),
  consented: Joi.boolean().required(),
});

const aggregatedConsentModuleValidator = Joi.object<AggregatedConsentModule>({
  domainName: Joi.string().required(),
  consentTemplateName: Joi.string().required(),
  consentTemplateTitle: Joi.string().required(),
  modules: Joi.array().items(consentModuleValidator).required(),
});

/**
 * Validates the consent payload received from the external trust agency
 * backend. The data comes from an external service, so it is checked against
 * the agreed schema before it is trusted and forwarded to the participant.
 * Unknown fields are tolerated (so additive backend changes do not break us)
 * but stripped from the validated value, so only the agreed shape is forwarded.
 */
export const informationPortalConsentResponseValidator =
  Joi.object<InformationPortalConsentResponse>({
    aggregatedModules: Joi.array()
      .items(aggregatedConsentModuleValidator)
      .required(),
  });
