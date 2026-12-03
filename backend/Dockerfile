# Multi-stage build untuk Backend Rust
FROM rust:latest as builder
WORKDIR /app

# Install dependensi SSL/certificates yang diperlukan
RUN apt-get update && apt-get install -y pkg-config libssl-dev && rm -rf /var/lib/apt/lists/*

COPY Cargo.toml Cargo.lock ./
COPY src ./src

# Build binary release yang teroptimasi
RUN cargo build --release

# Stage 2: Runtime image minimal
FROM debian:bookworm-slim
WORKDIR /app

RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/target/release/simpeg-backend /app/simpeg-backend

EXPOSE 5000

ENV HOST=0.0.0.0
ENV PORT=5000

CMD ["/app/simpeg-backend"]
