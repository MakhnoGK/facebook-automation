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
EXPOSE 5173
CMD ["sh", "-c", "pnpm install --frozen-lockfile && pnpm --filter @facebook-automation/admin dev -- --host 0.0.0.0"]

FROM base AS builder
COPY --from=dependencies /pnpm /pnpm
COPY --from=dependencies /workspace/node_modules /workspace/node_modules
COPY --from=dependencies /workspace/apps/api/node_modules /workspace/apps/api/node_modules
COPY --from=dependencies /workspace/apps/admin/node_modules /workspace/apps/admin/node_modules
COPY --from=dependencies /workspace/packages/shared/node_modules /workspace/packages/shared/node_modules
COPY . .
RUN pnpm --filter @facebook-automation/shared build
RUN pnpm --filter @facebook-automation/admin build

FROM nginx:1.27-alpine AS production
COPY --from=builder /workspace/apps/admin/dist /usr/share/nginx/html
RUN cat <<'EOF' >/etc/nginx/conf.d/default.conf
server {
  listen 80;
  server_name _;
  root /usr/share/nginx/html;
  index index.html;

  location /api/ {
    proxy_pass http://api:3001;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }

  location / {
    try_files $uri $uri/ /index.html;
  }
}
EOF
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
