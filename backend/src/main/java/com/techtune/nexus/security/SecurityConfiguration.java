package com.techtune.nexus.security;

import com.techtune.nexus.apikey.application.ApiKeyService;
import com.techtune.nexus.security.auth.BasicTokenAuthenticationFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfiguration {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
                                              ApiKeyAuthenticationFilter apiKeyFilter,
                                              BasicTokenAuthenticationFilter tokenFilter) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/actuator/**").permitAll()
                .requestMatchers("/api/v1/tenants").permitAll()
                .requestMatchers("/api/v1/auth/**").permitAll()
                .requestMatchers("/api-docs/**", "/swagger-ui/**", "/v3/api-docs/**").permitAll()
                // Allow authenticated users (ROLE_USER) to access dashboard endpoints
                // Tenant isolation is enforced at the controller level via AuthorizationService
                .requestMatchers("/api/v1/jobs/**").hasAnyAuthority("SCOPE_jobs:read", "SCOPE_jobs:write", "SCOPE_jobs:cancel", "SCOPE_jobs:retry", "ROLE_USER")
                .requestMatchers("/api/v1/schedules/**").hasAnyAuthority("SCOPE_schedules:read", "SCOPE_schedules:write", "ROLE_USER")
                .requestMatchers("/api/v1/webhook-endpoints/**").hasAnyAuthority("SCOPE_webhooks:read", "SCOPE_webhooks:write", "ROLE_USER")
                .requestMatchers("/api/v1/api-keys/**").hasAnyAuthority("SCOPE_api_keys:read", "SCOPE_api_keys:write", "ROLE_USER")
                .anyRequest().authenticated()
            )
            .addFilterBefore(tokenFilter, UsernamePasswordAuthenticationFilter.class)
            .addFilterBefore(apiKeyFilter, BasicTokenAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(Arrays.asList("http://localhost:3000", "http://localhost:3001"));
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList("*"));
        configuration.setAllowCredentials(true);
        
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public ApiKeyAuthenticationFilter apiKeyAuthenticationFilter(ApiKeyService apiKeyService) {
        return new ApiKeyAuthenticationFilter(apiKeyService);
    }

    @Bean
    public BasicTokenAuthenticationFilter basicTokenAuthenticationFilter(com.techtune.nexus.user.application.UserService userService) {
        return new BasicTokenAuthenticationFilter(userService);
    }
}
