FROM node:10
EXPOSE 4000

WORKDIR /app
COPY package.json .
COPY build ./build/
COPY node_modules ./node_modules/

CMD ls -l /app
