/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import Hapi from '@hapi/hapi';
import chai, { expect } from 'chai';
import chaiAsPromised from 'chai-as-promised';
import { AuthClientSettings, HttpConnection } from '../../config/configModel';
import { DecodedAccessToken } from './accessToken';
import { combineAuthenticators } from './combineAuthenticators';
import { HapiAuthentication, TsoaAuthenticator } from './tsoaAuthenticator';

chai.use(chaiAsPromised);

function createAuthClientSettings(): AuthClientSettings {
  const authPort = 5000;
  return {
    connection: new HttpConnection('authserver', authPort),
    realm: 'pia-admin-realm',
    clientId: 'someClientId',
    secret: 'someSecret',
  };
}

/**
 * Minimal authenticator that records which instance was reached by resolving its
 * marker as the token. Overrides `authenticate` so the test exercises routing
 * only, not token verification.
 */
class StubAuthenticator extends TsoaAuthenticator {
  public constructor(securityName: string, private readonly marker: string) {
    super(securityName, createAuthClientSettings());
  }

  public override readonly authenticate: HapiAuthentication = () => {
    const token: DecodedAccessToken = {
      username: this.marker,
      studies: [],
    };
    return Promise.resolve(token);
  };
}

describe('combineAuthenticators', () => {
  const request = {} as unknown as Hapi.Request;

  it('should dispatch to the authenticator matching the security name', async () => {
    const hapiAuthentication = combineAuthenticators(
      new StubAuthenticator('jwt-proband', 'proband-user'),
      new StubAuthenticator('jwt-admin', 'admin-user')
    );

    expect(
      (await hapiAuthentication(request, 'jwt-proband', [])).username
    ).to.equal('proband-user');
    expect(
      (await hapiAuthentication(request, 'jwt-admin', [])).username
    ).to.equal('admin-user');
  });

  it('should reject an unknown security name', async () => {
    const hapiAuthentication = combineAuthenticators(
      new StubAuthenticator('jwt-proband', 'proband-user')
    );

    await expect(
      hapiAuthentication(request, 'jwt-public', [])
    ).to.be.rejectedWith('Unknown security configuration "jwt-public"');
  });

  it('should throw when two authenticators share a security name', () => {
    expect(() =>
      combineAuthenticators(
        new StubAuthenticator('jwt-admin', 'a'),
        new StubAuthenticator('jwt-admin', 'b')
      )
    ).to.throw('Duplicate authenticator for security name "jwt-admin"');
  });
});
