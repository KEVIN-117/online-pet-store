FROM oven/bun:1-alpine

WORKDIR /app

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

COPY . .

RUN chmod +x ./docker-entrypoint.sh \
  && bunx prisma contract emit \
  && bun run build

EXPOSE 3001

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["bun", "dist/main.js"]
