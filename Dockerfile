# Multi-stage Dockerfile for Pure-Blood docs-to-pdf v2 (zero Node.js, zero Chromium)
FROM ubuntu:24.04 AS builder

ARG BLOOD_VERSION=0.0.25
ARG BLOOD_SHA256_AMD64=0c5e90877eda2a174500dbe02f37b35b0c5e771a7e60919b3eb42cb517fd7e84
ARG BLOOD_SHA256_ARM64=68a0dd09f4386ee8a39c4120857e015fc94afa1830ca98341bb7a0fb294b2249
ARG TARGETARCH
ENV DEBIAN_FRONTEND=noninteractive
ENV BLOOD_CPU=generic

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    clang \
    curl \
    fonts-liberation \
    git \
    tar \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /opt/fonts \
    && find /usr/share/fonts/truetype -type f \
      \( -name 'LiberationSans-*.ttf' -o -name 'LiberationMono-*.ttf' \) \
      -exec cp {} /opt/fonts/ \; \
    && test "$(find /opt/fonts -name '*.ttf' | wc -l)" -ge 6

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

RUN blood check && blood test && blood lint && blood build --release -o /usr/local/bin/docs-to-pdf

FROM ubuntu:24.04 AS runtime

LABEL org.opencontainers.image.title="docs-to-pdf" \
      org.opencontainers.image.description="Fast, zero-Chromium documentation to PDF 1.7 generator (Pure Blood + bloodpdf)" \
      org.opencontainers.image.source="https://github.com/jean-humann/docs-to-pdf" \
      org.opencontainers.image.licenses="MIT"

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /work /usr/share/fonts/truetype/liberation \
    && chown 1000:1000 /work

COPY --from=builder /opt/fonts/ /usr/share/fonts/truetype/liberation/
COPY --from=builder /usr/local/bin/docs-to-pdf /usr/local/bin/docs-to-pdf

HEALTHCHECK NONE
WORKDIR /work
USER 1000:1000
ENTRYPOINT ["/usr/local/bin/docs-to-pdf"]
CMD ["--help"]
