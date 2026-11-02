package com.techtune.nexus.security.auth;

import com.techtune.nexus.user.domain.User;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public class UserPrincipal implements UserDetails {

    private final UUID userId;
    private final String email;
    private final String fullName;

    public UserPrincipal(UUID userId, String email, String fullName) {
        this.userId = userId;
        this.email = email;
        this.fullName = fullName;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getEmail() {
        return email;
    }

    public String getFullName() {
        return fullName;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        // Grant dashboard users all necessary scopes for read/write operations
        // Tenant isolation is enforced at the controller level via AuthorizationService
        return List.of(
            new SimpleGrantedAuthority("ROLE_USER"),
            new SimpleGrantedAuthority("SCOPE_jobs:read"),
            new SimpleGrantedAuthority("SCOPE_jobs:write"),
            new SimpleGrantedAuthority("SCOPE_jobs:cancel"),
            new SimpleGrantedAuthority("SCOPE_jobs:retry"),
            new SimpleGrantedAuthority("SCOPE_schedules:read"),
            new SimpleGrantedAuthority("SCOPE_schedules:write"),
            new SimpleGrantedAuthority("SCOPE_webhooks:read"),
            new SimpleGrantedAuthority("SCOPE_webhooks:write"),
            new SimpleGrantedAuthority("SCOPE_api_keys:read"),
            new SimpleGrantedAuthority("SCOPE_api_keys:write")
        );
    }

    @Override
    public String getPassword() {
        return null;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return true;
    }
}
