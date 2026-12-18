FROM node:22-alpine AS builder

WORKDIR /app
RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile || npm install

COPY . .

# Build with empty NEXT_PUBLIC_API_URL so browsers always use same-origin /api/v1 (zero localhost leaks)
ENV NEXT_PUBLIC_API_URL="" \
    BACKEND_INTERNAL_URL="http://backend:8000" \
    NEXT_TELEMETRY_DISABLED=1

RUN pnpm run build

FROM node:22-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    BACKEND_INTERNAL_URL="http://backend:8000" \
    HOSTNAME="0.0.0.0" \
    PORT=3000

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.mjs ./next.config.mjs
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/en || exit 1

CMD ["npx", "next", "start", "-H", "0.0.0.0", "-p", "3000"]
