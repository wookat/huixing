FROM node:22-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV npm_config_registry="https://registry.npmmirror.com"
ENV pnpm_config_registry="https://registry.npmmirror.com"
ENV COREPACK_NPM_REGISTRY="https://registry.npmmirror.com"
RUN corepack enable && corepack prepare pnpm@11.9.0 --activate

FROM base AS builder
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY packages/playbooks/package.json packages/playbooks/package.json
COPY packages/domain/package.json packages/domain/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/server/package.json packages/server/package.json
COPY packages/ui/package.json packages/ui/package.json
COPY apps/web/package.json apps/web/package.json
RUN pnpm install --frozen-lockfile --registry=https://registry.npmmirror.com
RUN mkdir -p /app/apps/web/node_modules/@next/swc-linux-x64-musl /app/node_modules/@next/swc-linux-x64-musl /root/.cache/next-swc \
  && npm pack @next/swc-linux-x64-musl@15.5.29 --registry=https://registry.npmmirror.com \
  && tar -xzf next-swc-linux-x64-musl-*.tgz -C /app/apps/web/node_modules/@next/swc-linux-x64-musl --strip-components=1 \
  && cp -r /app/apps/web/node_modules/@next/swc-linux-x64-musl/* /app/node_modules/@next/swc-linux-x64-musl/ \
  && cp /app/apps/web/node_modules/@next/swc-linux-x64-musl/*.node /root/.cache/next-swc/ \
  && for d in /app/node_modules/.pnpm/next@*/node_modules; do rm -rf "$d/@next/swc-linux-x64-musl" && mkdir -p "$d/@next/swc-linux-x64-musl" && cp -r /app/apps/web/node_modules/@next/swc-linux-x64-musl/* "$d/@next/swc-linux-x64-musl/"; done \
  && rm -f next-swc-linux-x64-musl-*.tgz

COPY packages ./packages
COPY apps/web ./apps/web
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_OUTPUT_STANDALONE=1
RUN pnpm --filter @anchorpass/web build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/public ./apps/web/public

USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=4 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "apps/web/server.js"]
