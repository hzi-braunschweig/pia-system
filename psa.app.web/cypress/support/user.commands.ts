/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { TOTP } from 'totp-generator';

import {
  CreateProbandRequest,
  ProbandOrigin,
} from '../../src/app/psa.app.core/models/proband';

import { getRandomId } from './helper.commands';
import { setupTotpForSysAdmin } from './totp';

import Chainable = Cypress.Chainable;
import JQueryWithSelector = Cypress.JQueryWithSelector;

export interface UserCredentials {
  username: string;
  password: string;
  totp?: string;
}

/**
 * Takes user credentials and performs a login in order to return a token for API requests
 *
 * @param user user to login
 * @param type specifies wether an admin or proband account should be logged in
 */
export function login(
  user: UserCredentials,
  type: 'admin' | 'proband'
): Chainable<string> {
  const optionalTotp = user.totp ? { totp: user.totp } : {};
  return cy
    .request({
      method: 'POST',
      url: `/api/v1/auth/realms/pia-${type}-realm/protocol/openid-connect/token`,
      form: true,
      body: {
        client_id: `pia-${type}-web-app-client`,
        grant_type: 'password',
        scope: 'openid',
        username: user.username,
        password: user.password,
        ...optionalTotp,
      },
    })
    .then((res) => cy.wrap(`${res.body.token_type} ${res.body.access_token}`));
}

export function loginProband(user: UserCredentials): Chainable<string> {
  return login(user, 'proband');
}

export function loginProfessional(user: UserCredentials): Chainable<string> {
  return login(user, 'admin');
}

export function loginSysAdmin(): Chainable<string> {
  return cy.fixture('users').then((users) =>
    cy
      .task<string | null>('readFileMaybe', '.e2e-totp-secret')
      .then((totpSecretOrNull) => {
        if (totpSecretOrNull === null) {
          return setupTotpForSysAdmin().then(() => loginSysAdmin());
        }

        const { otp } = TOTP.generate(totpSecretOrNull);

        return login(
          {
            ...users.existing.SysAdmin,
            totp: otp,
          },
          'admin'
        );
      })
  );
}

export function logoutParticipant(): Chainable<
  JQueryWithSelector<HTMLElement>
> {
  cy.get('[data-e2e="e2e-logout"]').click();
  // the participant app asks for confirmation before logging out
  cy.get('#confirmButton').click();
  // wait for the redirects to settle on the login page
  return cy.get('[data-e2e="login-form"]');
}

export function logoutProfessional(): Chainable<
  JQueryWithSelector<HTMLElement>
> {
  cy.get('[data-e2e="e2e-logout"]').click();
  // the admin app logs out without a confirmation dialog
  // wait for the redirects to settle on the login page
  return cy.get('[data-e2e="login-form"]');
}

export type StudyAccessLevel = 'read' | 'write' | 'admin';

export interface ProfessionalUser {
  username: string;
  role:
    | 'Forscher'
    | 'ProbandenManager'
    | 'EinwilligungsManager'
    | 'Untersuchungsteam';
  study_accesses: { study_id: string; access_level: StudyAccessLevel }[];
}

/**
 * Creates professional role via API and returns its credentials
 * @param user the user to create
 * @param studyId the study which the user has admin access to
 */
export function createProfessionalUser(
  user: ProfessionalUser,
  studyId: string
): Chainable<UserCredentials> {
  const body = {
    ...user,
    study_accesses: [
      { study_id: studyId, access_level: 'admin' },
      ...(user.study_accesses ?? []),
    ],
    temporaryPassword: false,
  };
  return cy
    .loginSysAdmin()
    .then((token) =>
      cy.request({
        method: 'POST',
        url: '/api/v1/user/admin/users',
        headers: { Authorization: token },
        body,
      })
    )
    .then(() => fetchPasswordForUser(user.username));
}

export interface Proband {
  pseudonym: string;
  compliance_labresults: boolean;
  compliance_samples: boolean;
  compliance_bloodsamples: boolean;
  study_center: string;
  examination_wave: number;
  study: string;
  ut_email?: string;
  ids?: string;
}

/**
 * Creates a proband and returns its credentials.
 *
 * @param proband Proband data to be created
 * @param studyName The name of the study the proband should participate
 */
export function createProband(
  proband: CreateProbandRequest,
  studyName: string
): Chainable<UserCredentials> {
  return (
    cy
      .fixture('users')
      // 1. create UT for study
      .then((users) =>
        cy.createProfessionalUser(users.new.Untersuchungsteam, studyName)
      )
      .as('untersuchungsTeamCredentials')
      .then((untersuchungsTeam) => cy.loginProfessional(untersuchungsTeam))
      // 2. register pseudonym
      .then((token) =>
        cy
          .request({
            method: 'POST',
            url: '/api/v1/user/admin/plannedprobands',
            headers: { Authorization: token },
            body: { pseudonyms: [proband.pseudonym] },
          })
          .then(() => cy.wrap(token))
      )
      // 3. register proband with pseudonym
      .then((token) =>
        cy
          .request({
            method: 'POST',
            url: `/api/v1/user/admin/studies/${studyName}/probands`,
            headers: { Authorization: token },
            body: { ...proband, temporaryPassword: false },
          })
          .then(() => cy.wrap(token))
      )
      // 4. get password of new proband
      .then((token) =>
        cy.request({
          method: 'GET',
          url: '/api/v1/user/admin/plannedprobands/' + proband.pseudonym,
          headers: { Authorization: token },
        })
      )
      .then((result) => ({
        username: result.body.user_id,
        password: result.body.password,
      }))
      .as('credentials')
      .then((credentials) => cy.login(credentials, 'proband'))
      // 5. delete UT
      .then(() => cy.get<UserCredentials>('@untersuchungsTeamCredentials'))
      .then((utCredentials) =>
        cy.deleteProfessionalUser(utCredentials.username)
      )
      .then(() => cy.get<UserCredentials>('@credentials'))
  );
}

/**
 * Creates a proband with random pseudonym prefixed with "E2E-Proband-".
 * Returns the probands credentials.
 *
 * @param studyId Study the proband has access to
 */
export function createRandomProband(
  studyId: string
): Chainable<UserCredentials> {
  return cy.createProband(
    {
      pseudonym: 'E2E-Proband-' + getRandomId(),
      complianceLabresults: true,
      complianceSamples: true,
      complianceBloodsamples: true,
      studyCenter: 'E2E-Testcenter',
      examinationWave: 1,
      origin: ProbandOrigin.INVESTIGATOR,
    },
    studyId
  );
}

export function deleteProfessionalUser(username): Chainable {
  return cy.loginSysAdmin().then((token) =>
    cy.request({
      method: 'DELETE',
      url: '/api/v1/user/admin/users/' + username,
      headers: { Authorization: token },
      failOnStatusCode: false,
    })
  );
}

export function deleteProband(username: string, studyId: string): Chainable {
  return cy.fixture('users').then((users) =>
    cy
      .createProfessionalUser(users.new.ProbandenManager, studyId)
      .as('probandenManagerCredentials')
      .then((credentials) => cy.loginProfessional(credentials))
      .then((token) =>
        cy.request({
          method: 'POST',
          url: '/api/v1/user/admin/pendingdeletions',
          headers: { Authorization: token },
          body: {
            requested_for: users.new.ProbandenManager.username, // this is not valid if 4 eyes opposition is active
            type: 'proband',
            for_id: username,
          },
        })
      )
      .then(() => cy.get<UserCredentials>('@probandenManagerCredentials'))
      .then((probandenManagerCredentials) =>
        cy.deleteProfessionalUser(probandenManagerCredentials.username)
      )
  );
}

/**
 * Summary of a message as returned by Mailpit's search/list endpoints.
 * Note: search results do NOT contain the body - it must be fetched
 * separately via {@link fetchMailpitMessage}.
 */
interface MailpitMessageSummary {
  ID: string;
  Subject: string;
}

/**
 * Full message details as returned by Mailpit's message endpoint.
 * `Text` and `HTML` are already decoded (no quoted-printable handling needed).
 */
interface MailpitMessage {
  Subject: string;
  Text: string;
  HTML: string;
}

export function fetchEmailVerificationLinkForUser(
  username: string,
  retryCount = 15
): Chainable<string> {
  return fetchFromMailboxWithRetry(
    username,
    retryCount,
    (summary) => summary.Subject === 'E-Mail verifizieren',
    (message) => extractLinkUrl(message.HTML)
  );
}

export function fetchWelcomeMailForUser(
  username: string,
  retryCount = 15
): Chainable<string> {
  return fetchFromMailboxWithRetry(
    username,
    retryCount,
    (summary) => summary.Subject.includes('Willkommen bei PIA'),
    (message) => message.HTML
  );
}

export function fetchPasswordResetLinkForUser(
  username: string,
  retryCount = 15
): Chainable<string> {
  return fetchFromMailboxWithRetry(
    username,
    retryCount,
    () => true,
    (message) => extractLinkUrl(message.HTML)
  );
}

export function fetchPasswordForUser(
  username: string,
  retryCount = 15
): Chainable<UserCredentials> {
  return fetchFromMailboxWithRetry(
    username,
    retryCount,
    () => true,
    // the password must be taken from the plain text part: in the HTML part
    // characters like & are HTML-escaped (&amp;) and would break the login
    (message) => extractPassword(message.Text)
  ).then((password) => cy.wrap({ username, password }));
}

/**
 * Searches Mailpit for the latest mail addressed to `username`, selects the
 * matching message via `matchFn`, fetches its full body and maps it via
 * `extractFn`. Retries the search while no (matching) mail is found yet,
 * waiting between attempts since delivery may take a moment.
 */
function fetchFromMailboxWithRetry(
  username: string,
  retryCount: number,
  matchFn: (summary: MailpitMessageSummary) => boolean,
  extractFn: (message: MailpitMessage) => string
): Chainable<string> {
  return searchMailpit(username).then((messages) => {
    const summary = messages.find(matchFn);
    if (!summary) {
      if (retryCount > 0) {
        return cy
          .wait(2000)
          .then(() =>
            fetchFromMailboxWithRetry(
              username,
              retryCount - 1,
              matchFn,
              extractFn
            )
          );
      }
      throw new Error(`No matching mail found for ${username}`);
    }
    return fetchMailpitMessage(summary.ID).then((message) =>
      cy.wrap(extractFn(message))
    );
  });
}

function mailserverBaseUrl(): string {
  return Cypress.env('MAILSERVER_BASEURL') || 'https://mail-pia-app';
}

function searchMailpit(username: string): Chainable<MailpitMessageSummary[]> {
  return cy
    .request({
      method: 'GET',
      url:
        mailserverBaseUrl() +
        `/api/v1/search?query=${encodeURIComponent(`to:${username}`)}&limit=5`,
    })
    .then((result) => cy.wrap(result.body.messages as MailpitMessageSummary[]));
}

function fetchMailpitMessage(id: string): Chainable<MailpitMessage> {
  return cy
    .request({
      method: 'GET',
      url: mailserverBaseUrl() + `/api/v1/message/${id}`,
    })
    .then((result) => cy.wrap(result.body as MailpitMessage));
}

function extractLinkUrl(body: string): string {
  const match = /<a href="(?<url>.*)" rel="nofollow">/.exec(body);
  const url = match?.groups?.['url'];
  if (!url) {
    throw new Error('Could not extract link URL from email body');
  }
  return url;
}

function extractPassword(body: string): string {
  const match =
    /(?:Ihr Passwort:|Ihr neues Passwort lautet:) (?<password>[^\n\r]*)/.exec(
      body
    );
  const password = match?.groups?.['password'];
  if (!password) {
    throw new Error('Could not extract password from email body');
  }
  return password;
}
