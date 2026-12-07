package com.framebyframe.api;

import com.fasterxml.jackson.core.JsonFactory;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.JsonToken;
import com.fasterxml.jackson.core.StreamReadFeature;
import com.framebyframe.exception.InvalidInputException;

import java.io.IOException;
import java.io.InputStream;

public final class JsonRequests {
    static final JsonFactory FACTORY = JsonFactory.builder()
            .enable(StreamReadFeature.STRICT_DUPLICATE_DETECTION)
            .build();

    private JsonRequests() {
    }

    public static <T> T readObject(InputStream body, ObjectReader<T> reader)
            throws IOException, InvalidInputException {
        try (JsonParser json = FACTORY.createParser(body)) {
            if (json.nextToken() != JsonToken.START_OBJECT) {
                throw new InvalidInputException("Request body must be a JSON object.");
            }
            T result = reader.read(json);
            if (json.currentToken() != JsonToken.END_OBJECT || json.nextToken() != null) {
                throw new InvalidInputException("Request body must contain exactly one JSON object.");
            }
            return result;
        } catch (JsonProcessingException failure) {
            throw new InvalidInputException("Request body contains malformed JSON.", failure);
        }
    }

    @FunctionalInterface
    public interface ObjectReader<T> {
        // Enter at START_OBJECT and leave the parser at the matching END_OBJECT.
        T read(JsonParser json) throws IOException, InvalidInputException;
    }
}
