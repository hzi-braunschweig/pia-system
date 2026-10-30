/*
 * SPDX-FileCopyrightText: 2022 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import jsQR from 'jsqr';
import { TOTP } from 'totp-generator';

import { login } from './commands';
import { UserCredentials } from './user.commands';

import Chainable = Cypress.Chainable;

const appUrl = '/admin/';

export function setupTotpForSysAdmin(): Chainable {
  return cy.url().then((originalUrl) => {
    cy.visit(appUrl);

    return cy
      .fixture('users')
      .then((res) => cy.wrap<UserCredentials>(res.existing.SysAdmin))
      .then((credentials) => login(credentials.username, credentials.password))
      .then(() => cy.get('#kc-content'))
      .then((content) => {
        // as soon as the content is rendered, check if we are in totp setup
        if (content.find('#kc-totp-secret-qr-code').length > 0) {
          cy.get('#kc-totp-secret-qr-code')
            .invoke('attr', 'src')
            .then((imageSrc) => {
              return cy.window().then((win) => {
                return readQrCodeFromImage(win, imageSrc).then((totpQrCode) => {
                  cy.log('totpQrCode:', totpQrCode);

                  const totpSecret = readTotpSecretFromQrCodeData(totpQrCode);
                  cy.log('totpSecret:', totpSecret);

                  const { otp } = TOTP.generate(totpSecret);
                  cy.log('otp:', otp);

                  cy.get('#kc-totp-settings-form #totp').type(otp);
                  cy.get('#saveTOTPBtn').click();

                  cy.expectPathname('/admin/home');
                  cy.get('[data-e2e="e2e-logout"]').click();

                  cy.writeFile('.e2e-totp-secret', totpSecret);
                  cy.wrap(totpSecret).as('totpSecret');
                });
              });
            });
        } else {
          cy.log('totp already configured. Skipping setup...');
          cy.readFile('.e2e-totp-secret').then((totpSecret) =>
            cy.wrap(totpSecret).as('totpSecret')
          );
        }
        cy.visit(originalUrl);
      });
  });
}

/**
 * Reads and decodes a QR code from an image source.
 *
 * This function uses the HTML Canvas API to extract pixel data from an image,
 * which is then processed by the jsQR library to decode the QR code content.
 *
 * @param win - The Window object (used to access the DOM)
 * @param imageSrc - The image source (can be a data URL, blob URL, or regular image path)
 * @returns A Cypress chainable that resolves to the decoded QR code string
 */
function readQrCodeFromImage(
  win: Window,
  imageSrc: string
): Cypress.Chainable<string> {
  return cy.wrap(
    new Promise<string>((resolve, reject) => {
      // Create an image element to load the QR code image
      const img = win.document.createElement('img');

      img.onload = (): void => {
        // Create a canvas element to extract pixel data from the image
        // Canvas is needed because jsQR requires raw pixel data (RGBA values).
        // The HTMLImageElement API doesn't expose pixel data - it's a high-level API
        // for displaying images. Canvas provides getImageData() to access the underlying
        // pixel buffer (an array of RGBA values for each pixel).
        const canvas = win.document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;

        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        // Draw the image onto the canvas
        ctx.drawImage(img, 0, 0);

        // Extract the raw pixel data from the canvas
        const qrImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        // Use jsQR library to decode the QR code from the pixel data
        const code = jsQR(
          qrImageData.data,
          qrImageData.width,
          qrImageData.height
        );

        if (!code) {
          reject(new Error('Could not read QR code from image'));
          return;
        }

        // Return the decoded QR code content (typically a URL or text string)
        resolve(code.data);
      };

      // Handle image loading errors
      img.onerror = (): void => reject(new Error('Failed to load image'));

      // Start loading the image by setting its source
      // This triggers the onload callback once the image is fully loaded
      img.src = imageSrc;
    })
  );
}

/**
 * Example: otpauth://totp/PIA%20Admin%20App:e2e-admin%40example.com?secret=J5AVIVSRMNWUOT3MM5HU46TDJ5TUQOKU&digits=6&algorithm=SHA1&issuer=PIA%20Admin%20App&period=30
 */
function readTotpSecretFromQrCodeData(qrCodeData: string): string {
  const start = qrCodeData.indexOf('secret=') + 7;
  const end = qrCodeData.indexOf('&digits');
  return qrCodeData.slice(start, end);
}
