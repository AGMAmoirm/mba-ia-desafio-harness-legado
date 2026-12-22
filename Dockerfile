FROM node:22.24.0-bookworm
WORKDIR /balcao
COPY package*.json eslint.config.mjs ./
RUN npm ci --no-audit --no-fund
COPY api/package*.json api/
COPY api/prisma/schema.prisma api/prisma/
RUN cd api && npm ci --no-audit --no-fund && npx prisma generate
COPY web/package*.json web/
RUN cd web && npm ci --no-audit --no-fund
COPY api api/
COPY web web/
COPY scripts scripts/
