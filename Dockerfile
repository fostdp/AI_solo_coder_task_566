FROM node:20-alpine AS base

RUN apk add --no-cache libc6-compat python3 make g++

WORKDIR /app

FROM base AS deps

COPY package*.json ./
RUN npm ci

FROM base AS builder

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm run build

FROM base AS runner

ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 runnerjs

COPY --from=builder --chown=runnerjs:nodejs /app/dist ./dist
COPY --from=builder --chown=runnerjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=runnerjs:nodejs /app/package.json ./package.json
COPY --from=builder --chown=runnerjs:nodejs /api ./api

USER runnerjs

EXPOSE 3000

ENV PORT=3000

CMD ["node", "api/index.js"]
