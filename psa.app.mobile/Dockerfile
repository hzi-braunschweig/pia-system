# syntax=docker/dockerfile:1.24@sha256:87999aa3d42bdc6bea60565083ee17e86d1f3339802f543c0d03998580f9cb89

FROM dhi.io/node:24.18.0-alpine-dev@sha256:d508453231109fbe96a39045ecc794ac18f8b99ca218a0806833d65bb2750e03 AS dev

RUN apk --update --no-cache add curl tzdata bash chromium ttf-dejavu ttf-liberation ttf-freefont sed

ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME/bin:$PATH"
RUN corepack enable pnpm && corepack prepare pnpm@11.13.0 --activate

RUN apk --update --no-cache add jq g++ make python3 rsync

WORKDIR /repo
ENV CYPRESS_INSTALL_BINARY=0
ENV CHROME_BIN=/usr/bin/chromium-browser

# install Ionic CLI tool for appflow commands (with fix fort Linux aarch64 (=arm64))
RUN curl -fsSL https://ionic.io/get-ionic-cloud-cli \
    | awk '1; /^APPFLOW_BINARY_Linux_arm64="appflow_Linux_arm64"$/ { print "APPFLOW_BINARY_Linux_aarch64=\"appflow_Linux_arm64\"" }' \
    | bash

################################################################

FROM dev AS pruner
RUN pnpm install -g turbo@2.5.8

ARG DIR=.
RUN --mount=type=bind,source=.,target=/repo \
    turbo prune $(jq -r '.name' /repo/$DIR/package.json) --out-dir /full && \
    rsync -av --include '*/' --include 'pnpm-lock.yaml' --include='package.json' --exclude '*' --prune-empty-dirs /full/ /json/

################################################################

FROM dev AS build-deps

COPY --link --exclude='pnpm-lock.yaml' --exclude='pnpm-workspace.yaml' --exclude='**/package.json' --from=pruner /json/ .
COPY --link ./pnpm-lock.yaml ./pnpm-lock.yaml
COPY --link ./pnpm-workspace.yaml ./pnpm-workspace.yaml
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc pnpm fetch

COPY --link --exclude='pnpm-lock.yaml' --exclude='pnpm-workspace.yaml' --from=pruner /json/ .
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc pnpm install --frozen-lockfile

COPY --link --exclude='pnpm-lock.yaml' --exclude='pnpm-workspace.yaml' --from=pruner /full/ .

ARG DIR=.
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc \
    pnpm --filter {${DIR}}^... build && \
    pnpm --filter {${DIR}} install # Sync injected dependencies after build

################################################################

FROM build-deps AS build-browser

ARG DIR=.

ARG configuration=production
ARG nodeoptions
ENV NODE_OPTIONS=$nodeoptions

# needs pnpm store cache for licensecollector
RUN pnpm --filter {${DIR}} build

################################################################

FROM build-deps AS npm-install

ENV NODE_PATH=/repo/$DIR/node_modules
ENV PATH=$PATH:/repo/$DIR/node_modules/.bin

################################################################

FROM nginx:1.31.0-alpine@sha256:dc48b7a872a79fb541ba5081d320b11b549231bc63ba465a7495afaa7d2ebcb8 AS final
RUN apk --update --no-cache add bash sed

ARG DIR=.
RUN rm -rf /usr/share/nginx/html/*
ENV MOBILEAPPSERVER_HTTP_PORT=80 DEFAULT_LANGUAGE=en-US
COPY $DIR/envsubst-on-environment.sh /docker-entrypoint.d/40-envsubst-on-environment.sh
COPY $DIR/nginx-site.conf /etc/nginx/templates/default.conf.template
COPY --from=build-browser /repo/$DIR/www/ /usr/share/nginx/html/
COPY --from=build-browser /repo/$DIR/www/*.js /usr/share/nginx/template/

ARG VERSION_INFO_PIPELINE_ID=-
ENV VERSION_INFO_PIPELINE_ID=$VERSION_INFO_PIPELINE_ID

ARG VERSION_INFO_GIT_HASH=-
ENV VERSION_INFO_GIT_HASH=$VERSION_INFO_GIT_HASH

ARG VERSION_INFO_GIT_REF=-
ENV VERSION_INFO_GIT_REF=$VERSION_INFO_GIT_REF

RUN echo "{\"PIPELINE_ID\":\"$VERSION_INFO_PIPELINE_ID\",\"GIT_HASH\":\"$VERSION_INFO_GIT_HASH\",\"GIT_REF\":\"$VERSION_INFO_GIT_REF\"}" > /usr/share/nginx/html/version

COPY psa.utils.scripts/logs-masking/custom-entrypoint.sh /custom-entrypoint.sh
RUN chmod +x /custom-entrypoint.sh
ENTRYPOINT ["/custom-entrypoint.sh", "/docker-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
