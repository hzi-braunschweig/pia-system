/*
 * SPDX-FileCopyrightText: 2024 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { TOTP } from 'totp-generator';

import { generateRandomStudy, login } from '../../support/commands';
import { ADMIN_APP_URL } from '../../support/constants';
import { expectLocation } from '../../support/helper.commands';
import { Study, createStudy } from '../../support/study.commands';
import {
  loginSysAdmin,
  UserCredentials,
  createRandomProband,
} from '../../support/user.commands';

let study: Study | undefined;

interface ApiClient {
  clientId: string;
  secret: string;
}

function loginWithTotp(): void {
  cy.fixture('users')
    .then((res) =>
      cy.wrap<UserCredentials>(res.existing.SysAdmin).as('adminCredentials')
    )
    .then((credentials) => login(credentials.username, credentials.password));

  cy.readFile('.e2e-totp-secret').then((totpSecret) => {
    const { otp } = TOTP.generate(totpSecret);
    cy.get('#otp').type(otp);
    cy.get('#kc-login').click();
  });
}

describe('Release Test, role: "SysAdmin", Public API', () => {
  beforeEach(() => {
    // Ensure TOTP is configured
    loginSysAdmin();

    study = generateRandomStudy();
    createStudy(study);
  });

  it('should create a public API token and test different permission scenarios', () => {
    cy.visit(ADMIN_APP_URL);
    loginWithTotp();
    expectLocation('/admin/home');

    cy.get('[data-e2e="e2e-sidenav-content"]').contains('API').click();
    expectLocation('/admin/public-api');

    const permissionScenarios = [
      {
        name: 'METADATA',
        permissions: ['METADATA'],
        expectedScope: 'public-api-metadata',
        shouldSucceed: {
          metadata: true,
          idat: false,
          mdatExport: false,
        },
      },
      {
        name: 'IDAT',
        permissions: ['IDAT'],
        expectedScope: 'public-api-idat',
        shouldSucceed: {
          metadata: false,
          idat: true,
          mdatExport: false,
        },
      },
      {
        name: 'METADATA_MDAT',
        permissions: ['METADATA', 'MDAT'],
        expectedScope: 'public-api-metadata public-api-mdat',
        shouldSucceed: {
          metadata: true,
          idat: false,
          mdatExport: true,
        },
      },
      {
        name: 'No_Permissions',
        permissions: [],
        expectedScope: '',
        shouldSucceed: {
          metadata: false,
          idat: false,
          mdatExport: false,
        },
      },
    ];

    permissionScenarios.forEach((scenario) => {
      const clientName = `Test Client ${scenario.name}`;
      cy.get('body').then(($body) => {
        if ($body.text().includes(clientName)) {
          cy.contains('[data-unit="client-card"]', clientName)
            .find('[data-unit="delete-client-button"]')
            .click();
          cy.get('#confirmButton').click();
        }
      });
    });

    for (const scenario of permissionScenarios) {
      createRandomProband(study.name).as(`probandCredentials_${scenario.name}`);

      cy.intercept('GET', '**/studies').as('getStudies');

      cy.get('[data-unit="add-client-button"]').click();

      cy.wait('@getStudies');

      cy.get('input[formControlName="name"]').type(
        `Test Client ${scenario.name}`
      );

      cy.get('[data-e2e="studies-select"]').click();
      cy.contains('mat-option', study.name).click();
      cy.get('body').click('topLeft');

      scenario.permissions.forEach((permission) => {
        cy.get(`[data-e2e="permission-checkbox-${permission}"]`)
          .scrollIntoView()
          .should('be.visible')
          .within(() => {
            cy.get('input[type="checkbox"]').check({ force: true });
          });
      });

      cy.get('button[type="submit"]').click();
      cy.get('mat-dialog-container', { timeout: 10000 }).should('not.exist');

      // Wait for Keycloak to finish setting up the client
      cy.wait(2000);

      const clientName = `Test Client ${scenario.name}`;
      cy.contains('[data-unit="client-card"]', clientName).within(() => {
        cy.get('[data-unit="client-id-input"]')
          .invoke('val')
          .then((clientId) => {
            cy.get('[data-unit="client-secret-input"]')
              .invoke('val')
              .then((secret) => {
                const apiClient: ApiClient = {
                  clientId: clientId as string,
                  secret: secret as string,
                };

                cy.request({
                  method: 'POST',
                  url: '/api/v1/auth/realms/pia-admin-realm/protocol/openid-connect/token',
                  form: true,
                  failOnStatusCode: false,
                  body: {
                    grant_type: 'client_credentials',
                    client_id: apiClient.clientId,
                    client_secret: apiClient.secret,
                  },
                }).then((tokenResponse) => {
                  const accessToken = tokenResponse.body.access_token;
                  const authHeader = `Bearer ${accessToken}`;

                  cy.request({
                    method: 'GET',
                    url: `public/api/v1/studies/${study.name}/participants`,
                    headers: {
                      Authorization: authHeader,
                    },
                    failOnStatusCode: false,
                  }).then((response) => {
                    if (scenario.shouldSucceed.metadata) {
                      expect(response.status).to.equal(200);
                    } else {
                      expect(response.status).to.equal(403);
                    }
                  });

                  cy.get<UserCredentials>(
                    `@probandCredentials_${scenario.name}`
                  ).then((probandCredentials) => {
                    cy.request({
                      method: 'GET',
                      url: `/public/api/v1/studies/${study.name}/participants/${probandCredentials.username}/questionnaire-instances`,
                      headers: {
                        Authorization: authHeader,
                      },
                      failOnStatusCode: false,
                    }).then((response) => {
                      if (scenario.shouldSucceed.mdatExport) {
                        expect(response.status).to.be.oneOf([200, 404, 422]);
                      } else {
                        expect(response.status).to.equal(403);
                      }
                    });

                    cy.request({
                      method: 'PATCH',
                      url: `/public/api/v1/studies/${study.name}/participants/${probandCredentials.username}/personal-data`,
                      headers: {
                        Authorization: authHeader,
                        'Content-Type': 'application/json',
                      },
                      body: {
                        email: 'test@example.com',
                        comment: 'Test comment',
                      },
                      failOnStatusCode: false,
                    }).then((response) => {
                      if (scenario.shouldSucceed.idat) {
                        expect(response.status).to.be.oneOf([200, 404, 422]);
                      } else {
                        expect(response.status).to.equal(403);
                      }
                    });
                  });
                });
              });
          });
      });

      // Delete the client after testing
      cy.contains('[data-unit="client-card"]', clientName)
        .find('[data-unit="delete-client-button"]')
        .click();

      cy.get('#confirmButton').click();
    }
  });
});
