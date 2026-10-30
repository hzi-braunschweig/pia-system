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

RUN apk --update --no-cache add jq g++ make python3 rsync

WORKDIR /repo
ENV CYPRESS_INSTALL_BINARY=0
ENV CHROME_BIN=/usr/bin/chromium-browser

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
RUN pnpm --filter {${DIR}}^... run --if-present build

################################################################

FROM build-deps AS build

ARG DIR=.
RUN pnpm --filter {${DIR}} build

################################################################

FROM pandoc/latex:3.9.0.2-ubuntu@sha256:601777bf5e7b9642ce7acdd46eef1daa69b4efdc47a539254d8fc0942d6a7cfd AS convert-markdown

ARG DIR=.
WORKDIR /usr/resources/

COPY --link ./${DIR}/resources*/ .

RUN if [ -e README.md ] ; then pandoc README.md pandoc-styling.yml -o README.pdf; fi

################################################################

FROM build-deps AS npm-install

ENV NODE_PATH=/repo/$DIR/node_modules
ENV PATH=$PATH:/repo/$DIR/node_modules/.bin

################################################################

FROM base AS final

ARG DIR=.
RUN --mount=type=bind,from=build,rw,source=/repo,target=/repo \
    --mount=type=secret,id=npmrc,target=/root/.npmrc \
    cd /repo && \
    pnpm --filter {${DIR}} deploy --prod /app && \
    chown -R node:node /app

USER node
WORKDIR /app
ENV NODE_ENV=production

COPY --link --from=convert-markdown --chown=1000:1000 /usr/resources ./resources

ARG VERSION_INFO_PIPELINE_ID=-
ENV VERSION_INFO_PIPELINE_ID=$VERSION_INFO_PIPELINE_ID

ARG VERSION_INFO_GIT_HASH=-
ENV VERSION_INFO_GIT_HASH=$VERSION_INFO_GIT_HASH

ARG VERSION_INFO_GIT_REF=-
ENV VERSION_INFO_GIT_REF=$VERSION_INFO_GIT_REF

ENV PORT=4000
ENV INTERNAL_PORT=5000
# since Node v15 UnhandledPromiseRejection will throw errors by default
# this line can be removed if all rejected promises are handled
ENV NODE_OPTIONS=--unhandled-rejections=warn

# required for gitlab ci to notice that the service is running
EXPOSE 4000

COPY --link --chown=node:node --chmod=0755 psa.utils.scripts/logs-masking/custom-entrypoint.sh /custom-entrypoint.sh
ENTRYPOINT ["/custom-entrypoint.sh"]
CMD ["npm", "start"]
