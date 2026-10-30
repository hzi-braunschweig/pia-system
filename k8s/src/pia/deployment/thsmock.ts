/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Chart, Size } from 'cdk8s';
import { Construct } from 'constructs';
import { Configuration } from '../../configuration';
import { Cpu, ImagePullPolicy, Service } from 'cdk8s-plus-25';
import { ServiceAccountWithImagePullSecrets } from '../../k8s/serviceAccountWithImagePullSecrets';
import { DeploymentWithoutServiceLinks } from '../../k8s/deploymentWithoutServiceLinks';

/**
 * Stateless nginx container that serves the documented THS consent example
 * payload. Used pre-go-live to exercise the {@link InformationService}
 * adapter without depending on the real NAKO trust agency backend.
 *
 * The mock is an independent deployment artefact so that switching to
 * production data is purely a configuration / image change on the
 * information service.
 */
export class ThsMock extends Chart {
  public readonly service: Service;

  public constructor(scope: Construct, configuration: Configuration) {
    super(scope, 'thsmock');

    const deployment = new DeploymentWithoutServiceLinks(this, 'deployment', {
      metadata: { ...configuration.getMetadata(), name: 'thsmock' },
      podMetadata: configuration.getMetadata(),

      serviceAccount: new ServiceAccountWithImagePullSecrets(this, 'sa', {
        metadata: { ...configuration.getMetadata(), name: 'thsmock' },
        imagePullSecrets: [configuration.dockerConfigSecret],
        automountToken: false,
      }),

      replicas: 1,

      containers: [
        {
          image: configuration.getImage('psa.service.thsmock'),
          imagePullPolicy: ImagePullPolicy.IF_NOT_PRESENT,

          ports: [
            {
              name: 'http',
              number: 8080,
            },
          ],

          securityContext: {
            ...configuration.getDefaultSecurityContext(),
            ensureNonRoot: false,
            readOnlyRootFilesystem: false,
          },

          resources: {
            cpu: {
              request: Cpu.units(0.05),
              limit: Cpu.units(0.5),
            },
            memory: {
              request: Size.mebibytes(16),
              limit: Size.mebibytes(128),
            },
          },
        },
      ],
    });

    this.service = new Service(this, 'service', {
      metadata: { ...configuration.getMetadata(), name: 'thsmock' },
      ports: [
        {
          port: 8080,
          name: 'http',
        },
      ],
      selector: deployment,
    });
  }
}
