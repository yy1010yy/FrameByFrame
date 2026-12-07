package com.framebyframe.api;

import com.framebyframe.exception.AIServiceException;
import com.framebyframe.exception.DataPersistenceException;
import com.framebyframe.exception.InvalidInputException;
import com.framebyframe.exception.InvalidStoryboardException;
import com.framebyframe.exception.RecordNotFoundException;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;

import java.io.IOException;
import java.io.InputStream;
import java.util.Objects;

public final class ApiHandler implements HttpHandler {
    private final Dispatcher dispatcher;

    public ApiHandler(Dispatcher dispatcher) {
        this.dispatcher = Objects.requireNonNull(dispatcher);
    }

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        try (exchange) {
            responseFor(exchange).send(exchange);
        }
    }

    private ApiResponse responseFor(HttpExchange exchange) throws IOException {
        String path = exchange.getRequestURI().getRawPath();
        try {
            // HttpServer matches context prefixes, including paths such as /apix.
            if (!path.equals("/api") && !path.startsWith("/api/")) {
                throw new RecordNotFoundException("API route not found.");
            }
            return dispatcher.dispatch(exchange.getRequestMethod(), path.substring("/api".length()),
                    exchange.getRequestBody());
        } catch (InvalidInputException failure) {
            return ApiResponse.error(400, "INVALID_INPUT", failure.getMessage());
        } catch (RecordNotFoundException failure) {
            return ApiResponse.error(404, "NOT_FOUND", failure.getMessage());
        } catch (InvalidStoryboardException failure) {
            return ApiResponse.error(409, "INVALID_STORYBOARD", failure.getMessage());
        } catch (AIServiceException failure) {
            return ApiResponse.error(502, "AI_SERVICE_ERROR", failure.getMessage());
        } catch (DataPersistenceException failure) {
            if (failure.loadFailure()) {
                return ApiResponse.error(503, "DATA_UNAVAILABLE", "Could not load storyboard data.");
            }
            return ApiResponse.error(500, "PERSISTENCE_ERROR", "Could not save storyboard data.");
        }
    }

    @FunctionalInterface
    public interface Dispatcher {
        ApiResponse dispatch(String method, String path, InputStream body)
                throws IOException, InvalidInputException, RecordNotFoundException, InvalidStoryboardException,
                AIServiceException, DataPersistenceException;
    }
}
