package com.framebyframe.ai;

import com.fasterxml.jackson.core.JsonFactory;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.framebyframe.exception.AIServiceException;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.MemoryCacheImageInputStream;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.SocketTimeoutException;
import java.net.URI;
import java.net.URL;
import java.util.Base64;

public final class AiClient {
    private static final String GEMINI_MODEL_URL = "https://generativelanguage.googleapis.com/v1beta/models/";
    private static final String ILMU_MODEL_URL = "https://api.ilmu.ai/gemini/v1beta/models/";
    private static final String TEXT_MODEL = "ilmu-mini-v3.3";
    private static final String IMAGE_MODEL = "gemini-3.1-flash-image";
    private static final int CONNECT_TIMEOUT_MS = 10_000;
    private static final int READ_TIMEOUT_MS = 120_000;
    private static final int MAX_TEXT_RESPONSE = 2 * 1024 * 1024;
    private static final int MAX_IMAGE_RESPONSE = 16 * 1024 * 1024;
    private static final long MAX_IMAGE_PIXELS = 4096L * 4096;
    private static final JsonFactory JSON = new JsonFactory();

    private final String textApiKey;
    private final String imageApiKey;
    private final String textModel;
    private final String imageModel;
    private final ConnectionFactory connections;

    public AiClient() {
        this(System.getenv("ILMU_API_KEY"), System.getenv("GEMINI_API_KEY"),
                modelFromEnvironment("ILMU_TEXT_MODEL", TEXT_MODEL),
                modelFromEnvironment("GEMINI_IMAGE_MODEL", IMAGE_MODEL),
                url -> (HttpURLConnection) url.openConnection());
    }

    AiClient(String textApiKey, String imageApiKey, String textModel, String imageModel,
             ConnectionFactory connections) {
        this.textApiKey = textApiKey;
        this.imageApiKey = imageApiKey;
        this.textModel = textModel;
        this.imageModel = imageModel;
        this.connections = connections;
    }

    public String generateText(String prompt) throws AIServiceException {
        return generate(prompt, textModel, false).text();
    }

    public byte[] generateImage(String prompt) throws AIServiceException {
        InlineImage image = generate(prompt, imageModel, true).image();
        try {
            return decodePng(image);
        } catch (IOException | IllegalArgumentException failure) {
            throw new AIServiceException("AI image generation returned invalid image data.", failure);
        }
    }

    private static String modelFromEnvironment(String variable, String defaultModel) {
        String model = System.getenv(variable);
        return model == null || model.isBlank() ? defaultModel : model.strip();
    }

    private Candidate generate(String prompt, String model, boolean imageRequested) throws AIServiceException {
        String operation = imageRequested ? "AI image generation" : "AI text generation";
        String apiKey = imageRequested ? imageApiKey : textApiKey;
        if (apiKey == null || apiKey.isBlank()) {
            throw new AIServiceException(operation + " is unavailable because the provider key is missing.", null);
        }
        if (model == null || !model.matches("[a-zA-Z0-9][a-zA-Z0-9_.-]*")) {
            throw new AIServiceException(operation + " has an invalid provider model configuration.", null);
        }
        if (prompt == null || prompt.isBlank()) {
            throw new AIServiceException(operation + " requires a prompt.", null);
        }

        byte[] response;
        try {
            response = post(model, apiKey, prompt, imageRequested, operation);
        } catch (SocketTimeoutException timeout) {
            throw new AIServiceException(operation + " timed out.", timeout);
        } catch (IOException | IllegalArgumentException failure) {
            throw new AIServiceException(operation + " could not reach the provider.", failure);
        }
        try {
            Candidate result = readResponse(response, imageRequested);
            if (result != null) {
                return result;
            }
        } catch (IOException unusable) {
            // Parser diagnostics can include excerpts of the provider response.
        }
        throw new AIServiceException(operation + " returned an unusable response.", null);
    }

    private byte[] post(String model, String apiKey, String prompt, boolean imageRequested, String operation)
            throws IOException, AIServiceException {
        byte[] request = encodeRequest(prompt, imageRequested);
        String modelUrl = imageRequested ? GEMINI_MODEL_URL : ILMU_MODEL_URL;
        URL url = URI.create(modelUrl + model + ":generateContent").toURL();
        HttpURLConnection connection = connections.open(url);
        try {
            connection.setRequestMethod("POST");
            connection.setConnectTimeout(CONNECT_TIMEOUT_MS);
            connection.setReadTimeout(READ_TIMEOUT_MS);
            connection.setInstanceFollowRedirects(false);
            connection.setDoOutput(true);
            if (imageRequested) {
                connection.setRequestProperty("x-goog-api-key", apiKey);
            } else {
                connection.setRequestProperty("Authorization", "Bearer " + apiKey);
            }
            connection.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
            connection.setRequestProperty("Accept", "application/json");
            connection.setFixedLengthStreamingMode(request.length);
            try (OutputStream output = connection.getOutputStream()) {
                output.write(request);
            }
            int status = connection.getResponseCode();
            if (status < 200 || status >= 300) {
                throw new AIServiceException(operation + " failed with provider HTTP status " + status + ".", null);
            }
            int limit = imageRequested ? MAX_IMAGE_RESPONSE : MAX_TEXT_RESPONSE;
            try (InputStream input = connection.getInputStream()) {
                byte[] response = input.readNBytes(limit + 1);
                if (response.length > limit) {
                    throw new AIServiceException(operation + " returned a response that was too large.", null);
                }
                return response;
            }
        } finally {
            connection.disconnect();
        }
    }

    private static byte[] encodeRequest(String prompt, boolean imageRequested) throws IOException {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        try (var json = JSON.createGenerator(output)) {
            json.writeStartObject();
            json.writeArrayFieldStart("contents");
            json.writeStartObject();
            json.writeArrayFieldStart("parts");
            json.writeStartObject();
            json.writeStringField("text", prompt);
            json.writeEndObject();
            json.writeEndArray();
            json.writeEndObject();
            json.writeEndArray();
            if (imageRequested) {
                json.writeObjectFieldStart("generationConfig");
                json.writeArrayFieldStart("responseModalities");
                json.writeString("IMAGE");
                json.writeEndArray();
                json.writeEndObject();
            }
            json.writeEndObject();
        }
        return output.toByteArray();
    }

    private static Candidate readResponse(byte[] response, boolean imageRequested) throws IOException {
        try (JsonParser json = JSON.createParser(response)) {
            requireToken(json.nextToken(), JsonToken.START_OBJECT);
            Candidate result = null;
            while (json.nextToken() == JsonToken.FIELD_NAME) {
                String field = json.currentName();
                json.nextToken();
                if ("candidates".equals(field)) {
                    requireToken(json.currentToken(), JsonToken.START_ARRAY);
                    while (json.nextToken() == JsonToken.START_OBJECT) {
                        Candidate candidate = readCandidate(json);
                        if (result == null && candidate.isUsable(imageRequested)) {
                            result = candidate;
                        }
                    }
                    requireToken(json.currentToken(), JsonToken.END_ARRAY);
                } else {
                    json.skipChildren();
                }
            }
            requireToken(json.currentToken(), JsonToken.END_OBJECT);
            requireToken(json.nextToken(), null);
            return result;
        }
    }

    private static Candidate readCandidate(JsonParser json) throws IOException {
        String finishReason = null;
        StringBuilder text = new StringBuilder();
        InlineImage image = null;
        while (json.nextToken() == JsonToken.FIELD_NAME) {
            String field = json.currentName();
            json.nextToken();
            if ("finishReason".equals(field)) {
                requireToken(json.currentToken(), JsonToken.VALUE_STRING);
                finishReason = json.getText();
            } else if ("content".equals(field)) {
                image = readContent(json, text);
            } else {
                json.skipChildren();
            }
        }
        requireToken(json.currentToken(), JsonToken.END_OBJECT);
        return new Candidate(finishReason, text.toString(), image);
    }

    private static InlineImage readContent(JsonParser json, StringBuilder text) throws IOException {
        requireToken(json.currentToken(), JsonToken.START_OBJECT);
        InlineImage image = null;
        while (json.nextToken() == JsonToken.FIELD_NAME) {
            String field = json.currentName();
            json.nextToken();
            if ("parts".equals(field)) {
                requireToken(json.currentToken(), JsonToken.START_ARRAY);
                while (json.nextToken() == JsonToken.START_OBJECT) {
                    Part part = readPart(json);
                    if (!part.thought()) {
                        if (part.text() != null) {
                            text.append(part.text());
                        }
                        if (image == null && part.image() != null) {
                            image = part.image();
                        }
                    }
                }
                requireToken(json.currentToken(), JsonToken.END_ARRAY);
            } else {
                json.skipChildren();
            }
        }
        requireToken(json.currentToken(), JsonToken.END_OBJECT);
        return image;
    }

    private static Part readPart(JsonParser json) throws IOException {
        String text = null;
        InlineImage image = null;
        boolean thought = false;
        while (json.nextToken() == JsonToken.FIELD_NAME) {
            String field = json.currentName();
            json.nextToken();
            switch (field) {
                case "text" -> {
                    requireToken(json.currentToken(), JsonToken.VALUE_STRING);
                    text = json.getText();
                }
                case "inlineData" -> image = readInlineImage(json);
                case "thought" -> thought = json.getBooleanValue();
                default -> json.skipChildren();
            }
        }
        requireToken(json.currentToken(), JsonToken.END_OBJECT);
        return new Part(text, image, thought);
    }

    private static InlineImage readInlineImage(JsonParser json) throws IOException {
        requireToken(json.currentToken(), JsonToken.START_OBJECT);
        String mimeType = null;
        String data = null;
        while (json.nextToken() == JsonToken.FIELD_NAME) {
            String field = json.currentName();
            json.nextToken();
            switch (field) {
                case "mimeType" -> {
                    requireToken(json.currentToken(), JsonToken.VALUE_STRING);
                    mimeType = json.getText();
                }
                case "data" -> {
                    requireToken(json.currentToken(), JsonToken.VALUE_STRING);
                    data = json.getText();
                }
                default -> json.skipChildren();
            }
        }
        requireToken(json.currentToken(), JsonToken.END_OBJECT);
        return new InlineImage(mimeType, data);
    }

    private static void requireToken(JsonToken actual, JsonToken expected) throws IOException {
        if (actual != expected) {
            throw new IOException("Unexpected token in provider response.");
        }
    }

    private static byte[] decodePng(InlineImage image) throws IOException {
        String expectedFormat = switch (image.mimeType()) {
            case "image/png" -> "png";
            case "image/jpeg" -> "jpeg";
            case null, default -> throw new IOException("Unsupported image type.");
        };
        byte[] bytes = Base64.getDecoder().decode(image.data());
        try (var input = new MemoryCacheImageInputStream(new ByteArrayInputStream(bytes))) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw new IOException("Image could not be decoded.");
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(input);
                if (!expectedFormat.equalsIgnoreCase(reader.getFormatName())
                        || (long) reader.getWidth(0) * reader.getHeight(0) > MAX_IMAGE_PIXELS) {
                    throw new IOException("Image format or dimensions are invalid.");
                }
                BufferedImage decoded = reader.read(0);
                ByteArrayOutputStream output = new ByteArrayOutputStream();
                try (var png = new MemoryCacheImageOutputStream(output)) {
                    if (!ImageIO.write(decoded, "png", png)) {
                        throw new IOException("PNG encoding is unavailable.");
                    }
                }
                return output.toByteArray();
            } finally {
                reader.dispose();
            }
        }
    }

    @FunctionalInterface
    interface ConnectionFactory {
        HttpURLConnection open(URL url) throws IOException;
    }

    private record Candidate(String finishReason, String text, InlineImage image) {
        boolean isUsable(boolean imageRequested) {
            if (finishReason != null && !"STOP".equals(finishReason)) {
                return false;
            }
            return imageRequested ? image != null && image.data() != null && !image.data().isBlank() : !text.isBlank();
        }
    }

    private record Part(String text, InlineImage image, boolean thought) {
    }

    private record InlineImage(String mimeType, String data) {
    }
}
