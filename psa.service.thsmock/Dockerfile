FROM nginx:alpine@sha256:8b1e78743a03dbb2c95171cc58639fef29abc8816598e27fb910ed2e621e589a

# The build context is the repo root (see bake.hcl), so reference files via $DIR.
ARG DIR=psa.service.thsmock

COPY $DIR/default.conf /etc/nginx/conf.d/default.conf
COPY $DIR/responses/ /usr/share/nginx/html/consent/

EXPOSE 8080
