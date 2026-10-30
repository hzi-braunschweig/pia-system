/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { expect } from 'chai';
import * as sinon from 'sinon';
import { UserserviceClient } from '@pia-system/lib-http-clients-internal';
import { ThsConsentClient } from '../clients/thsConsentClient';
import { InformationPortalDisabledError } from '../errors';
import { ConsentService } from './consentService';

describe('ConsentService', () => {
  const sandbox = sinon.createSandbox();
  let service: ConsentService;
  let isInformationPortalEnabled: sinon.SinonStub;
  let fetchConsent: sinon.SinonStub;

  beforeEach(() => {
    service = new ConsentService();
    isInformationPortalEnabled = sandbox.stub(
      UserserviceClient.prototype,
      'isInformationPortalEnabled'
    );
    fetchConsent = sandbox.stub(ThsConsentClient.prototype, 'fetchConsent');
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('isPortalVisible', () => {
    it('returns false when the study has the portal disabled', async () => {
      isInformationPortalEnabled.resolves(false);

      const result = await service.isPortalVisible('NAKO-Test');

      expect(result).to.be.false;
    });

    it('returns true when the study has the portal enabled', async () => {
      isInformationPortalEnabled.resolves(true);

      const result = await service.isPortalVisible('NAKO-Test');

      expect(result).to.be.true;
    });
  });

  describe('getConsents', () => {
    it('throws InformationPortalDisabledError when the study has the portal disabled', async () => {
      isInformationPortalEnabled.resolves(false);

      let caught: unknown;
      try {
        await service.getConsents('NAKO-Test', 'test-1');
      } catch (err) {
        caught = err;
      }
      expect(caught).to.be.instanceOf(InformationPortalDisabledError);
      expect(fetchConsent.called).to.be.false;
    });

    it('returns the consent payload from the THS client when the study has the portal enabled', async () => {
      const payload = { aggregatedModules: [] };
      isInformationPortalEnabled.resolves(true);
      fetchConsent.resolves(payload);

      const result = await service.getConsents('NAKO-Test', 'test-1');

      expect(result).to.equal(payload);
      expect(fetchConsent.calledOnceWith('test-1')).to.be.true;
    });
  });
});
