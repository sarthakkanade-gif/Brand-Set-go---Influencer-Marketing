FROM node:22-alpine
ENV NODE_ENV=production DATA_DIR=/data TRUST_PROXY=1
WORKDIR /app
COPY package.json server.js ./
COPY src ./src
COPY scripts ./scripts
COPY public ./public
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 3000
CMD ["npm","start"]
