package com.framebyframe;

import com.framebyframe.api.ApiHandler;
import com.framebyframe.api.ApiResponse;
import com.framebyframe.exception.RecordNotFoundException;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;

public final class Main {
    private static final int DEFAULT_PORT = 8080;

    private Main() {
    }

    public static void main(String[] args) throws IOException {
        int port = args.length == 0 ? DEFAULT_PORT : Integer.parseInt(args[0]);
        HttpServer server = start(port, new ApiHandler(Main::dispatch));
        System.out.println("FrameByFrame API listening at http://127.0.0.1:"
                + server.getAddress().getPort() + "/api");
    }

    static HttpServer start(int port, ApiHandler handler) throws IOException {
        InetAddress loopback = InetAddress.ofLiteral("127.0.0.1");
        HttpServer server = HttpServer.create(new InetSocketAddress(loopback, port), 0);
        server.createContext("/api", handler);
        server.start();
        return server;
    }

    private static ApiResponse dispatch(String method, String path, InputStream body)
            throws RecordNotFoundException {
        if ("GET".equals(method) && "/health".equals(path)) {
            return ApiResponse.json(200, json -> {
                json.writeStartObject();
                json.writeStringField("status", "ok");
                json.writeEndObject();
            });
        }
        throw new RecordNotFoundException("API route not found.");
    }
}
