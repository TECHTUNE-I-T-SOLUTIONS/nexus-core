package com.techtune.nexus.worker.handlers;

import com.fasterxml.jackson.databind.JsonNode;
import com.techtune.nexus.job.domain.Job;
import com.techtune.nexus.webhook.SSRFProtection;
import org.springframework.stereotype.Component;

import java.net.InetAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Locale;

@Component
public class HttpRequestJobHandler implements JobHandler {
    private static final int MAX_RESPONSE_CHARS = 16_000;

    @Override public String getJobType() { return "http-request"; }

    @Override
    public void handle(Job job) throws Exception {
        JsonNode payload = job.getPayload();
        URI uri = validateTarget(payload.path("url").asText());
        String method = payload.path("method").asText("POST").toUpperCase(Locale.ROOT);
        if (!method.matches("GET|POST|PUT|PATCH|DELETE|HEAD")) throw new IllegalArgumentException("Unsupported HTTP method");

        int timeout = Math.max(1, Math.min(job.getTimeoutSeconds() == null ? 30 : job.getTimeoutSeconds(), 120));
        HttpRequest.Builder request = HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(timeout));
        JsonNode headers = payload.path("headers");
        if (headers.isObject()) {
            var fields = headers.fields();
            while (fields.hasNext()) {
                var field = fields.next();
                if (!field.getValue().isTextual()) throw new IllegalArgumentException("HTTP header values must be text");
                request.header(field.getKey(), field.getValue().asText());
            }
        }
        String body = payload.path("body").asText("");
        if (method.equals("GET") || method.equals("HEAD")) request.method(method, HttpRequest.BodyPublishers.noBody());
        else request.method(method, HttpRequest.BodyPublishers.ofString(body));

        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(Math.min(timeout, 10)))
                .followRedirects(HttpClient.Redirect.NEVER).build();
        HttpResponse<InputStream> response = client.send(request.build(), HttpResponse.BodyHandlers.ofInputStream());
        String responseBody;
        try (InputStream stream = response.body(); ByteArrayOutputStream buffer = new ByteArrayOutputStream()) {
            byte[] chunk = new byte[2048];
            int total = 0;
            int read;
            while (total < MAX_RESPONSE_CHARS && (read = stream.read(chunk, 0, Math.min(chunk.length, MAX_RESPONSE_CHARS - total))) != -1) {
                buffer.write(chunk, 0, read);
                total += read;
            }
            responseBody = buffer.toString(StandardCharsets.UTF_8);
            if (total == MAX_RESPONSE_CHARS && stream.read() != -1) responseBody += " [truncated]";
        }
        if (response.statusCode() < 200 || response.statusCode() >= 300) throw new IllegalStateException("Target returned HTTP " + response.statusCode());
    }

    public static URI validateTarget(String value) throws Exception {
        URI uri = URI.create(value);
        if (!SSRFProtection.isAllowedScheme(uri.getScheme()) || uri.getHost() == null || SSRFProtection.hasUserInfo(value))
            throw new IllegalArgumentException("Use a valid public http or https URL without embedded credentials");
        if (!SSRFProtection.isValidPort(uri.getPort())) throw new IllegalArgumentException("Target port is not allowed");
        InetAddress[] addresses = InetAddress.getAllByName(uri.getHost());
        if (addresses.length == 0) throw new SecurityException("Target host did not resolve");
        for (InetAddress address : addresses) if (!SSRFProtection.isSafeAddress(address)) throw new SecurityException("Target host resolves to a blocked address");
        return uri;
    }
}
