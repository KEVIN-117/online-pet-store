FROM oven/bun:1-alpine

WORKDIR /app

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

COPY . .

RUN bunx prisma contract emit

RUN bun run build

EXPOSE $PORT

CMD ["bun", "dist/main.js"]