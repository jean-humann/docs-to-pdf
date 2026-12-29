# Multi-stage Dockerfile for Pure-Blood docs-to-pdf v2 (zero Node.js, zero Chromium)

# Architecture-independent assets (4 LiberationSans + 2 DejaVuSansMono TrueType faces + CA root bundle)
FROM --platform=$BUILDPLATFORM ubuntu:24.04 AS assets

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    fonts-liberation \
    fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /opt/fonts/liberation /opt/fonts/dejavu /opt/certs /opt/work \
    && find /usr/share/fonts/truetype -type f \
      \( -name 'LiberationSans-Regular.ttf' \
      -o -name 'LiberationSans-Bold.ttf' \
      -o -name 'LiberationSans-Italic.ttf' \
      -o -name 'LiberationSans-BoldItalic.ttf' \) \
      -exec cp {} /opt/fonts/liberation/ \; \
    && find /usr/share/fonts/truetype -type f \
      \( -name 'DejaVuSansMono.ttf' \
      -o -name 'DejaVuSansMono-Bold.ttf' \) \
      -exec cp {} /opt/fonts/dejavu/ \; \
    && test "$(find /opt/fonts -name '*.ttf' | wc -l)" -eq 6 \
    && cp /etc/ssl/certs/ca-certificates.crt /opt/certs/ca-certificates.crt

# Shared minimal runtime base (zero RUN commands -> zero QEMU / apt-get / openssl overhead)
FROM ubuntu:24.04 AS runtime-base

LABEL org.opencontainers.image.title="docs-to-pdf" \
      org.opencontainers.image.description="Fast, zero-Chromium documentation to PDF 1.7 generator (Pure Blood + bloodpdf)" \
      org.opencontainers.image.source="https://github.com/jean-humann/docs-to-pdf" \
      org.opencontainers.image.licenses="MIT"

COPY --from=assets --chown=1000:1000 /opt/work /work
COPY --from=assets /opt/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
COPY --from=assets /opt/fonts/liberation/ /usr/share/fonts/truetype/liberation/
COPY --from=assets /opt/fonts/dejavu/ /usr/share/fonts/truetype/dejavu/

HEALTHCHECK NONE
WORKDIR /work
USER 1000:1000
ENTRYPOINT ["/usr/local/bin/docs-to-pdf"]
CMD ["--help"]

# Fast release packaging target reusing natively compiled binaries from CI (zero QEMU)
FROM runtime-base AS runtime-prebuilt
ARG TARGETARCH
COPY --chmod=0755 dist/${TARGETARCH}/docs-to-pdf /usr/local/bin/docs-to-pdf

# Source builder (used by local `docker build .` and Docker CI)
FROM ubuntu:24.04 AS builder

ARG BLOOD_VERSION=0.0.25
ARG BLOOD_SHA256_AMD64=0c5e90877eda2a174500dbe02f37b35b0c5e771a7e60919b3eb42cb517fd7e84
ARG BLOOD_SHA256_ARM64=68a0dd09f4386ee8a39c4120857e015fc94afa1830ca98341bb7a0fb294b2249
ARG TARGETARCH
ENV DEBIAN_FRONTEND=noninteractive
ENV BLOOD_CPU=generic

RUN apt-get update && apt-get install -y --no-install-recommends \
    binutils \
    ca-certificates \
    clang \
    curl \
    git \
    && rm -rf /var/lib/apt/lists/*

RUN set -eux; \
    case "${TARGETARCH:-amd64}" in \
      amd64) \
        ARCH="linux-x86_64"; \
        SHA256="${BLOOD_SHA256_AMD64}" ;; \
      arm64) \
        ARCH="linux-arm64"; \
        SHA256="${BLOOD_SHA256_ARM64}" ;; \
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

RUN blood build --release --frozen -o /usr/local/bin/docs-to-pdf \
    && strip --strip-all /usr/local/bin/docs-to-pdf

# Default target (`docker build .`)
FROM runtime-base AS runtime
COPY --from=builder /usr/local/bin/docs-to-pdf /usr/local/bin/docs-to-pdf
