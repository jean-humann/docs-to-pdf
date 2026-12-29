# Multi-stage Dockerfile for Pure-Blood docs-to-pdf v2 (`FROM scratch`, zero Node.js, zero Chromium, zero shell)

# Architecture-independent assets (4 LiberationSans + 2 DejaVuSansMono TrueType faces, CA bundle, minimal /etc & /work)
FROM --platform=$BUILDPLATFORM ubuntu:24.04 AS assets

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    fonts-liberation \
    fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /rootfs/usr/share/fonts/truetype/liberation \
                /rootfs/usr/share/fonts/truetype/dejavu \
                /rootfs/etc/ssl/certs \
                /rootfs/work \
                /rootfs/tmp \
    && find /usr/share/fonts/truetype -type f \
      \( -name 'LiberationSans-Regular.ttf' \
      -o -name 'LiberationSans-Bold.ttf' \
      -o -name 'LiberationSans-Italic.ttf' \
      -o -name 'LiberationSans-BoldItalic.ttf' \) \
      -exec cp {} /rootfs/usr/share/fonts/truetype/liberation/ \; \
    && find /usr/share/fonts/truetype -type f \
      \( -name 'DejaVuSansMono.ttf' \
      -o -name 'DejaVuSansMono-Bold.ttf' \) \
      -exec cp {} /rootfs/usr/share/fonts/truetype/dejavu/ \; \
    && test "$(find /rootfs/usr/share/fonts -name '*.ttf' | wc -l)" -eq 6 \
    && cp /etc/ssl/certs/ca-certificates.crt /rootfs/etc/ssl/certs/ca-certificates.crt \
    && printf 'hosts: files dns\n' > /rootfs/etc/nsswitch.conf \
    && printf 'nonroot:x:1000:1000:nonroot:/work:/sbin/nologin\n' > /rootfs/etc/passwd \
    && printf 'nonroot:x:1000:\n' > /rootfs/etc/group \
    && chmod 1777 /rootfs/tmp \
    && chown 1000:1000 /rootfs/work

# Target-architecture glibc source (zero RUN commands -> zero QEMU overhead on multi-arch builds)
FROM ubuntu:24.04 AS glibc

# Minimal `FROM scratch` runtime (~10-11 MB total: binary + 3 glibc shared libs + 6 TTF fonts + CA bundle)
FROM scratch AS runtime-base

LABEL org.opencontainers.image.title="docs-to-pdf" \
      org.opencontainers.image.description="Fast, zero-Chromium documentation to PDF 1.7 generator (Pure Blood + bloodpdf)" \
      org.opencontainers.image.source="https://github.com/jean-humann/docs-to-pdf" \
      org.opencontainers.image.licenses="MIT"

# Copy only the 3 runtime ELF files Blood dynamically links (libc.so.6, libm.so.6, ld-linux) + libresolv
# Both /lib and /lib64 receive ld-linux so amd64 (/lib64/ld-linux-x86-64.so.2) and arm64 (/lib/ld-linux-aarch64.so.1)
# work natively without any target-arch RUN step or QEMU emulation.
COPY --from=glibc /usr/lib/*-linux-gnu/ld-linux-*.so.* /lib/
COPY --from=glibc /usr/lib/*-linux-gnu/ld-linux-*.so.* /lib64/
COPY --from=glibc /usr/lib/*-linux-gnu/libc.so.6 /lib/
COPY --from=glibc /usr/lib/*-linux-gnu/libm.so.6 /lib/
COPY --from=glibc /usr/lib/*-linux-gnu/libresolv.so.2 /lib/

COPY --from=assets /rootfs/ /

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
