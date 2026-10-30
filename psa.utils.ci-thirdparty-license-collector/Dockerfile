# syntax=docker/dockerfile:1.24@sha256:87999aa3d42bdc6bea60565083ee17e86d1f3339802f543c0d03998580f9cb89

FROM dhi.io/node:24.18.0-alpine-dev@sha256:d508453231109fbe96a39045ecc794ac18f8b99ca218a0806833d65bb2750e03 AS base

RUN apk --update --no-cache add curl tzdata bash chromium ttf-dejavu ttf-liberation ttf-freefont sed

ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME/bin:$PATH"
RUN corepack enable pnpm && corepack prepare pnpm@11.13.0 --activate

################################################################

FROM base AS dev

RUN apk --update --no-cache add rsync

WORKDIR /repo
ENV CYPRESS_INSTALL_BINARY=0
ENV CHROME_BIN=/usr/bin/chromium-browser

################################################################

FROM dev AS pruner

RUN --mount=type=bind,source=.,target=/full \
    rsync -av --include '*/' --include 'pnpm-lock.yaml' --include='package.json' --exclude '*' --prune-empty-dirs /full/ /json/

################################################################

FROM dev AS install

COPY --link --exclude='pnpm-lock.yaml' --exclude='pnpm-workspace.yaml' --exclude='**/package.json' --from=pruner /json/ .
COPY --link ./pnpm-lock.yaml ./pnpm-lock.yaml
COPY --link ./pnpm-workspace.yaml ./pnpm-workspace.yaml
RUN pnpm fetch

COPY --link --exclude='pnpm-lock.yaml' --exclude='pnpm-workspace.yaml' --from=pruner /json/ .
RUN pnpm install --frozen-lockfile

COPY psa.tsconfig psa.tsconfig
COPY psa.eslint-config psa.eslint-config
COPY psa.lib.licensecollector psa.lib.licensecollector

RUN pnpm --filter "{psa.lib.licensecollector}..." run build
RUN pnpm add -g /repo/psa.lib.licensecollector

RUN licensecollector -d -f text -t ./THIRD_PARTY_LICENSES --reportUnusedCompleter .

################################################################

FROM scratch AS raw

COPY --from=install /repo/THIRD_PARTY_LICENSES /THIRD_PARTY_LICENSES

################################################################

FROM base AS final

COPY --from=install /repo/THIRD_PARTY_LICENSES /THIRD_PARTY_LICENSES_UPDATED
