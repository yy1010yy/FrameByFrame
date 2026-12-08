package com.framebyframe.api;

import com.fasterxml.jackson.core.JsonGenerator;
import com.sun.net.httpserver.HttpExchange;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Objects;

public final class ApiResponse {
    private final int status;
    private final JsonBody body;
    private final byte[] png;

    private ApiResponse(int status, JsonBody body, byte[] png) {
        this.status = status;
        this.body = body;
        this.png = png;
    }

    public static ApiResponse json(int status, JsonBody body) {
        if (status == 204) {
            throw new IllegalArgumentException("Use noContent() for HTTP 204.");
        }
        return new ApiResponse(status, Objects.requireNonNull(body), null);
    }

    public static ApiResponse png(byte[] bytes) {
        return new ApiResponse(200, null, Objects.requireNonNull(bytes));
    }

    public static ApiResponse noContent() {
        return new ApiResponse(204, null, null);
    }

    static ApiResponse error(int status, String code, String message) {
        return json(status, json -> {
            json.writeStartObject();
            json.writeStringField("error", code);
            json.writeStringField("message", message);
            json.writeEndObject();
        });
    }

    void send(HttpExchange exchange) throws IOException {
        if (png != null) {
            exchange.getResponseHeaders().set("Content-Type", "image/png");
            exchange.getResponseHeaders().set("Cache-Control", "no-store");
            exchange.sendResponseHeaders(status, png.length);
            exchange.getResponseBody().write(png);
            return;
        }
        if (body == null) {
            exchange.sendResponseHeaders(status, -1);
            return;
        }

        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        if ("HEAD".equals(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(status, -1);
            return;
        }

        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (JsonGenerator json = JsonRequests.FACTORY.createGenerator(bytes)) {
            body.write(json);
        }
        exchange.sendResponseHeaders(status, bytes.size());
        bytes.writeTo(exchange.getResponseBody());
    }

    @FunctionalInterface
    public interface JsonBody {
        void write(JsonGenerator json) throws IOException;
    }
}
