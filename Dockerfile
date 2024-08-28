# @see https://github.com/GoogleChrome/puppeteer/blob/master/docs/troubleshooting.md#running-puppeteer-in-docker
FROM node:14-slim

# Install latest chrome dev package and fonts to support major charsets (Chinese, Japanese, Arabic, Hebrew, Thai and a few others)
# Note: this installs the necessary libs to make the bundled version of Chromium that Puppeteer
# installs, work.
RUN apt-get update \
  && apt-get install -y wget gnupg \
  # Install gcc-10-base and libgcc-s1 from Ubuntu
  && wget https://mirrors.edge.kernel.org/ubuntu/pool/main/g/gcc-10/gcc-10-base_10-20200411-0ubuntu1_amd64.deb \
  && dpkg -i gcc-10-base_10-20200411-0ubuntu1_amd64.deb \
  && wget https://mirrors.edge.kernel.org/ubuntu/pool/main/g/gcc-10/libgcc-s1_10-20200411-0ubuntu1_amd64.deb \
  && dpkg -i libgcc-s1_10-20200411-0ubuntu1_amd64.deb \
  # Clean up downloaded .deb files
  && rm gcc-10-base_10-20200411-0ubuntu1_amd64.deb libgcc-s1_10-20200411-0ubuntu1_amd64.deb \
  # Install Google Chrome and other necessary fonts
  && wget -q -O - https://dl-ssl.google.com/linux/linux_signing_key.pub | apt-key add - \
  && sh -c 'echo "deb [arch=amd64] http://dl.google.com/linux/chrome/deb/ stable main" >> /etc/apt/sources.list.d/google.list' \
  && apt-get update \
  && apt-get install -y google-chrome-stable fonts-ipafont-gothic fonts-wqy-zenhei fonts-thai-tlwg fonts-kacst fonts-freefont-ttf libxss1 \
    --no-install-recommends \
  && rm -rf /var/lib/apt/lists/*

# Tell Puppeteer to skip installing Chrome. We'll be using the installed package.
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true \
  PUPPETEER_EXECUTABLE_PATH=/usr/bin/google-chrome-stable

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

#  && wget https://mirrors.edge.kernel.org/ubuntu/pool/main/g/gcc-10/gcc-10-base_10-20200411-0ubuntu1_amd64.deb && sudo dpkg -i gcc-10-base_10-20200411-0ubuntu1_amd64.deb \
# && wget https://mirrors.edge.kernel.org/ubuntu/pool/main/g/gcc-10/libgcc-s1_10-20200411-0ubuntu1_amd64.deb && sudo dpkg -i libgcc-s1_10-20200411-0ubuntu1_amd64.deb \