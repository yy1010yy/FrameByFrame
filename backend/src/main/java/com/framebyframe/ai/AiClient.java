package com.framebyframe.ai;

import com.fasterxml.jackson.core.JsonFactory;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.framebyframe.config.EnvironmentConfig;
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
    public static final int MAX_IMAGE_PROMPT = 2048;

    private static final String CLOUDFLARE_ACCOUNTS_URL = "https://api.cloudflare.com/client/v4/accounts/";
    private static final String ILMU_MODEL_URL = "https://api.ilmu.ai/gemini/v1beta/models/";
    private static final String TEXT_MODEL = "ilmu-mini-v3.3";
    private static final String IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";
    private static final int CONNECT_TIMEOUT_MS = 10_000;
    private static final int READ_TIMEOUT_MS = 120_000;
    private static final int MAX_TEXT_RESPONSE = 2 * 1024 * 1024;
    private static final int MAX_IMAGE_RESPONSE = 16 * 1024 * 1024;
    private static final long MAX_IMAGE_PIXELS = 4096L * 4096;
    private static final JsonFactory JSON = new JsonFactory();

    private final String textApiKey;
    private final String imageApiToken;
    private final String imageAccountId;
    private final String textModel;
    private final ConnectionFactory connections;

    public AiClient() {
        this(EnvironmentConfig.value("ILMU_API_KEY"), EnvironmentConfig.value("CLOUDFLARE_API_TOKEN"),
                EnvironmentConfig.value("CLOUDFLARE_ACCOUNT_ID"),
                modelFromEnvironment("ILMU_TEXT_MODEL", TEXT_MODEL),
                url -> (HttpURLConnection) url.openConnection());
    }

    AiClient(String textApiKey, String imageApiToken, String imageAccountId, String textModel,
             ConnectionFactory connections) {
        this.textApiKey = textApiKey;
        this.imageApiToken = imageApiToken;
        this.imageAccountId = imageAccountId;
        this.textModel = textModel;
        this.connections = connections;
    }

    public String generateText(String prompt) throws AIServiceException {
        if (textModel == null || !textModel.matches("[a-zA-Z0-9][a-zA-Z0-9_.-]*")) {
            throw new AIServiceException("AI text generation has an invalid provider model configuration.", null);
        }
        byte[] response = generate(prompt, ILMU_MODEL_URL + textModel + ":generateContent", textApiKey, false);
        try {
            String text = readTextResponse(response);
            if (text != null) {
                return text;
            }
        } catch (IOException unusable) {
            // Parser diagnostics can include excerpts of the provider response.
        }
        throw new AIServiceException("AI text generation returned an unusable response.", null);
    }

    public byte[] generateImage(String prompt) throws AIServiceException {
        if (imageAccountId == null || !imageAccountId.matches("[a-fA-F0-9]{32}")) {
            throw new AIServiceException("AI image generation requires a valid Cloudflare account ID.", null);
        }
        if (prompt != null && prompt.codePointCount(0, prompt.length()) > MAX_IMAGE_PROMPT) {
            throw new AIServiceException("AI image generation prompts must be at most "
                    + MAX_IMAGE_PROMPT + " characters.", null);
        }
        String url = CLOUDFLARE_ACCOUNTS_URL + imageAccountId + "/ai/run/" + IMAGE_MODEL;
        byte[] response = generate(prompt, url, imageApiToken, true);
        try {
            return decodePng(readImageResponse(response));
        } catch (IOException | IllegalArgumentException unusable) {
            throw new AIServiceException("AI image generation returned invalid image data.", null);
        }
    }

    private static String modelFromEnvironment(String variable, String defaultModel) {
        String model = EnvironmentConfig.value(variable);
        return model == null || model.isBlank() ? defaultModel : model.strip();
    }

    private byte[] generate(String prompt, String url, String apiKey, boolean imageRequested)
            throws AIServiceException {
        String operation = imageRequested ? "AI image generation" : "AI text generation";
        if (apiKey == null || apiKey.isBlank()) {
            throw new AIServiceException(operation + " is unavailable because the provider key is missing.", null);
        }
        if (prompt == null || prompt.isBlank()) {
            throw new AIServiceException(operation + " requires a prompt.", null);
        }

        try {
            return post(url, apiKey, prompt, imageRequested, operation);
        } catch (SocketTimeoutException timeout) {
            throw new AIServiceException(operation + " timed out.", timeout);
        } catch (IOException | IllegalArgumentException failure) {
            throw new AIServiceException(operation + " could not reach the provider.", failure);
        }
    }

    private byte[] post(String providerUrl, String apiKey, String prompt, boolean imageRequested, String operation)
            throws IOException, AIServiceException {
        byte[] request = encodeRequest(prompt, imageRequested);
        URL url = URI.create(providerUrl).toURL();
        HttpURLConnection connection = connections.open(url);
        try {
            connection.setRequestMethod("POST");
            connection.setConnectTimeout(CONNECT_TIMEOUT_MS);
            connection.setReadTimeout(READ_TIMEOUT_MS);
            connection.setInstanceFollowRedirects(false);
            connection.setDoOutput(true);
            connection.setRequestProperty("Authorization", "Bearer " + apiKey);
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
            if (imageRequested) {
                json.writeStringField("prompt", prompt);
            } else {
                json.writeArrayFieldStart("contents");
                json.writeStartObject();
                json.writeArrayFieldStart("parts");
                json.writeStartObject();
                json.writeStringField("text", prompt);
                json.writeEndObject();
                json.writeEndArray();
                json.writeEndObject();
                json.writeEndArray();
            }
            json.writeEndObject();
        }
        return output.toByteArray();
    }

    private static String readTextResponse(byte[] response) throws IOException {
        try (JsonParser json = JSON.createParser(response)) {
            requireToken(json.nextToken(), JsonToken.START_OBJECT);
            String result = null;
            while (json.nextToken() == JsonToken.FIELD_NAME) {
                String field = json.currentName();
                json.nextToken();
                if ("candidates".equals(field)) {
                    requireToken(json.currentToken(), JsonToken.START_ARRAY);
                    while (json.nextToken() == JsonToken.START_OBJECT) {
                        Candidate candidate = readCandidate(json);
                        if (result == null && candidate.isUsable()) {
                            result = candidate.text();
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
        while (json.nextToken() == JsonToken.FIELD_NAME) {
            String field = json.currentName();
            json.nextToken();
            if ("finishReason".equals(field)) {
                requireToken(json.currentToken(), JsonToken.VALUE_STRING);
                finishReason = json.getText();
            } else if ("content".equals(field)) {
                readContent(json, text);
            } else {
                json.skipChildren();
            }
        }
        requireToken(json.currentToken(), JsonToken.END_OBJECT);
        return new Candidate(finishReason, text.toString());
    }

    private static void readContent(JsonParser json, StringBuilder text) throws IOException {
        requireToken(json.currentToken(), JsonToken.START_OBJECT);
        while (json.nextToken() == JsonToken.FIELD_NAME) {
            String field = json.currentName();
            json.nextToken();
            if ("parts".equals(field)) {
                requireToken(json.currentToken(), JsonToken.START_ARRAY);
                while (json.nextToken() == JsonToken.START_OBJECT) {
                    Part part = readPart(json);
                    if (!part.thought() && part.text() != null) {
                        text.append(part.text());
                    }
                }
                requireToken(json.currentToken(), JsonToken.END_ARRAY);
            } else {
                json.skipChildren();
            }
        }
        requireToken(json.currentToken(), JsonToken.END_OBJECT);
    }

    private static Part readPart(JsonParser json) throws IOException {
        String text = null;
        boolean thought = false;
        while (json.nextToken() == JsonToken.FIELD_NAME) {
            String field = json.currentName();
            json.nextToken();
            switch (field) {
                case "text" -> {
                    requireToken(json.currentToken(), JsonToken.VALUE_STRING);
                    text = json.getText();
                }
                case "thought" -> thought = json.getBooleanValue();
                default -> json.skipChildren();
            }
        }
        requireToken(json.currentToken(), JsonToken.END_OBJECT);
        return new Part(text, thought);
    }

    private static String readImageResponse(byte[] response) throws IOException {
        try (JsonParser json = JSON.createParser(response)) {
            requireToken(json.nextToken(), JsonToken.START_OBJECT);
            boolean success = false;
            String image = null;
            while (json.nextToken() == JsonToken.FIELD_NAME) {
                String field = json.currentName();
                json.nextToken();
                switch (field) {
                    case "success" -> success = json.getBooleanValue();
                    case "result" -> image = readImageResult(json);
                    default -> json.skipChildren();
                }
            }
            requireToken(json.currentToken(), JsonToken.END_OBJECT);
            requireToken(json.nextToken(), null);
            if (!success || image == null || image.isBlank()) {
                throw new IOException("Cloudflare image result is missing.");
            }
            return image;
        }
    }

    private static String readImageResult(JsonParser json) throws IOException {
        requireToken(json.currentToken(), JsonToken.START_OBJECT);
        String image = null;
        while (json.nextToken() == JsonToken.FIELD_NAME) {
            String field = json.currentName();
            json.nextToken();
            if ("image".equals(field)) {
                requireToken(json.currentToken(), JsonToken.VALUE_STRING);
                image = json.getText();
            } else {
                json.skipChildren();
            }
        }
        requireToken(json.currentToken(), JsonToken.END_OBJECT);
        return image;
    }

    private static void requireToken(JsonToken actual, JsonToken expected) throws IOException {
        if (actual != expected) {
            throw new IOException("Unexpected token in provider response.");
        }
    }

    private static byte[] decodePng(String image) throws IOException {
        byte[] bytes = Base64.getDecoder().decode(image);
        try (var input = new MemoryCacheImageInputStream(new ByteArrayInputStream(bytes))) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw new IOException("Image could not be decoded.");
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(input);
                String format = reader.getFormatName();
                if ((!format.equalsIgnoreCase("png") && !format.equalsIgnoreCase("jpeg"))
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

    private record Candidate(String finishReason, String text) {
        boolean isUsable() {
            return (finishReason == null || "STOP".equals(finishReason)) && !text.isBlank();
        }
    }

    private record Part(String text, boolean thought) {
    }
}
