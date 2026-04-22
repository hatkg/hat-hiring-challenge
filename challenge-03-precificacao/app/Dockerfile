FROM oven/bun:1.3.12 AS deps

WORKDIR /app

COPY package.json bun.lock .
RUN bun install --frozen-lockfile

FROM oven/bun:1.3.12 AS runtime

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["bun", "run", "src/main.ts"]
