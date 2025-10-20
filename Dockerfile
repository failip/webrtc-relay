FROM oven/bun:1.3.0-slim

WORKDIR /usr/src/app

COPY server.ts .

ENV NODE_ENV=production

USER bun
EXPOSE 3000/tcp
ENTRYPOINT [ "bun", "run", "server.ts" ]