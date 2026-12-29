package com.techtune.nexus.job.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.techtune.nexus.worker.handlers.JobHandler;
import com.techtune.nexus.worker.handlers.JobHandlerRegistry;
import com.techtune.nexus.worker.handlers.HttpRequestJobHandler;
import com.techtune.nexus.tenant.domain.Tenant;
import com.techtune.nexus.user.application.AuthorizationService;
import com.techtune.nexus.security.ApiKeyAuthentication;
import com.techtune.nexus.tenant.persistence.TenantRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

@RestController
@RequestMapping("/api/v1/jobs")
public class JobTestRequestController {
    private final JobHandlerRegistry handlerRegistry;
    private final AuthorizationService authorizationService;
    private final TenantRepository tenantRepository;
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    public JobTestRequestController(JobHandlerRegistry handlerRegistry, AuthorizationService authorizationService, TenantRepository tenantRepository) {
        this.handlerRegistry = handlerRegistry;
        this.authorizationService = authorizationService;
        this.tenantRepository = tenantRepository;
    }

    @PostMapping("/test-request")
    @PreAuthorize("hasAuthority('SCOPE_jobs:write')")
    public ResponseEntity<TestResult> testRequest(@Valid @RequestBody TestRequest request, Authentication authentication) {
        UUID userId = authorizationService.getUserIdFromAuthentication(authentication);
        if (userId != null && !authorizationService.hasAccessToTenant(userId, request.tenantId())) return ResponseEntity.status(403).build();
        if (authentication instanceof ApiKeyAuthentication apiKey && !apiKey.getTenantId().equals(request.tenantId())) return ResponseEntity.status(403).build();
        if (!tenantRepository.existsById(request.tenantId())) return ResponseEntity.badRequest().body(new TestResult(false, 0, 0, "", "Workspace not found"));

        // Convert payload Object to JsonNode
        JsonNode payloadNode;
        try {
            payloadNode = OBJECT_MAPPER.valueToTree(request.payload());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new TestResult(false, 0, 0, "", "Invalid payload format"));
        }

        if ("http-request".equals(request.jobType())) {
            long started = System.nanoTime();
            try {
                var uri = HttpRequestJobHandler.validateTarget(payloadNode.path("url").asText());
                String method = payloadNode.path("method").asText("POST").toUpperCase(Locale.ROOT);
                if (!method.matches("GET|POST|PUT|PATCH|DELETE|HEAD")) throw new IllegalArgumentException("Unsupported HTTP method");
                int timeout = Math.max(1, Math.min(request.timeoutSeconds() == null ? 30 : request.timeoutSeconds(), 120));
                var builder = java.net.http.HttpRequest.newBuilder(uri).timeout(java.time.Duration.ofSeconds(timeout));
                JsonNode headers = payloadNode.path("headers");
                if (headers.isObject()) {
                    var fields = headers.fields();
                    while (fields.hasNext()) {
                        var field = fields.next();
                        if (!field.getValue().isTextual()) throw new IllegalArgumentException("HTTP header values must be text");
                        builder.header(field.getKey(), field.getValue().asText());
                    }
                }
                String body = payloadNode.path("body").asText("");
                if (method.equals("GET") || method.equals("HEAD")) builder.method(method, java.net.http.HttpRequest.BodyPublishers.noBody());
                else builder.method(method, java.net.http.HttpRequest.BodyPublishers.ofString(body));
                var client = java.net.http.HttpClient.newBuilder().connectTimeout(java.time.Duration.ofSeconds(Math.min(timeout, 10)))
                        .followRedirects(java.net.http.HttpClient.Redirect.NEVER).build();
                var response = client.send(builder.build(), java.net.http.HttpResponse.BodyHandlers.ofInputStream());
                String responseBody;
                try (InputStream stream = response.body(); ByteArrayOutputStream buffer = new ByteArrayOutputStream()) {
                    byte[] chunk = new byte[2048];
                    int total = 0;
                    int read;
                    while (total < 16_000 && (read = stream.read(chunk, 0, Math.min(chunk.length, 16_000 - total))) != -1) {
                        buffer.write(chunk, 0, read);
                        total += read;
                    }
                    responseBody = buffer.toString(StandardCharsets.UTF_8);
                    if (total == 16_000 && stream.read() != -1) responseBody += " [truncated]";
                }
                boolean accepted = response.statusCode() >= 200 && response.statusCode() < 300;
                return ResponseEntity.ok(new TestResult(accepted, response.statusCode(), (System.nanoTime() - started) / 1_000_000,
                        responseBody, accepted ? null : "Target returned HTTP " + response.statusCode()));
            } catch (Exception error) {
                return ResponseEntity.ok(new TestResult(false, 0, (System.nanoTime() - started) / 1_000_000, "", error.getMessage() == null ? "HTTP request failed" : error.getMessage()));
            }
        }

        JobHandler handler;
        try { handler = handlerRegistry.getHandler(request.jobType()); }
        catch (IllegalArgumentException error) { return ResponseEntity.badRequest().body(new TestResult(false, 0, 0, "", error.getMessage())); }
        long started = System.nanoTime();
        try {
            Tenant tenant = tenantRepository.findById(request.tenantId()).orElseThrow();
            com.techtune.nexus.job.domain.Job job = new com.techtune.nexus.job.domain.Job(tenant, request.jobType(), payloadNode);
            job.setPriority(request.priority() == null ? 5 : request.priority());
            if (request.timeoutSeconds() != null) job.setTimeoutSeconds(request.timeoutSeconds());
            handler.handle(job);
            long duration = (System.nanoTime() - started) / 1_000_000;
            String responseBody = "{\"testRun\":true,\"payload\":" + job.getPayload().toString() + "}";
            return ResponseEntity.ok(new TestResult(true, 200, duration, responseBody, null));
        } catch (Exception error) {
            long duration = (System.nanoTime() - started) / 1_000_000;
            return ResponseEntity.ok(new TestResult(false, 0, duration, "", error.getMessage() == null ? "Handler failed" : error.getMessage()));
        }
    }

    public record TestRequest(@NotNull UUID tenantId, @NotBlank String jobType, @NotNull Object payload, @Min(0) @Max(10) Integer priority, @Min(1) Integer timeoutSeconds) {}
    public record TestResult(boolean accepted, int status, long durationMs, String responseBody, String error) {}
}
