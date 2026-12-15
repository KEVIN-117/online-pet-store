# Define base stage
FROM oven/bun:1-alpine AS base
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .

# Define build stage
FROM base AS build
RUN bun run build

# Define production stage
FROM oven/bun:1-alpine AS prod
WORKDIR /app
COPY --from=base /app/package.json ./
COPY --from=base /app/bun.lock ./
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
RUN bun install --frozen-lockfile --production

EXPOSE 3000
CMD ["bun", "run", "start"]
