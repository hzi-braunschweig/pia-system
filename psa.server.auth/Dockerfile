# syntax=docker/dockerfile:1.24@sha256:87999aa3d42bdc6bea60565083ee17e86d1f3339802f543c0d03998580f9cb89

FROM maven:3.9.16-amazoncorretto-21-debian@sha256:c20a84adff63eda1868eff7ea3fa5ec9c85ae9ae00c3fbaf3dc3057cf9960afa AS extension-builder

ARG DIR=.

RUN mkdir /build
WORKDIR /build

COPY ${DIR}/extensions/keycloak-study-registration/ ./keycloak-study-registration
COPY ${DIR}/extensions/account-ui-theme/ ./account-ui-theme

RUN --mount=type=cache,target=/root/.m2 \
    cd keycloak-study-registration && mvn clean package -Dmaven.test.skip=true
RUN --mount=type=cache,target=/root/.m2 \
    cd account-ui-theme && mvn clean package -Dmaven.test.skip=true


################################################################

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

################################################################

FROM dev AS pruner
RUN pnpm install -g turbo@2.5.8

ARG DIR=.
RUN --mount=type=bind,source=.,target=/repo \
    turbo prune $(jq -r '.name' /repo/$DIR/package.json) --out-dir /full && \
    rsync -av --include '*/' --include 'pnpm-lock.yaml' --include='package.json' --exclude '*' --prune-empty-dirs /full/ /json/

################################################################

FROM dev AS theme-builder

COPY --link --exclude='pnpm-lock.yaml' --exclude='pnpm-workspace.yaml' --exclude='**/package.json' --from=pruner /json/ .
COPY --link ./pnpm-lock.yaml ./pnpm-lock.yaml
COPY --link ./pnpm-workspace.yaml ./pnpm-workspace.yaml
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc pnpm fetch

COPY --link --exclude='pnpm-lock.yaml' --exclude='pnpm-workspace.yaml' --from=pruner /json/ .
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc pnpm install --frozen-lockfile

COPY --link --exclude='pnpm-lock.yaml' --exclude='pnpm-workspace.yaml' --from=pruner /full/ .

ARG DIR=.

COPY psa.app.web/.browserslistrc $DIR/

RUN pnpm --filter {${DIR}}^... build
RUN pnpm --filter {${DIR}} run theme:build \
    && rm -rf ./themes/scss \
    && rm -rf ./themes/pia/login/resources/scss/

################################################################

FROM curlimages/curl@sha256:b3f1fb2a51d923260350d21b8654bbc607164a987e2f7c84a0ac199a67df812a AS dl-keycloak-config-cli

WORKDIR /dl
RUN curl --fail -L -o ./keycloak-config-cli.jar https://github.com/adorsys/keycloak-config-cli/releases/download/v6.4.0/keycloak-config-cli-26.1.0.jar \
    && echo "0e9facd260e0eecc6e0129ea84291493e179feb142c026f28834597d7aa6b5d1 ./keycloak-config-cli.jar" | sha256sum -c

################################################################

FROM curlimages/curl@sha256:b3f1fb2a51d923260350d21b8654bbc607164a987e2f7c84a0ac199a67df812a AS dl-jq

WORKDIR /dl
RUN curl --fail -L -o ./jq https://github.com/jqlang/jq/releases/download/jq-1.8.1/jq-linux-amd64 \
    && echo "020468de7539ce70ef1bceaf7cde2e8c4f2ca6c3afb84642aabc5c97d9fc2a0d ./jq" | sha256sum -c \
    && chmod +x ./jq

################################################################

FROM quay.io/keycloak/keycloak:26.7.3@sha256:ff4257d0d64efbe99ed1ddfaf07765cc3c36dc7518bf8324d41961327f441c54

ARG DIR=.

ENV KEYCLOAK_BACKEND_PORT=4000

COPY --from=dl-keycloak-config-cli /dl/keycloak-config-cli.jar /keycloak-config-cli.jar
COPY --from=dl-jq /dl/jq /usr/bin/
COPY --from=theme-builder /repo/$DIR/themes/ /opt/keycloak/themes/

WORKDIR /

ENV PATH="/opt/keycloak/bin:${PATH}"

COPY --from=extension-builder /build/keycloak-study-registration/target/*.jar /opt/keycloak/providers
COPY --from=extension-builder /build/account-ui-theme/target/*.jar /opt/keycloak/providers
COPY ${DIR}/extensions/*.jar /opt/keycloak/providers

RUN kc.sh build --db=postgres

COPY ${DIR}/scripts/* ./
COPY ${DIR}/realms/* /import/
COPY ${DIR}/templates/* /templates/

EXPOSE 4000

ENV EMAIL_THEME=pia
COPY --chmod=0755 psa.utils.scripts/logs-masking/custom-entrypoint.sh /custom-entrypoint.sh
ENTRYPOINT ["/start.sh"]
