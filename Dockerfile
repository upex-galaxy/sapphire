FROM oven/bun:1 AS build
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY apps/mobile/package.json apps/mobile/package.json
RUN bun install --ignore-scripts --filter '@sapphire/web' --filter '@sapphire/api'
COPY apps/web apps/web
RUN cd apps/web && bunx vite build

FROM oven/bun:1-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8787 STATIC_DIR=/app/web
COPY --from=build /app/node_modules /app/node_modules
COPY apps/api /app/api
COPY --from=build /app/apps/web/dist /app/web
WORKDIR /app/api
EXPOSE 8787
HEALTHCHECK --interval=10s --timeout=3s --retries=6 CMD bun -e "fetch('http://localhost:8787/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["bun", "src/server.ts"]
