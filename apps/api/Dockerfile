# syntax=docker/dockerfile:1.7

FROM node:20-alpine AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
WORKDIR /workspace
RUN corepack enable

FROM base AS dependencies
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/admin/package.json apps/admin/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN pnpm install --frozen-lockfile

FROM base AS development
COPY --from=dependencies /pnpm /pnpm
COPY --from=dependencies /workspace/node_modules /workspace/node_modules
COPY --from=dependencies /workspace/apps/api/node_modules /workspace/apps/api/node_modules
COPY --from=dependencies /workspace/apps/admin/node_modules /workspace/apps/admin/node_modules
COPY --from=dependencies /workspace/packages/shared/node_modules /workspace/packages/shared/node_modules
COPY . .
EXPOSE 3001
CMD ["sh", "-c", "pnpm install --frozen-lockfile && pnpm turbo run dev --filter=@facebook-automation/api"]

FROM base AS builder
COPY --from=dependencies /pnpm /pnpm
COPY --from=dependencies /workspace/node_modules /workspace/node_modules
COPY --from=dependencies /workspace/apps/api/node_modules /workspace/apps/api/node_modules
COPY --from=dependencies /workspace/apps/admin/node_modules /workspace/apps/admin/node_modules
COPY --from=dependencies /workspace/packages/shared/node_modules /workspace/packages/shared/node_modules
COPY . .
RUN pnpm --filter @facebook-automation/shared build
RUN pnpm --filter @facebook-automation/api build

FROM node:20-alpine AS production
ENV NODE_ENV=production
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
WORKDIR /workspace
COPY --from=builder /pnpm /pnpm
COPY --from=builder /workspace ./

RUN corepack enable && pnpm install --frozen-lockfile

EXPOSE 3001
CMD ["node", "apps/api/dist/main.js"]
