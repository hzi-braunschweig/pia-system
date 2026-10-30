FROM regclient/regctl:v0.11.4@sha256:817dc67cde480c68bac5d2f9665276ed0eba32b20b0c84c82d1928d5eea574ab AS regctl

FROM registry.gitlab.com/gitlab-org/release-cli:v0.24.0@sha256:3f52d526f48e8d10625c722fa6d6423ee82aadeae1b1aa91f07b62551d96dacf AS release-cli-binary

FROM debian:13.4@sha256:e2d08da6f42ef4b09b165d55528a12727aeed8240dc9edf888e3ec07e10ef9da AS final

RUN apt-get update && apt-get install -y skopeo ca-certificates jq

COPY --from=release-cli-binary /usr/local/bin/release-cli /usr/local/bin/release-cli
COPY --from=regctl /regctl /usr/local/bin/regctl
