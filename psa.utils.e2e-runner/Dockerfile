# syntax=docker/dockerfile:1.24@sha256:87999aa3d42bdc6bea60565083ee17e86d1f3339802f543c0d03998580f9cb89

FROM cypress/browsers:node-24.11.0@sha256:368e3002f130d3d68f30b21f61b106f1cf583e9176c9d0ed464e565c31db9bc6 AS dev

ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

RUN npm i -g install corepack

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME/bin:$PATH"
RUN corepack enable pnpm && corepack prepare pnpm@11.13.0 --activate

RUN apt-get update && \
    apt-get install -y --no-install-recommends curl jq rsync && \
    apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /repo

################################################################

FROM dev AS pruner

RUN pnpm install -g turbo@2.5.8

ENV DIR=psa.app.web
RUN --mount=type=bind,source=.,target=/repo \
    turbo prune $(jq -r '.name' /repo/$DIR/package.json) --out-dir /full && \
    rsync -av --include '*/' --include 'pnpm-lock.yaml' --include='package.json' --exclude '*' --prune-empty-dirs /full/ /json/

################################################################

FROM dev AS final

COPY --link --exclude='pnpm-lock.yaml' --exclude='pnpm-workspace.yaml' --exclude='**/package.json' --from=pruner /json/ .
COPY --link ./pnpm-lock.yaml ./pnpm-lock.yaml
COPY --link ./pnpm-workspace.yaml ./pnpm-workspace.yaml
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc pnpm fetch

COPY --link --exclude='pnpm-lock.yaml' --exclude='pnpm-workspace.yaml' --from=pruner /json/ .
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc pnpm install --frozen-lockfile

COPY --link --exclude='pnpm-lock.yaml' --exclude='pnpm-workspace.yaml' --from=pruner /full/ .

ENV DIR=psa.app.web
RUN pnpm --filter {${DIR}}^... build

ENV NODE_PATH=/repo/$DIR/node_modules
ENV PATH=$PATH:/repo/$DIR/node_modules/.bin

# use bash as default shell
# otherwise we will get "sh: 1: set: Illegal option -o pipefail" on gitlab-ci
RUN ln -snf /bin/bash /bin/sh
