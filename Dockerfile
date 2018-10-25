FROM node:10

WORKDIR /app
COPY package.json .
COPY build .
COPY node_modules ./node_modules/

CMD ls -l /app
