FROM golang:1.26-alpine AS source
WORKDIR /src
RUN apk add --no-cache build-base
COPY go.mod go.sum ./
RUN go mod download
COPY *.go ./
COPY internal/ ./internal/

FROM source AS test
RUN go test -count=1 ./...

FROM source AS build
RUN CGO_ENABLED=1 go build -trimpath -o /out/tensor-api .

FROM alpine:3.23
RUN apk add --no-cache ca-certificates && mkdir -p /data && chown 1000:1000 /data
COPY --from=build /out/tensor-api /usr/local/bin/tensor-api
ENV GIN_MODE=release TENSOR_ADDR=:8080 TENSOR_DATA_DIR=/data
EXPOSE 8080
USER 1000:1000
ENTRYPOINT ["/usr/local/bin/tensor-api"]
