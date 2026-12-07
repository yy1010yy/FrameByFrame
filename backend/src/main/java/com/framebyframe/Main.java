package com.framebyframe;

import com.framebyframe.api.ApiHandler;
import com.framebyframe.api.ApiResponse;
import com.framebyframe.exception.DataPersistenceException;
import com.framebyframe.exception.RecordNotFoundException;
import com.framebyframe.persistence.FileStore;
import com.framebyframe.storyboard.StoryboardService;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.file.Path;

public final class Main {
    private static final int DEFAULT_PORT = 8080;

    private Main() {
    }

    public static void main(String[] args) throws IOException {
        int port = args.length == 0 ? DEFAULT_PORT : Integer.parseInt(args[0]);
        Path dataDirectory = args.length < 2
                ? Path.of(System.getProperty("user.home"), ".framebyframe")
                : Path.of(args[1]);
        StoryboardService storyboard = new StoryboardService(new FileStore(dataDirectory));
        try {
            storyboard.requireAvailable();
        } catch (DataPersistenceException failure) {
            failure.printStackTrace(System.err);
        }
        HttpServer server = start(port, new ApiHandler(
                (method, path, body) -> dispatch(method, path, storyboard)));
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

    private static ApiResponse dispatch(String method, String path, StoryboardService storyboard)
            throws RecordNotFoundException, DataPersistenceException {
        if ("GET".equals(method) && "/health".equals(path)) {
            return ApiResponse.json(200, json -> {
                json.writeStartObject();
                json.writeStringField("status", "ok");
                json.writeEndObject();
            });
        }
        if (isDataPath(path)) {
            storyboard.requireAvailable();
        }
        throw new RecordNotFoundException("API route not found.");
    }

    private static boolean isDataPath(String path) {
        String[] roots = {"/projects", "/scenes", "/shots"};
        for (String root : roots) {
            if (path.equals(root) || path.startsWith(root + "/")) {
                return true;
            }
        }
        return false;
    }
}
