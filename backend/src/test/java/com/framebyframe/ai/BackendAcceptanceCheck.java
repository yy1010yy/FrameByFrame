package com.framebyframe.ai;

import com.fasterxml.jackson.core.JsonFactory;
import com.fasterxml.jackson.core.JsonToken;
import com.framebyframe.api.ApiHandler;
import com.framebyframe.api.ApiRoutes;
import com.framebyframe.persistence.FileStore;
import com.framebyframe.storyboard.Shot;
import com.framebyframe.storyboard.StoryboardService;
import com.sun.net.httpserver.HttpServer;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URL;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Arrays;
import java.util.Base64;
import java.util.concurrent.TimeUnit;

public final class BackendAcceptanceCheck {
    private static final JsonFactory JSON = new JsonFactory();
    private static final String TEXT_TOKEN = "fixture-text-secret";
    private static final String IMAGE_TOKEN = "fixture-image-secret";
    private static final String CONTEXT = "Blue cardigan, wooden desk, warm light, quiet mood and pencil sketch.";
    private static final String SCENE = """
            {"title":"The letter","description":"She unfolds a letter.","location":"Study","timeOfDay":"Dusk"}
            """;
    private static final String SHOT = """
            {"description":"She unfolds the letter","shotSize":"Wide","cameraAngle":"Eye level","cameraMovement":"Static"}
            """.strip();

    public static void main(String[] args) throws Exception {
        Path data = Files.createTempDirectory(Path.of(args[0]), "acceptance-");
        ProviderFixture provider = new ProviderFixture();
        AiClient ai = new AiClient(TEXT_TOKEN, IMAGE_TOKEN, "0".repeat(32), "ilmu-mini-v3.3", provider::open);
        try (HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build()) {
            SavedScene saved = verifyWorkflow(data, ai, provider, client);
            verifyRestart(data, client, saved);
            verifyUnavailableStore(data, ai, client);
        }
        System.out.println("PASS: BE-12 Java HTTP workflow, exception mappings and fresh JVM restart.");
    }

    private static SavedScene verifyWorkflow(Path data, AiClient ai, ProviderFixture provider, HttpClient client)
            throws Exception {
        StoryboardService storyboard = new StoryboardService(new FileStore(data), ai);
        HttpServer server = start(storyboard);
        Api api = new Api(client, baseUrl(server));
        try {
            api.empty("GET", "/health", 200);
            api.error("POST", "/projects", "{", 400, "INVALID_INPUT");
            check(api.empty("GET", "/projects", 200).text().equals("[]"), "invalid input leaves projects empty");
            String first = api.id("POST", "/projects", """
                    {"title":"Film","genre":"Drama","synopsis":"First draft"}
                    """);
            String second = api.id("POST", "/projects", """
                    {"title":"Other film","genre":"Comedy","synopsis":"Independent"}
                    """);
            String firstProject = "/projects/" + first;
            String secondProject = "/projects/" + second;
            api.call("PUT", firstProject, """
                    {"title":"Film","genre":"Drama","synopsis":"Revised synopsis"}
                    """, 200);
            check(api.empty("GET", firstProject, 200).text().contains("Revised synopsis"), "saved project edit");
            String scene = api.id("POST", firstProject + "/scenes", SCENE);
            String sibling = api.id("POST", firstProject + "/scenes", SCENE.replace("The letter", "The reply"));
            String other = api.id("POST", secondProject + "/scenes", SCENE);
            String disposable = api.id("POST", secondProject + "/scenes", SCENE);
            api.empty("DELETE", "/scenes/" + disposable, 204);
            check(api.empty("GET", secondProject + "/scenes", 200).text().contains(other)
                    && !api.empty("GET", firstProject + "/scenes", 200).text().contains(other), "scene ownership");
            api.call("PUT", "/scenes/" + other, SCENE.replace("Study", "Kitchen"), 200);
            check(api.empty("GET", "/scenes/" + scene, 200).text().contains("Study"), "scene edit is isolated");
            api.error("GET", "/scenes/" + disposable, "", 404, "NOT_FOUND");

            String scenePath = "/scenes/" + scene;
            api.error("POST", scenePath + "/context", "", 409, "INVALID_STORYBOARD");
            provider.text = "[" + SHOT + ",{\"description\":\"Incomplete\"}]";
            api.error("POST", scenePath + "/breakdown", "", 502, "AI_SERVICE_ERROR");
            check(api.empty("GET", scenePath + "/shots", 200).text().equals("[]"), "partial plan was discarded");
            provider.text = "[" + SHOT + "," + SHOT + "," + SHOT + "]";
            api.empty("POST", scenePath + "/breakdown", 201);
            Shot[] shots = storyboard.listShots(scene);
            check(shots.length == 3 && shots[0].shotNumber == 1 && shots[2].shotNumber == 3, "shot order");
            String left = "/shots/" + shots[0].id;
            String right = "/shots/" + shots[2].id;
            api.call("PATCH", left, "{\"cameraAngle\":\"Low angle\"}", 200);
            api.error("POST", scenePath + "/breakdown", "", 409, "INVALID_STORYBOARD");
            api.error("POST", left + "/description", "", 409, "INVALID_STORYBOARD");
            provider.text = CONTEXT;
            api.empty("POST", scenePath + "/context", 200);
            check(provider.request.contains("Low angle") && provider.request.contains("Shot 3"), "reviewed plan in context prompt");
            provider.text = "The letter rests at the center of the frame.";
            api.empty("POST", left + "/description", 200);
            check(provider.request.contains(CONTEXT) && provider.request.contains("Low angle"),
                    "shared context and edited camera in first description prompt");
            String neighbourDescription = "Her hand rests beside the letter.";
            provider.text = neighbourDescription;
            api.empty("POST", right + "/description", 200);
            check(provider.request.contains(CONTEXT), "shared context in second description prompt");
            api.call("PATCH", left, "{\"frameDescription\":\"The letter sits on the left.\"}", 200);
            api.empty("POST", left + "/image", 200);
            check(provider.request.contains(CONTEXT) && provider.request.contains("The letter sits on the left.")
                    && provider.request.contains("Low angle"), "latest review in image prompt");
            api.empty("POST", right + "/image", 200);
            check(provider.request.contains(CONTEXT) && provider.request.contains(neighbourDescription),
                    "second image uses shared context and its own saved description");
            byte[] original = api.png(left + "/image");
            byte[] neighbour = api.png(right + "/image");
            check(!Arrays.equals(original, neighbour), "shots have distinct PNGs");
            String report = field(api.empty("POST", scenePath + "/export", 201).text(), "reportPath");
            Path reportFile = data.resolve(report);
            String reportText = Files.readString(reportFile);
            check(reportText.contains("Project: Film") && reportText.contains("Scene: The letter")
                    && reportText.contains("The letter sits on the left.")
                    && reportText.contains("Camera angle: Low angle") && reportText.contains("Image: Pending"),
                    "export includes formatted project, camera edit, description and pending image");
            Path oldImage = checkReportImages(reportFile, reportText, 2);

            provider.rejectImage = true;
            api.error("POST", left + "/image", "", 502, "AI_SERVICE_ERROR");
            provider.rejectImage = false;
            check(Arrays.equals(original, api.png(left + "/image")), "provider failure preserves PNG");
            check(api.empty("GET", scenePath + "/shots", 200).text().contains("The letter sits on the left."),
                    "provider failure preserves the edit");
            api.empty("POST", left + "/image", 200);
            byte[] regenerated = api.png(left + "/image");
            check(!Arrays.equals(original, regenerated) && Arrays.equals(neighbour, api.png(right + "/image")),
                    "regeneration affects only selected shot");
            check(Arrays.equals(original, Files.readAllBytes(oldImage)), "old report still references original PNG");

            verifyFailedWrite(data, api, left, regenerated);
            provider.text = "[" + SHOT + "]";
            api.empty("POST", "/scenes/" + sibling + "/breakdown", 201);
            api.empty("DELETE", "/shots/" + shots[1].id, 204);
            api.empty("DELETE", secondProject, 204);
            api.error("GET", "/scenes/" + other, "", 404, "NOT_FOUND");
            check(storyboard.snapshot().projects().length == 1 && storyboard.snapshot().scenes().length == 2
                    && storyboard.snapshot().shots().length == 3, "array counts and cascaded deletion");
            return new SavedScene(scenePath, "/scenes/" + sibling, left, right, reportFile, regenerated, neighbour);
        } finally {
            server.stop(0);
        }
    }

    private static void verifyFailedWrite(Path data, Api api, String shot, byte[] image) throws Exception {
        Path snapshot = data.resolve("storyboard.txt");
        Path backup = Files.move(snapshot, data.resolve("storyboard-backup.txt"));
        Files.createDirectory(snapshot);
        try {
            long before;
            try (var files = Files.list(data.resolve("images"))) {
                before = files.count();
            }
            api.error("POST", shot + "/image", "", 500, "PERSISTENCE_ERROR");
            check(Arrays.equals(image, api.png(shot + "/image")), "failed commit preserves the previous PNG");
            try (var files = Files.list(data.resolve("images"))) {
                check(files.count() == before, "failed commit removes the uncommitted PNG");
            }
        } finally {
            Files.delete(snapshot);
            Files.move(backup, snapshot);
        }
    }

    private static void verifyRestart(Path data, HttpClient client, SavedScene saved) throws Exception {
        Path log = data.resolve("restart.log");
        Process server = new ProcessBuilder(ProcessHandle.current().info().command().orElseThrow(),
                "-cp", System.getProperty("java.class.path"), "com.framebyframe.Main", "0", data.toString())
                .redirectErrorStream(true).redirectOutput(log.toFile()).start();
        try {
            String address = null;
            String prefix = "FrameByFrame API listening at ";
            long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(10);
            while (server.isAlive() && System.nanoTime() < deadline && address == null) {
                String output = Files.readString(log);
                if (output.startsWith(prefix) && output.endsWith("\n")) {
                    address = output.substring(prefix.length()).strip();
                } else {
                    Thread.sleep(50);
                }
            }
            check(address != null, "fresh Java server started");
            Api api = new Api(client, address);
            String scene = api.empty("GET", saved.scene(), 200).text();
            String shots = api.empty("GET", saved.scene() + "/shots", 200).text();
            int first = shots.indexOf(saved.left().substring("/shots/".length()));
            int second = shots.indexOf(saved.right().substring("/shots/".length()));
            check(scene.contains(CONTEXT) && shots.contains("The letter sits on the left.")
                    && shots.contains("\"shotNumber\":2") && !shots.contains("\"shotNumber\":3")
                    && first >= 0 && first < second, "restart restores edit and shot order");
            check(api.empty("GET", saved.sibling() + "/shots", 200).text().contains("She unfolds the letter"),
                    "restart restores the second scene's plan");
            check(Arrays.equals(saved.image(), api.png(saved.left() + "/image"))
                    && Arrays.equals(saved.neighbour(), api.png(saved.right() + "/image")), "restart restores both PNG links");
            checkReportImages(saved.report(), Files.readString(saved.report()), 2);
        } finally {
            server.destroy();
            if (!server.waitFor(5, TimeUnit.SECONDS)) {
                server.destroyForcibly().waitFor();
            }
        }
    }

    private static void verifyUnavailableStore(Path data, AiClient ai, HttpClient client) throws Exception {
        Path broken = Files.createDirectory(data.resolve("broken"));
        Path snapshot = Files.writeString(broken.resolve("storyboard.txt"), "{broken");
        HttpServer server = start(new StoryboardService(new FileStore(broken), ai));
        try {
            Api api = new Api(client, baseUrl(server));
            api.error("GET", "/projects", "", 503, "DATA_UNAVAILABLE");
            api.empty("GET", "/health", 200);
            check(Files.readString(snapshot).equals("{broken"), "startup error preserves the unreadable snapshot");
        } finally {
            server.stop(0);
        }
    }

    private static Path checkReportImages(Path report, String text, int expected) throws IOException {
        String label = "Image: ../";
        int count = 0;
        Path first = null;
        for (String line : text.split("\n")) {
            if (line.startsWith(label)) {
                Path image = report.getParent().resolve(line.substring("Image: ".length())).normalize();
                check(ImageIO.read(image.toFile()) != null, "export image decodes independently");
                if (first == null) {
                    first = image;
                }
                count++;
            }
        }
        check(count == expected, "export includes expected PNG references");
        return first;
    }

    private static HttpServer start(StoryboardService storyboard) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/api", new ApiHandler(new ApiRoutes(storyboard)));
        server.start();
        return server;
    }

    private static String baseUrl(HttpServer server) {
        return "http://127.0.0.1:" + server.getAddress().getPort() + "/api";
    }

    private static String field(String body, String name) throws IOException {
        try (var parser = JSON.createParser(body)) {
            check(parser.nextToken() == JsonToken.START_OBJECT, "expected JSON object");
            while (parser.nextToken() == JsonToken.FIELD_NAME) {
                String key = parser.currentName();
                parser.nextToken();
                if (name.equals(key)) {
                    return parser.getText();
                }
                parser.skipChildren();
            }
        }
        throw new AssertionError("Missing response field " + name);
    }

    private static void check(boolean condition, String message) {
        if (!condition) {
            throw new AssertionError(message);
        }
    }

    private record SavedScene(String scene, String sibling, String left, String right, Path report,
                              byte[] image, byte[] neighbour) {
    }

    private record Reply(HttpResponse<byte[]> response) {
        String text() {
            return new String(response.body(), StandardCharsets.UTF_8);
        }
    }

    private record Api(HttpClient client, String base) {
        Reply call(String method, String path, String body, int expected) throws Exception {
            var payload = body.isEmpty() ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body);
            var request = HttpRequest.newBuilder(URI.create(base + path)).timeout(Duration.ofSeconds(10))
                    .method(method, payload).build();
            var response = client.send(request, HttpResponse.BodyHandlers.ofByteArray());
            check(response.statusCode() == expected, method + " " + path + " returned " + response.statusCode());
            if (expected == 204) {
                check(response.body().length == 0, "204 response has an empty body");
            }
            Reply reply = new Reply(response);
            check(!reply.text().contains(TEXT_TOKEN) && !reply.text().contains(IMAGE_TOKEN), "provider credentials stay private");
            return reply;
        }

        Reply empty(String method, String path, int expected) throws Exception {
            return call(method, path, "", expected);
        }

        String id(String method, String path, String body) throws Exception {
            return field(call(method, path, body, 201).text(), "id");
        }

        void error(String method, String path, String body, int expected, String code) throws Exception {
            String json = call(method, path, body, expected).text();
            check(field(json, "error").equals(code) && !field(json, "message").isBlank(), "controlled error " + code);
        }

        byte[] png(String path) throws Exception {
            HttpResponse<byte[]> response = empty("GET", path, 200).response();
            check(response.headers().firstValue("Content-Type").orElse("").equals("image/png")
                    && response.headers().firstValue("Cache-Control").orElse("").equals("no-store"), "PNG response headers");
            return response.body();
        }
    }

    private static final class ProviderFixture {
        volatile String text;
        volatile boolean rejectImage;
        volatile String request;
        int imageCount;

        HttpURLConnection open(URL url) {
            boolean image = url.getHost().equals("api.cloudflare.com");
            return new HttpURLConnection(url) {
                private final ByteArrayOutputStream payload = new ByteArrayOutputStream();

                @Override public void connect() { }
                @Override public void disconnect() { }
                @Override public boolean usingProxy() { return false; }
                @Override public OutputStream getOutputStream() { return payload; }

                @Override
                public int getResponseCode() {
                    request = payload.toString(StandardCharsets.UTF_8);
                    check(("Bearer " + (image ? IMAGE_TOKEN : TEXT_TOKEN)).equals(getRequestProperty("Authorization")),
                            "credential is forwarded only to its provider");
                    return image && rejectImage ? 429 : 200;
                }

                @Override
                public InputStream getInputStream() throws IOException {
                    return new ByteArrayInputStream(image ? imageResponse() : textResponse());
                }
            };
        }

        private byte[] imageResponse() throws IOException {
            var buffer = new ByteArrayOutputStream();
            ImageIO.write(new BufferedImage(3 + imageCount++, 3, BufferedImage.TYPE_INT_RGB), "png", buffer);
            String base64 = Base64.getEncoder().encodeToString(buffer.toByteArray());
            return ("{\"success\":true,\"result\":{\"image\":\"" + base64 + "\"}}").getBytes(StandardCharsets.UTF_8);
        }

        private byte[] textResponse() throws IOException {
            var buffer = new ByteArrayOutputStream();
            try (var json = JSON.createGenerator(buffer)) {
                json.writeStartObject();
                json.writeArrayFieldStart("candidates");
                json.writeStartObject();
                json.writeObjectFieldStart("content");
                json.writeArrayFieldStart("parts");
                json.writeStartObject();
                json.writeStringField("text", text);
                json.writeEndObject();
                json.writeEndArray();
                json.writeEndObject();
                json.writeEndObject();
                json.writeEndArray();
                json.writeEndObject();
            }
            return buffer.toByteArray();
        }
    }
}
