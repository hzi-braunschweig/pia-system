/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import short from 'short-uuid';

import {
  CreateProbandRequest,
  ProbandOrigin,
} from '../../src/app/psa.app.core/models/proband';

import { Credentials } from './sample-tracking.commands';
import { Study } from './study.commands';
import { fetchPasswordForUser, loginSysAdmin } from './user.commands';

import Chainable = Cypress.Chainable;

const translator = short();

export function getForscherToken(): Chainable {
  return cy
    .fixture('users')
    .then((res) => res.new.Forscher.username)
    .then((username) => fetchPasswordForUser(username.toString()))
    .then((res) =>
      cy.loginProfessional({ username: res.username, password: res.password })
    );
}

export function createStudy(body): Chainable {
  return loginSysAdmin().then((sysAdminToken) =>
    cy.request({
      method: 'POST',
      url: '/api/v1/user/admin/studies',
      headers: { Authorization: sysAdminToken },
      body,
    })
  );
}

export function createUser(body): Chainable {
  return loginSysAdmin().then((sysAdminToken) =>
    cy.request({
      headers: { Authorization: sysAdminToken },
      method: 'POST',
      url: '/api/v1/user/admin/users',
      body,
    })
  );
}

export function createPlannedProband(probandPseudonym, UTToken): Chainable {
  const pseudonym = [`${probandPseudonym}`];
  return cy.request({
    headers: { Authorization: UTToken },
    method: 'POST',
    url: '/api/v1/user/admin/plannedprobands',
    body: { pseudonyms: pseudonym },
  });
}

export function createProband(
  body: CreateProbandRequest,
  studyName: string,
  UTToken: string
): Chainable {
  return cy.request({
    headers: { Authorization: UTToken },
    method: 'POST',
    url: `/api/v1/user/admin/studies/${studyName}/probands`,
    body,
  });
}

export function updateProbandData(pseudonym, data, token): Chainable {
  return cy.request({
    headers: { Authorization: token },
    method: 'PUT',
    url: `/api/v1/personal/admin/personalData/proband/${pseudonym}`,
    body: data,
  });
}

export function login(
  username: string,
  password: string,
  skipUsername = false
): Chainable<JQuery<HTMLElement>> {
  // This wait spans the full visit → Angular bootstrap → Keycloak redirect
  // chain, so it needs more headroom than the default command timeout.
  cy.get('[data-e2e="login-form"]', { timeout: 60000 });

  if (!skipUsername) {
    cy.get('[data-e2e="login-input-username"]').type(username);
  }

  cy.get('[data-e2e="login-input-password"]').type(password, {
    parseSpecialCharSequences: false,
  });
  return cy.get('[data-e2e="login-button"]').click();
}

export function changePassword(newPass): void {
  cy.get('[data-e2e="login-update-form"]');

  cy.get('[data-e2e="login-password-new"]').type(newPass, {
    parseSpecialCharSequences: false,
  });
  cy.get('[data-e2e="login-password-confirm"]').type(newPass, {
    parseSpecialCharSequences: false,
  });

  cy.get('[data-e2e="login-submit-button"]').click();
}

export function loginWithCred(cred: Credentials) {
  return login(cred.username, cred.password);
}

export function createConsentForStudy(consent, studyId, token?): Chainable {
  if (token) {
    return cy.request({
      method: 'PUT',
      url: `/api/v1/compliance/admin/${studyId}/text`,
      headers: { Authorization: token },
      body: consent,
    });
  } else {
    return getForscherToken().then((forscherToken) =>
      cy.request({
        method: 'PUT',
        url: `/api/v1/compliance/${studyId}/text`,
        headers: { Authorization: forscherToken },
        body: consent,
      })
    );
  }
}

export function generateRandomProbandForStudy(): CreateProbandRequest {
  return {
    pseudonym: `e2e-tn-${translator.new().toLowerCase()}`,
    complianceLabresults: false,
    complianceSamples: false,
    complianceBloodsamples: false,
    studyCenter: 'hzi',
    examinationWave: 1,
    origin: ProbandOrigin.INVESTIGATOR,
  };
}

export function generateRandomProbandForStudyWithComplicances(): CreateProbandRequest {
  return {
    ...generateRandomProbandForStudy(),
    complianceBloodsamples: true,
    complianceLabresults: true,
    complianceSamples: true,
  };
}

export type RandomStudy = Study & {
  pseudonym_prefix: string | null;
  pseudonym_suffix_length: number | null;
};

export function generateRandomStudy(): RandomStudy {
  return {
    name: `e2e-teststudy-${translator.new()}`,
    description: 'Random study for random proband',
    pm_email: null,
    hub_email: null,
    pseudonym_prefix: null,
    pseudonym_suffix_length: null,
    has_open_self_registration: false,
    max_allowed_accounts_count: null,
    has_required_totp: false,
  };
}

export function getCredentialsForProbandByUsername(
  username,
  UTToken
): Chainable {
  return cy
    .request({
      method: 'GET',
      url: `/api/v1/user/admin/plannedprobands/${username}`,
      headers: { Authorization: UTToken },
    })
    .then((res) => ({ username, password: res.body.password }));
}

export function createWelcomeText(body, studyId, token): Chainable {
  return cy.request({
    method: 'PUT',
    url: `/api/v1/user/admin/studies/${studyId}/welcome-text`,
    headers: { Authorization: token },
    body,
  });
}

export function createQuestionnaire(questionnaire, token: string): Chainable {
  return cy.request({
    headers: { Authorization: token },
    method: 'POST',
    url: '/api/v1/questionnaire/admin/questionnaires',
    body: questionnaire,
  });
}

export function fetchEMailsByUsername(username): Chainable {
  const baseUrl = Cypress.env('MAILSERVER_BASEURL') || 'https://mail-pia-app';
  return cy
    .request({
      method: 'GET',
      url:
        baseUrl +
        `/api/v1/search?query=${encodeURIComponent(`to:${username}`)}`,
    })
    .then((res) => {
      // search results only contain message summaries (no body), so fetch the
      // full message for each match to expose its (already decoded) Text/HTML
      const messages = [];
      return cy
        .wrap(res.body.messages as { ID: string }[])
        .each((summary: { ID: string }) =>
          cy
            .request({
              method: 'GET',
              url: baseUrl + `/api/v1/message/${summary.ID}`,
            })
            .then((messageRes) => {
              messages.push(messageRes.body);
            })
        )
        .then(() => cy.wrap(messages));
    });
}
