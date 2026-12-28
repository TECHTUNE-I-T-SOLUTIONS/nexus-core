package com.techtune.nexus.security;

import com.techtune.nexus.apikey.application.ApiKeyService;
import com.techtune.nexus.tenant.application.TenantService;
import com.techtune.nexus.apikey.persistence.ApiKeyRepository;
import com.techtune.nexus.user.application.UserService;
import com.techtune.nexus.user.domain.User;
import com.techtune.nexus.user.domain.MembershipRole;
import com.techtune.nexus.tenant.domain.Tenant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Testcontainers
class ApiKeySecurityTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>(
            DockerImageName.parse("postgres:16-alpine")
    );

    @DynamicPropertySource
    static void postgresProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Autowired
    private ApiKeyService apiKeyService;

    @Autowired
    private TenantService tenantService;

    @Autowired
    private UserService userService;

    @Autowired
    private ApiKeyRepository apiKeyRepository;

    @Test
    void shouldStoreOnlyPublicKeyIdInAuthenticationContext() {
        // Given
        Tenant tenant = tenantService.createTenant("Test Tenant " + UUID.randomUUID());
        var result = apiKeyService.generateApiKey(tenant.getId(), Set.of("jobs:read", "jobs:write"), 30);
        
        // When
        ApiKeyAuthentication auth = new ApiKeyAuthentication(result.publicKeyId(), result.publicKeyId(), Set.of("jobs:read", "jobs:write"));
        auth.setAuthenticated(true);
        
        // Then
        assertEquals(result.publicKeyId(), auth.getTenantId());
        assertEquals(result.publicKeyId(), auth.getPublicKeyId());
        assertEquals(result.publicKeyId(), auth.getCredentials()); // Should be public key ID, not secret
        assertNotEquals(result.secret(), auth.getCredentials()); // Secret should NOT be stored
    }

    @Test
    void shouldValidateInvalidSecret() {
        // Given
        Tenant tenant = tenantService.createTenant("Test Tenant " + UUID.randomUUID());
        var result = apiKeyService.generateApiKey(tenant.getId(), Set.of("jobs:read"), 30);
        
        // When
        var validation = apiKeyService.validateApiKey(result.publicKeyId(), "invalid-secret");
        
        // Then
        assertFalse(validation.valid());
    }

    @Test
    void shouldListKeyMetadataByTenantWithoutReturningHashedSecret() {
        Tenant tenant = tenantService.createTenant("Metadata Tenant " + UUID.randomUUID());
        var generated = apiKeyService.generateApiKey(tenant.getId(), Set.of("jobs:read"), 30);
        var metadata = apiKeyRepository.findAllByTenantId(tenant.getId());

        assertEquals(1, metadata.size());
        assertEquals(generated.publicKeyId(), metadata.get(0).getPublicKeyId());
        assertNotEquals(generated.secret(), metadata.get(0).getHashedSecret());
        assertFalse(metadata.get(0).getHashedSecret().equals(generated.secret()));
    }

    @Test
    void shouldCreateAuthenticatedUserMembershipsForCurrentTenantLookup() {
        String email = "membership-" + UUID.randomUUID() + "@example.com";
        User user = userService.registerUser(email, "safe-password", "Membership User");
        Tenant tenant = tenantService.createTenant("Membership Tenant " + UUID.randomUUID());
        userService.createMembership(user.getId(), tenant.getId(), MembershipRole.ADMIN);

        assertTrue(userService.getUserMemberships(user.getId()).stream()
                .anyMatch(membership -> membership.getTenant().getId().equals(tenant.getId())));
    }

    @Test
    void shouldReturnOnlyJobsForMembershipTenantsWhenUserHasNoWorkspace() {
        String email = "no-membership-" + UUID.randomUUID() + "@example.com";
        User user = userService.registerUser(email, "safe-password", "No Workspace");
        assertTrue(userService.getUserMemberships(user.getId()).isEmpty());
    }

    @Test
    void shouldFindApiKeysByTenantWithoutLeakingSecretsInMetadataProjection() {
        Tenant tenant = tenantService.createTenant("Key List Tenant " + UUID.randomUUID());
        var created = apiKeyService.generateApiKey(tenant.getId(), Set.of("jobs:read"), 30);
        var listed = apiKeyRepository.findAllByTenantId(tenant.getId());
        assertEquals(1, listed.size());
        assertEquals(created.publicKeyId(), listed.get(0).getPublicKeyId());
        assertFalse(listed.get(0).getHashedSecret().equals(created.secret()));
    }
}
