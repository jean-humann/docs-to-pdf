# Multi-stage Dockerfile for Pure-Blood docs-to-pdf v2 (zero Node.js, zero Chromium)
FROM ubuntu:24.04 AS builder

ARG BLOOD_VERSION=0.0.25
ARG TARGETARCH
ENV DEBIAN_FRONTEND=noninteractive
ENV BLOOD_CPU=generic

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    clang \
    curl \
    git \
    tar \
    && rm -rf /var/lib/apt/lists/*

RUN set -eux; \
    case "${TARGETARCH:-amd64}" in \
      amd64) \
        ARCH="linux-x86_64"; \
        SHA256="0c5e90877eda2a174500dbe02f37b35b0c5e771a7e60919b3eb42cb517fd7e84" ;; \
      arm64) \
        ARCH="linux-arm64"; \
        SHA256="68a0dd09f4386ee8a39c4120857e015fc94afa1830ca98341bb7a0fb294b2249" ;; \
      *) echo "Unsupported TARGETARCH=${TARGETARCH}" && exit 1 ;; \
    esac; \
    mkdir -p /opt/blood; \
    curl --proto '=https' --tlsv1.2 -fsSL -o /tmp/blood.tar.gz \
      "https://github.com/anomalyco/blood/releases/download/v${BLOOD_VERSION}/blood-${BLOOD_VERSION}-${ARCH}.tar.gz"; \
    echo "${SHA256}  /tmp/blood.tar.gz" | sha256sum -c -; \
    tar -xzf /tmp/blood.tar.gz -C /opt/blood; \
    rm -f /tmp/blood.tar.gz; \
    /opt/blood/blood --version

ENV PATH="/opt/blood:${PATH}"

WORKDIR /src
COPY package.blood package.lock ./
RUN blood pkg fetch
COPY src ./src

RUN blood check && blood test && blood lint && blood build --release -o /usr/local/bin/docs-to-pdf

FROM ubuntu:24.04 AS runtime

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /work \
    && chown ubuntu:ubuntu /work

COPY --from=builder /usr/local/bin/docs-to-pdf /usr/local/bin/docs-to-pdf

WORKDIR /work
USER ubuntu
ENTRYPOINT ["docs-to-pdf"]
CMD ["--help"]
