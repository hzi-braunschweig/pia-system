/*
 * SPDX-FileCopyrightText: 2023 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import Hapi from '@hapi/hapi';
import chai, { expect } from 'chai';
import chaiAsPromised from 'chai-as-promised';
import { AuthClientSettings, HttpConnection } from '../../config/configModel';
import { PublicApiAuthenticator } from './publicApiAuthenticator';
import { AuthServerMock } from '../../test/authServerMock';
import { AuthTokenMockBuilder } from '../../test/authTokenMockBuilder';
import { ApiRole } from './apiPermissions';
import { InvalidAuthorizationTokenError } from '../..';

chai.use(chaiAsPromised);

describe('PublicApiAuthenticator', () => {
  const authenticate = new PublicApiAuthenticator(createAuthClientSettings())
    .authenticate;

  beforeEach(() => AuthServerMock.adminRealm().returnValid());
  afterEach(() => AuthServerMock.cleanAll());

  it('should throw if given security name is unequal to the configured one', async () => {
    await expect(
      authenticate(
        createRequest(['public-api-mdat-lab']),
        'someOtherSecurityName',
        ['public-api-mdat-lab']
      )
    ).to.be.rejectedWith('Unknown security configuration');
  });

  it('should throw if no token was found', async () => {
    const request = createRequest([], {
      headers: {},
    });

    await expect(
      authenticate(request, 'jwt-public', ['public-api-mdat-lab'])
    ).to.be.rejectedWith('No or invalid authorization token provided');
  });

  it('should throw if token cannot be decoded', async () => {
    const request = createRequest([], {
      headers: {
        authorization: 'Bearer invalidToken',
      },
    });

    await expect(
      authenticate(request, 'jwt-public', ['public-api-mdat-lab'])
    ).to.be.rejectedWith('No or invalid authorization token provided');
  });

  it('should throw if token is invalid', () => {
    AuthServerMock.cleanAll();
    AuthServerMock.adminRealm().returnInvalid();

    return expect(
      authenticate(createRequest(), 'jwt-public', ['public-api-mdat-lab'])
    ).to.be.rejectedWith('No or invalid authorization token provided');
  });

  // The credentials type guard must reject structurally invalid tokens up
  // front (instead of letting a later property access blow up). It requires a
  // string[] `studies`; `username` is deliberately NOT required, because
  // public-API tokens are client_credentials service-account tokens that carry
  // no `username` claim.
  const malformedPayloads: { description: string; payload: object }[] = [
    {
      description: 'is missing the studies claim',
      payload: { username: 'public-api-client-user' },
    },
    {
      description: 'has a non-array studies claim',
      payload: { username: 'public-api-client-user', studies: 'Teststudy' },
    },
    {
      description: 'has a non-string entry in studies',
      payload: { username: 'public-api-client-user', studies: [{}] },
    },
  ];

  malformedPayloads.forEach(({ description, payload }) => {
    it(`should throw if the token ${description}`, async () => {
      const header = toBase64(JSON.stringify({ alg: 'RS512', typ: 'JWT' }));
      const request = createRequest([], {
        headers: {
          authorization: `Bearer ${header}.${toBase64(
            JSON.stringify(payload)
          )}.${toBase64('signature')}`,
        },
      });

      await expect(
        authenticate(request, 'jwt-public', ['public-api-mdat-lab'])
      ).to.be.rejectedWith(new InvalidAuthorizationTokenError().message);
    });
  });

  it('should throw if study access is missing', async () => {
    const request = createRequest(['public-api-mdat-lab'], {
      params: {
        studyName: 'SomeOtherStudy',
      },
    });

    await expect(
      authenticate(request, 'jwt-public', ['public-api-mdat-lab'])
    ).to.be.rejectedWith(
      'Requesting user has no access to study "SomeOtherStudy"'
    );
  });

  it('should not throw if study name is not part of the url', async () => {
    const request = createRequest(['public-api-mdat-lab'], {
      params: {
        questionnaireId: '1234',
      },
    });

    await expect(authenticate(request, 'jwt-public', ['public-api-mdat-lab']))
      .not.to.be.rejected;
  });

  it('should return the decoded token', async () => {
    const request = createRequest(['public-api-mdat-lab']);

    const decodedToken = await authenticate(request, 'jwt-public', [
      'public-api-mdat-lab',
    ]);

    expect(decodedToken.username).to.equal(undefined);
    expect(decodedToken.studies).to.deep.equal(['Teststudy']);
  });

  // The public API is reached by client_credentials service-account tokens,
  // which carry no real user. A user token (non-empty `username`) hitting this
  // authenticator is a misconfiguration and must be rejected, so the
  // SystemAccessToken return type stays honest.
  it('should reject a user token (non-empty username)', async () => {
    const request = createRequest(['public-api-mdat-lab'], {
      headers: {
        Authorization: AuthTokenMockBuilder.createToken({
          username: 'a-real-person',
          roles: ['public-api-mdat-lab'],
          studies: ['Teststudy'],
        }),
      },
    });

    await expect(
      authenticate(request, 'jwt-public', ['public-api-mdat-lab'])
    ).to.be.rejectedWith('No or invalid authorization token provided');
  });

  describe('scopes', () => {
    it('should throw if no scopes are provided', async () => {
      await expect(
        authenticate(
          createRequest(),
          'jwt-public',
          undefined as unknown as ApiRole[]
        )
      ).to.be.rejectedWith('No scopes provided for authenticator');
    });

    it('should throw if empty scopes array is provided', async () => {
      await expect(
        authenticate(createRequest(), 'jwt-public', [])
      ).to.be.rejectedWith('No scopes provided for authenticator');
    });

    it('should accept token if required scope is provided', async () => {
      const request = createRequest(['public-api-mdat-lab']);

      await expect(authenticate(request, 'jwt-public', ['public-api-mdat-lab']))
        .not.to.be.rejected;
    });

    it('should accept token if any of the required scopes is provided', async () => {
      const request = createRequest(['public-api-mdat']);

      await expect(
        authenticate(request, 'jwt-public', [
          'public-api-mdat',
          'public-api-metadata',
          'public-api-idat',
        ])
      ).not.to.be.rejected;
    });

    it('should throw if none of the required scopes are provided', async () => {
      const request = createRequest(['public-api-mdat-lab']);

      await expect(
        authenticate(request, 'jwt-public', [
          'public-api-idat',
          'public-api-metadata',
        ])
      ).to.be.rejectedWith(
        'Missing required role(s): public-api-idat, public-api-metadata'
      );
    });
  });

  function createRequest(
    scopes: ApiRole[] = ['public-api-mdat-lab'],
    overwrites: Partial<Hapi.Request> = {}
  ): Hapi.Request {
    return {
      headers: {
        Authorization: AuthTokenMockBuilder.createToken({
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

  function toBase64(value: string): string {
    return Buffer.from(value).toString('base64').replace(/=/g, '');
  }

  function createAuthClientSettings(): AuthClientSettings {
    const authPort = 5000;
    return {
      connection: new HttpConnection('authserver', authPort),
      realm: 'pia-admin-realm',
      clientId: 'someClientId',
      secret: 'someSecret',
    };
  }
});
