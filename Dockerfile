FROM node:22-alpine
# Starts as root only to take ownership of the mounted volume, then runs as uid 1000 (see src/config.js).
ENV NODE_ENV=production DATA_DIR=/data TRUST_PROXY=1 RUN_AS_UID=1000
WORKDIR /app
COPY package.json server.js ./
COPY src ./src
COPY scripts ./scripts
COPY public ./public
EXPOSE 3000
CMD ["node","--disable-warning=ExperimentalWarning","server.js"]
