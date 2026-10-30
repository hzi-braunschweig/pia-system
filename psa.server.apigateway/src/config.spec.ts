/*
 * SPDX-FileCopyrightText: 2021 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect } from 'chai';
import config from './config';
import { ProxyRoute } from './proxyRoute';
import { StatusCodes } from 'http-status-codes';

describe('Config', () => {
  it('isDevelopment should default to false', () => {
    expect(config.system.isDevelopment).to.be.false;
  });

  it('should forbid service /metrics by default', () => {
    const route = config.responseRoutes
      .filter(
        (r) =>
          r.path.endsWith('/metrics') &&
          r.response.statusCode === StatusCodes.FORBIDDEN
      )
      .map((r) => r.path);
    expect(route).to.include('/api/v1/compliance/metrics');
    expect(route).to.include('/api/v1/user/metrics');

    expect(route).to.include('/admin/api/v1/compliance/metrics');
    expect(route).to.include('/admin/api/v1/user/metrics');
  });

  it('should proxy questionnaire answers of the public MDAT api to the questionnaireservice', () => {
    const route = config.routes.find(
      (r) =>
        r.path ===
        '/public/api/v1/studies/:studyName/questionnaire/:identifier/answers'
    );
    if (!route) {
      throw new Error('route for questionnaire answers is missing in config');
    }

    const proxyRoute = new ProxyRoute(route);
    const requestPath =
      '/public/api/v1/studies/udertest/questionnaire/1/answers';

    expect(proxyRoute.matches(requestPath)).to.be.true;
    expect(
      proxyRoute.toUpstreamPath(new URL(requestPath, 'http://localhost:80'))
    ).to.equal('/public/studies/udertest/questionnaire/1/answers');
  });

  it('should proxy laboratory results of the public MDAT api to the sampletrackingservice', () => {
    const route = config.routes.find(
      (r) =>
        r.path === '/public/api/v1/studies/:studyName/sample/:sampleId/result'
    );
    if (!route) {
      throw new Error('route for laboratory results is missing in config');
    }

    const proxyRoute = new ProxyRoute(route);
    const requestPath = '/public/api/v1/studies/udertest/sample/SL-01/result';

    expect(proxyRoute.matches(requestPath)).to.be.true;
    expect(
      proxyRoute.toUpstreamPath(new URL(requestPath, 'http://localhost:80'))
    ).to.equal('/public/studies/udertest/sample/SL-01/result');
  });

  it('should proxy questionnaire-instance answers of the public MDAT api to the questionnaireservice', () => {
    const route = config.routes.find(
      (r) =>
        r.path ===
        '/public/api/v1/studies/:studyName/participants/:pseudonym/questionnaire-instances'
    );
    if (!route) {
      throw new Error('route for questionnaire-instances is missing in config');
    }

    const proxyRoute = new ProxyRoute(route);
    const requestPath =
      '/public/api/v1/studies/udertest/participants/1234567/questionnaire-instances/1/answers';

    expect(proxyRoute.matches(requestPath)).to.be.true;
    expect(
      proxyRoute.toUpstreamPath(new URL(requestPath, 'http://localhost:80'))
    ).to.equal(
      '/public/studies/udertest/participants/1234567/questionnaire-instances/1/answers'
    );
  });
});
