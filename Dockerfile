# @see https://github.com/GoogleChrome/puppeteer/blob/master/docs/troubleshooting.md#running-puppeteer-in-docker
FROM node:12-slim

# Tell Puppeteer to skip installing Chrome. We'll be using the installed package.
ENV CHROME_BIN=/usr/bin/chromium-browser
ENV CHROME_PATH=/usr/lib/chromium/
ENV CHROME_VERSION=84.0.4147.89-1
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=1

# Install latest chrome dev package and fonts to support major charsets (Chinese, Japanese, Arabic, Hebrew, Thai and a few others)
# Note: this installs the necessary libs to make the bundled version of Chromium that Puppeteer
# installs, work.
RUN set -ex \
  && apt-get update && apt-get install -y ca-certificates curl wget gnupg dirmngr xz-utils --no-install-recommends \
  && wget -q -O - https://dl-ssl.google.com/linux/linux_signing_key.pub | apt-key add - \
  && sh -c 'echo "deb [arch=amd64] http://dl.google.com/linux/chrome/deb/ stable main" >> /etc/apt/sources.list.d/google.list' \
  && apt-get update \
  && apt-get install -y google-chrome-stable=${CHROME_VERSION} fonts-ipafont-gothic fonts-wqy-zenhei fonts-thai-tlwg fonts-kacst ttf-freefont \
  --no-install-recommends \
  && rm -rf /var/lib/apt/lists/*

# # Add user so we don't need --no-sandbox.
# RUN addgroup -S user && adduser -S -g user user \
#   && mkdir -p /home/user/Downloads /app \
#   && chown -R user:user /home/user \
#   && chown -R user:user /app

# # Run everything after as non-privileged user.
# USER pptruser

# Install app
WORKDIR /app
RUN mkdir tmp
COPY package.json .
COPY build .
COPY node_modules ./node_modules/

CMD ls -l /app
