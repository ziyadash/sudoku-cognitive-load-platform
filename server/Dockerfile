FROM node:20-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build

FROM node:20-slim AS runtime
WORKDIR /app
RUN apt-get update && apt-get install -y ffmpeg && rm -rf /var/lib/apt/lists/*
RUN apt-get update && apt-get install -y curl
COPY package*.json ./
RUN npm install --omit=dev
COPY --from=builder /app/dist ./dist/
ENV PORT=3001
ENV DATA_DIR=/app/data
EXPOSE 3001
CMD ["node", "dist/server.js"]
