# Multi-stage Dockerfile for Pure-Blood docs-to-pdf v2 (zero Node.js, zero Chromium)
FROM debian:bookworm-slim AS builder

ARG BLOOD_VERSION=0.0.25
ARG TARGETARCH

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    tar \
    && rm -rf /var/lib/apt/lists/*

RUN set -eux; \
    case "${TARGETARCH:-amd64}" in \
      amd64) ARCH="x86_64-unknown-linux-gnu" ;; \
      arm64) ARCH="aarch64-unknown-linux-gnu" ;; \
      *) echo "Unsupported TARGETARCH=${TARGETARCH}" && exit 1 ;; \
    esac; \
    curl -fsSL "https://github.com/anomalyco/blood/releases/download/v${BLOOD_VERSION}/blood-${BLOOD_VERSION}-${ARCH}.tar.gz" \
      | tar -xz -C /usr/local/bin; \
    blood --version

WORKDIR /src
COPY package.blood package.lock ./
COPY src ./src

RUN blood check && blood test && blood lint && blood build --release -o /usr/local/bin/docs-to-pdf

FROM debian:bookworm-slim AS runtime

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /usr/local/bin/docs-to-pdf /usr/local/bin/docs-to-pdf

WORKDIR /work
ENTRYPOINT ["docs-to-pdf"]
CMD ["--help"]
