package com.framebyframe.api;

import com.fasterxml.jackson.core.JsonGenerator;
import com.sun.net.httpserver.HttpExchange;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Objects;

public final class ApiResponse {
    private final int status;
    private final JsonBody body;

    private ApiResponse(int status, JsonBody body) {
        this.status = status;
        this.body = body;
    }

    public static ApiResponse json(int status, JsonBody body) {
        if (status == 204) {
            throw new IllegalArgumentException("Use noContent() for HTTP 204.");
        }
        return new ApiResponse(status, Objects.requireNonNull(body));
    }

    public static ApiResponse noContent() {
        return new ApiResponse(204, null);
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
