/*
 * SPDX-FileCopyrightText: 2024 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Chart, Cron, Duration, Size } from 'cdk8s';
import {
  Cpu,
  CronJob,
  EnvValue,
  Handler,
  ImagePullPolicy,
  PersistentVolumeAccessMode,
  PersistentVolumeClaim,
  Service,
  Volume,
} from 'cdk8s-plus-25';
import { Construct } from 'constructs';
import { Configuration } from '../../configuration';
import { ServiceAccountWithImagePullSecrets } from '../../k8s/serviceAccountWithImagePullSecrets';
import { StatefulSetWithoutServiceLinks } from '../../k8s/statefulSetWithoutServiceLinks';

export abstract class DatabaseChart extends Chart {
  public readonly service: Service;

  public constructor(
    scope: Construct,
    serviceName: string,
    imageName: string,
    envVariables: Record<string, EnvValue>,
    configuration: Configuration
  ) {
    super(scope, serviceName);

    const dataVolumeClaim = new PersistentVolumeClaim(this, 'data-claim', {
      metadata: { ...configuration.getMetadata(), name: serviceName },
      accessModes: [PersistentVolumeAccessMode.READ_WRITE_ONCE],
      storage: Size.gibibytes(8),
      storageClassName: configuration.storageClassName,
    });

    const dataMigrationVolumeClaim = new PersistentVolumeClaim(
      this,
      'data-migration-claim',
      {
        metadata: {
          ...configuration.getMetadata(),
          name: serviceName + '-migration',
        },
        accessModes: [PersistentVolumeAccessMode.READ_WRITE_ONCE],
        storage: Size.gibibytes(8),
        storageClassName: configuration.storageClassName,
      }
    );

    const dataV18VolumeClaim = new PersistentVolumeClaim(
      this,
      'data-v18-claim',
      {
        metadata: {
          ...configuration.getMetadata(),
          name: serviceName + '-v18',
        },
        accessModes: [PersistentVolumeAccessMode.READ_WRITE_ONCE],
        storage: Size.gibibytes(8),
        storageClassName: configuration.storageClassName,
      }
    );

    const dataVolume = Volume.fromPersistentVolumeClaim(
      this,
      'data',
      dataVolumeClaim
    );

    const dataMigrationVolume = Volume.fromPersistentVolumeClaim(
      this,
      'data-migration',
      dataMigrationVolumeClaim
    );

    const dataV18Volume = Volume.fromPersistentVolumeClaim(
      this,
      'data-v18',
      dataV18VolumeClaim
    );

    const statefulSet = new StatefulSetWithoutServiceLinks(this, 'sts', {
      metadata: { ...configuration.getMetadata(), name: serviceName },
      podMetadata: configuration.getMetadata(),
      serviceAccount: new ServiceAccountWithImagePullSecrets(this, 'sa', {
        metadata: { ...configuration.getMetadata(), name: serviceName },
        imagePullSecrets: [configuration.dockerConfigSecret],
        automountToken: false,
      }),

      initContainers: [
        {
          image: configuration.getImage(imageName),
          command: ['/upgrade-10-18-prepare.sh'],
          name: 'upgrade-10-18',

          imagePullPolicy: ImagePullPolicy.IF_NOT_PRESENT,

          envVariables: envVariables,

          securityContext: {
            ...configuration.getDefaultSecurityContext(),
            ensureNonRoot: false,
            // the image is creating and writing to /config which prevents read only root
            readOnlyRootFilesystem: false,
          },

          resources: {
            cpu: {
              limit: Cpu.units(8),
              request: Cpu.units(1),
            },
            memory: {
              limit: Size.gibibytes(8),
              request: Size.gibibytes(0.5),
            },
          },

          volumeMounts: [
            {
              path: '/old-data/',
              volume: dataVolume,
              subPath: 'data',
              readOnly: true,
            },
            {
              path: '/migration-data/',
              volume: dataMigrationVolume,
              subPath: 'data',
            },
            {
              path: '/new-data/',
              volume: dataV18Volume,
              subPath: 'data',
            },
            {
              path: '/migration-markers/',
              volume: dataV18Volume,
              subPath: 'migration-markers',
            },
          ],
        },
      ],
      containers: [
        {
          image: configuration.getImage(imageName),

          imagePullPolicy: ImagePullPolicy.IF_NOT_PRESENT,

          envVariables: {
            ...envVariables,
            PGDATA: EnvValue.fromValue('/var/lib/postgresql/data'),
          },

          lifecycle: {
            preStop: Handler.fromCommand([
              'su',
              'postgres',
              '-c',
              'pg_ctl stop -w',
            ]),
          },

          ports: [
            {
              number: 5432,
              name: 'postgres',
            },
          ],

          securityContext: {
            ...configuration.getDefaultSecurityContext(),
            ensureNonRoot: false,
            // the image is creating and writing to /config which prevents read only root
            readOnlyRootFilesystem: false,
          },

          resources: {
            cpu: {
              limit: Cpu.units(8),
              request: Cpu.units(1),
            },
            memory: {
              limit: Size.gibibytes(8),
              request: Size.gibibytes(0.5),
            },
          },

          volumeMounts: [
            {
              path: '/var/lib/postgresql/data/',
              volume: dataV18Volume,
              subPath: 'data',
            },
          ],
        },
      ],
      service: new Service(this, 'service', {
        metadata: {
          ...configuration.getMetadata(),
          name: serviceName,
        },
        ports: [
          {
            name: 'postgres',
            port: 5432,
          },
        ],
      }),
      terminationGracePeriod: Duration.minutes(5),
    });

    this.service = statefulSet.service;

    new CronJob(this, 'vacuum', {
      metadata: {
        ...configuration.getMetadata(),
        name: serviceName + '-vacuum',
      },
      schedule: Cron.schedule({
        day: '5', // Friday
        hour: '20',
        minute: '0',
      }),
      serviceAccount: new ServiceAccountWithImagePullSecrets(
        this,
        'vacuum-cronjob-sa',
        {
          metadata: {
            ...configuration.getMetadata(),
            name: serviceName + '-vacuum',
          },
          imagePullSecrets: [configuration.dockerConfigSecret],
          automountToken: false,
        }
      ),
      containers: [
        {
          image: configuration.getImage(imageName),
          imagePullPolicy: ImagePullPolicy.IF_NOT_PRESENT,

          command: [
            'sh',
            '-c',
            `PGPASSWORD=$POSTGRES_PASSWORD exec vacuumdb --port=${this.service.port} --host=${this.service.name} --username=$POSTGRES_USER --dbname=$POSTGRES_DB --full --echo`,
          ],

          envVariables: {
            ...envVariables,
          },

          securityContext: {
            ...configuration.getDefaultSecurityContext(),
            ensureNonRoot: true,
            readOnlyRootFilesystem: true,
            user: 999,
          },

          resources: {
            cpu: {
              limit: Cpu.units(1),
              request: Cpu.units(0.1),
            },
            memory: {
              limit: Size.mebibytes(128),
              request: Size.mebibytes(128),
            },
          },
        },
      ],
    });
  }
}
