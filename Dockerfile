ARG APP_NAME=ontoverse-demo-app

FROM node:24-alpine AS builder

ARG APP_NAME

RUN apk update && \
    apk upgrade --no-cache && \
    apk --no-cache add libc6-compat curl && \
    rm -rf /var/cache/apk/*

WORKDIR /app

COPY package.json yarn.lock ./
COPY apps/${APP_NAME}/package.json ./apps/${APP_NAME}/
COPY packages/ontoverse/package.json ./packages/ontoverse/
COPY packages/server/package.json ./packages/server/
COPY packages/ui/package.json ./packages/ui/

RUN --mount=type=secret,id=npm_ca,required=false \
    if [ -f /run/secrets/npm_ca ]; then \
      export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; \
    fi && \
    yarn install --frozen-lockfile

COPY . .

RUN yarn build --app "${APP_NAME}"

RUN test -d "apps/${APP_NAME}/.next"

# The build cache is not needed at runtime
RUN rm -rf "apps/${APP_NAME}/.next/cache"

FROM node:24-alpine

ARG APP_NAME

RUN apk update && \
    apk upgrade --no-cache && \
    apk add --no-cache nginx gettext netcat-openbsd && \
    rm -rf /var/cache/apk/*

WORKDIR /app

COPY package.json yarn.lock ./
COPY apps/${APP_NAME}/package.json ./apps/${APP_NAME}/
COPY packages/ontoverse/package.json ./packages/ontoverse/
COPY packages/server/package.json ./packages/server/
COPY packages/ui/package.json ./packages/ui/

RUN --mount=type=secret,id=npm_ca,required=false \
    if [ -f /run/secrets/npm_ca ]; then \
      export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; \
    fi && \
    yarn install --production --frozen-lockfile && \
    yarn cache clean

COPY --from=builder /app/apps/${APP_NAME}/.next ./apps/${APP_NAME}/.next
COPY --from=builder /app/apps/${APP_NAME}/public ./apps/${APP_NAME}/public
COPY --from=builder /app/apps/${APP_NAME}/next.config.js ./apps/${APP_NAME}/
COPY --from=builder /app/packages/ontoverse/dist ./packages/ontoverse/dist
COPY --from=builder /app/packages/server/dist ./packages/server/dist
COPY --from=builder /app/packages/ui/dist ./packages/ui/dist

COPY nginx.conf /etc/nginx/nginx.conf
COPY apps/${APP_NAME}/public/env-config.js.template /usr/share/nginx/html/env-config.js.template
COPY updateconfigvars.sh /updateconfigvars.sh
RUN chmod +x /updateconfigvars.sh

# Run as the non-root "node" user (UID 1000). It only needs to write nginx logs,
# the generated env-config.js and the Next.js runtime cache.
RUN mkdir -p /var/log/nginx /usr/share/nginx/html "apps/${APP_NAME}/.next/cache" && \
    chown -R node:node /var/log/nginx /usr/share/nginx/html "apps/${APP_NAME}/.next/cache"

# Ports below 1024 may be unavailable to non-root users
EXPOSE 8080

ENV NODE_ENV=production
ENV APP_NAME=${APP_NAME}

# Numeric, so Kubernetes can verify runAsNonRoot
USER 1000:1000

ENTRYPOINT ["/updateconfigvars.sh"]
# -e: do not open the default error log, which this user cannot write
CMD ["nginx", "-e", "stderr", "-g", "daemon off;"]
