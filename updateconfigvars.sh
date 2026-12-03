#!/bin/sh
set -eu

APP_NAME="${APP_NAME:-ontoverse-demo-app}"
APP_DIR="/app/apps/${APP_NAME}"

echo "Injecting config..."
echo "CONFIG_ID=${CONFIG_ID:-}"

# This script is used to replace environment variables in a template file with their actual values.
# It uses the envsubst command to perform the substitution and then starts services.
# envsubst is a tool that substitutes environment variables in a file.
# 	•	< reads the template file (env-config.js.template), where you have placeholders like ${CONFIG_ID}.
# 	•	It replaces ${CONFIG_ID} (and any other ${PLACEHOLDER}) with their actual values from environment variables set in Docker (docker run -e).
# 	•	> writes the output to a new file called env-config.js, which the browser will load.
# So effectively it replaces ${CONFIG_ID} with the actual env var
envsubst < /usr/share/nginx/html/env-config.js.template > /usr/share/nginx/html/env-config.js

# App settings (DB_*, CONFIG_ID, ...) are read by Next.js directly from the
# container env at runtime and validated at startup. Do not generate a .env
# file here: Next would use it to fill in any variable the container lacks,
# hiding missing configuration behind example values.

# show the contents of the generated env-config.js file
echo "Generated env-config.js:"
cat /usr/share/nginx/html/env-config.js

# Start Next.js and nginx in the background. The container lives as long as
# both do: if either exits (e.g. Next.js rejecting invalid env at startup),
# the container exits too, so Kubernetes restarts it and the error is visible.
echo "Starting Next.js server..."
cd "${APP_DIR}"
/app/node_modules/.bin/next start &
NEXTJS_PID=$!

echo "Starting Nginx..."
"$@" &
NGINX_PID=$!

STOPPING=0
trap 'echo "Shutting down..."; STOPPING=1; kill -TERM $NEXTJS_PID $NGINX_PID 2>/dev/null || true' TERM INT

while kill -0 $NEXTJS_PID 2>/dev/null && kill -0 $NGINX_PID 2>/dev/null; do
    sleep 1
done

# Either may already have exited; with `set -e` a failing kill/wait would end
# the script early with the wrong exit code.
kill -TERM $NEXTJS_PID $NGINX_PID 2>/dev/null || true
wait || true
if [ "$STOPPING" -eq 1 ]; then
    exit 0
fi
echo "Error: Next.js or nginx exited unexpectedly; stopping container"
exit 1
