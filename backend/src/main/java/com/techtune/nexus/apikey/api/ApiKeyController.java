package com.techtune.nexus.apikey.api;

import com.techtune.nexus.apikey.application.ApiKeyService;
import com.techtune.nexus.apikey.domain.ApiKey;
import com.techtune.nexus.apikey.persistence.ApiKeyRepository;
import com.techtune.nexus.user.application.AuthorizationService;
import com.techtune.nexus.security.ApiKeyAuthentication;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/api-keys")
@Tag(name = "API Keys", description = "Tenant-scoped API key management")
public class ApiKeyController {
    private final ApiKeyService service;
    private final ApiKeyRepository repository;
    private final AuthorizationService authorization;

    public ApiKeyController(ApiKeyService service, ApiKeyRepository repository, AuthorizationService authorization) {
        this.service = service;
        this.repository = repository;
        this.authorization = authorization;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('SCOPE_api_keys:read')")
    @Operation(summary = "List API key metadata for a tenant")
    public ResponseEntity<?> list(@RequestParam(required = false) UUID tenantId, Authentication authentication) {
        if (authentication instanceof ApiKeyAuthentication apiKey) {
            if (tenantId != null && !tenantId.equals(apiKey.getTenantId())) return ResponseEntity.status(403).build();
            tenantId = apiKey.getTenantId();
        }
        if (tenantId == null) return ResponseEntity.badRequest().build();
        UUID userId = authorization.getUserIdFromAuthentication(authentication);
        if (userId != null && !authorization.hasAccessToTenant(userId, tenantId)) return ResponseEntity.status(403).build();
        if (authentication instanceof ApiKeyAuthentication apiKey && !apiKey.getTenantId().equals(tenantId)) return ResponseEntity.status(403).build();
        return ResponseEntity.ok(repository.findAllByTenantId(tenantId).stream().map(KeyMetadata::from).toList());
    }

    @PostMapping
    @PreAuthorize("hasAuthority('SCOPE_api_keys:write')")
    @Operation(summary = "Create an API key; the secret is returned only once")
    public ResponseEntity<?> create(@Valid @RequestBody CreateRequest request, Authentication authentication) {
        UUID userId = authorization.getUserIdFromAuthentication(authentication);
        if (userId != null && !authorization.hasAccessToTenant(userId, request.tenantId())) return ResponseEntity.status(403).build();
        if (authentication instanceof ApiKeyAuthentication apiKey && !apiKey.getTenantId().equals(request.tenantId())) return ResponseEntity.status(403).build();
        var generated = service.generateApiKey(request.tenantId(), request.scopes(), request.expiresInDays());
        return ResponseEntity.status(201).body(new CreatedKey(generated.publicKeyId(), generated.secret(), generated.expiresAt()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('SCOPE_api_keys:write')")
    @Operation(summary = "Revoke an API key")
    public ResponseEntity<Void> revoke(@PathVariable UUID id, Authentication authentication) {
        ApiKey key = repository.findById(id).orElseThrow(() -> new IllegalArgumentException("API key not found"));
        UUID userId = authorization.getUserIdFromAuthentication(authentication);
        if (userId != null && !authorization.hasAccessToTenant(userId, key.getTenant().getId())) return ResponseEntity.status(403).build();
        if (authentication instanceof ApiKeyAuthentication apiKey && !apiKey.getTenantId().equals(key.getTenant().getId())) return ResponseEntity.status(403).build();
        service.revokeApiKey(id);
        return ResponseEntity.noContent().build();
    }

    public record CreateRequest(@NotNull UUID tenantId, @NotEmpty Set<String> scopes, @Min(1) @Max(3650) Integer expiresInDays) {
        public CreateRequest {
            Set<String> allowed = Set.of("jobs:read", "jobs:write", "jobs:cancel", "jobs:retry", "schedules:read", "schedules:write", "webhooks:read", "webhooks:write", "api_keys:read", "api_keys:write");
            if (scopes != null && !allowed.containsAll(scopes)) throw new IllegalArgumentException("Unsupported API key scope");
        }
    }
    public record CreatedKey(UUID publicKeyId, String secret, Instant expiresAt) {}
    public record KeyMetadata(UUID id, UUID tenantId, UUID publicKeyId, Set<String> scopes, Instant expiresAt, Instant lastUsedAt, boolean active) {
        static KeyMetadata from(ApiKey key) { return new KeyMetadata(key.getId(), key.getTenant().getId(), key.getPublicKeyId(), key.getScopes(), key.getExpiresAt(), key.getLastUsedAt(), key.getIsActive()); }
    }
}
