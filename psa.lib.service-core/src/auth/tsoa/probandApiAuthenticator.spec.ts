/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import Hapi from '@hapi/hapi';
import chai, { expect } from 'chai';
import chaiAsPromised from 'chai-as-promised';
import { AuthClientSettings, HttpConnection } from '../../config/configModel';
import { ProbandApiAuthenticator } from './probandApiAuthenticator';
import { AuthServerMock } from '../../test/authServerMock';
import { AuthTokenMockBuilder } from '../../test/authTokenMockBuilder';
import { RealmRole } from '../shared/realmRole';

chai.use(chaiAsPromised);

describe('ProbandApiAuthenticator', () => {
  const authenticate = new ProbandApiAuthenticator(createAuthClientSettings())
    .authenticate;

  beforeEach(() => AuthServerMock.probandRealm().returnValid());
  afterEach(() => AuthServerMock.cleanAll());

  it('should throw if given security name is unequal to the configured one', async () => {
    await expect(
      authenticate(createRequest(['Proband']), 'someOtherSecurityName', [
        'Proband',
      ])
    ).to.be.rejectedWith('Unknown security configuration');
  });

  it('should throw if no token was found', async () => {
    const request = createRequest([], {
      headers: {},
    });

    await expect(
      authenticate(request, 'jwt-proband', ['Proband'])
    ).to.be.rejectedWith('No or invalid authorization token provided');
  });

  it('should throw if token cannot be decoded', async () => {
    const request = createRequest([], {
      headers: {
        authorization: 'Bearer invalidToken',
      },
    });

    await expect(
      authenticate(request, 'jwt-proband', ['Proband'])
    ).to.be.rejectedWith('No or invalid authorization token provided');
  });

  it('should throw if token is invalid', () => {
    AuthServerMock.cleanAll();
    AuthServerMock.probandRealm().returnInvalid();

    return expect(
      authenticate(createRequest(), 'jwt-proband', ['Proband'])
    ).to.be.rejectedWith('No or invalid authorization token provided');
  });

  it('should throw if study access is missing', async () => {
    const request = createRequest(['Proband'], {
      params: {
        studyName: 'SomeOtherStudy',
      },
    });

    await expect(
      authenticate(request, 'jwt-proband', ['Proband'])
    ).to.be.rejectedWith(
      'Requesting user has no access to study "SomeOtherStudy"'
    );
  });

  it('should not throw if study name is not part of the url', async () => {
    const request = createRequest(['Proband'], {
      params: {
        questionnaireId: '1234',
      },
    });

    await expect(authenticate(request, 'jwt-proband', ['Proband'])).not.to.be
      .rejected;
  });

  it('should return the decoded token', async () => {
    const request = createRequest(['Proband']);

    const decodedToken = await authenticate(request, 'jwt-proband', [
      'Proband',
    ]);

    expect(decodedToken.username).to.equal('proband-user');
    expect(decodedToken.studies).to.deep.equal(['Teststudy']);
  });

  // The proband API is reached by real users. A service-account token (no
  // `username`) hitting this authenticator is a misconfiguration and must be
  // rejected, so the UserAccessToken return type stays honest.
  it('should reject a system token (no username)', async () => {
    const request = createRequest(['Proband'], {
      headers: {
        Authorization: AuthTokenMockBuilder.createToken({
          username: '',
          roles: ['Proband'],
          studies: ['Teststudy'],
        }),
      },
    });

    await expect(
      authenticate(request, 'jwt-proband', ['Proband'])
    ).to.be.rejectedWith('No or invalid authorization token provided');
  });

  describe('scopes', () => {
    it('should throw if no scopes are provided', async () => {
      await expect(
        authenticate(
          createRequest(),
          'jwt-proband',
          undefined as unknown as RealmRole[]
        )
      ).to.be.rejectedWith('No scopes provided for authenticator');
    });

    it('should throw if empty scopes array is provided', async () => {
      await expect(
        authenticate(createRequest(), 'jwt-proband', [])
      ).to.be.rejectedWith('No scopes provided for authenticator');
    });

    it('should accept token if required scope is provided', async () => {
      const request = createRequest(['Proband']);

      await expect(authenticate(request, 'jwt-proband', ['Proband'])).not.to.be
        .rejected;
    });

    it('should accept token if any of the required scopes is provided', async () => {
      const request = createRequest(['Proband']);

      await expect(
        authenticate(request, 'jwt-proband', [
          'Proband',
          'Forscher',
          'SysAdmin',
        ])
      ).not.to.be.rejected;
    });

    it('should throw if none of the required scopes are provided', async () => {
      const request = createRequest(['Proband']);

      await expect(
        authenticate(request, 'jwt-proband', ['Forscher', 'SysAdmin'])
      ).to.be.rejectedWith('Missing required role(s): Forscher, SysAdmin');
    });
  });

  function createRequest(
    scopes: RealmRole[] = ['Proband'],
    overwrites: Partial<Hapi.Request> = {}
  ): Hapi.Request {
    return {
      headers: {
        Authorization: AuthTokenMockBuilder.createToken({
          username: 'proband-user',
          roles: scopes,
          studies: ['Teststudy'],
        }),
      },
      params: {
        studyName: 'Teststudy',
      },
      ...overwrites,
    } as unknown as Hapi.Request;
  }

  function createAuthClientSettings(): AuthClientSettings {
    const authPort = 5000;
    return {
      connection: new HttpConnection('authserver', authPort),
      realm: 'pia-proband-realm',
      clientId: 'someClientId',
      secret: 'someSecret',
    };
  }
});
