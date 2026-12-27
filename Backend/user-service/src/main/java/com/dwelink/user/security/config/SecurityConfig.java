package com.dwelink.user.security.config;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;

/**
 * user-service est un Resource Server : il valide les tokens JWT émis par Keycloak (realm dwelink).
 * Les rôles du client Keycloak "user-service" (resource_access.user-service.roles)
 * deviennent des autorités ROLE_xxx, utilisées par @PreAuthorize("hasRole('xxx')") et hasRole(...).
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private static final String CLIENT_KEYCLOAK = "user-service";

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                // Public endpoints
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/swagger-ui/**", "/v3/api-docs/**", "/swagger-ui.html").permitAll()
                .requestMatchers("/actuator/**").permitAll()
                // Authenticated user profile endpoints (MUST be before /api/utilisateurs/*)
                .requestMatchers("/api/utilisateurs/moi").authenticated()
                // Admin endpoints (GET /api/utilisateurs MUST be before /api/utilisateurs/*)
                .requestMatchers(HttpMethod.GET, "/api/utilisateurs").hasRole("ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/demandes-pharmacien").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/api/demandes-pharmacien/*/decision").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/api/utilisateurs/*/statut").hasRole("ADMIN")
                // Internal endpoints for inter-service communication (Feign without token)
                .requestMatchers(HttpMethod.GET, "/api/utilisateurs/*", "/api/utilisateurs/*/contact").permitAll()
                // Authenticated user endpoints
                .requestMatchers("/api/demandes-pharmacien/**").authenticated()
                .anyRequest().authenticated()
            )
            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())));

        return http.build();
    }

    private JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(SecurityConfig::rolesClient);
        return converter;
    }

    /** resource_access.user-service.roles = ["PATIENT"] -> [ROLE_PATIENT]. */
    private static Collection<GrantedAuthority> rolesClient(Jwt jwt) {
        Map<String, Object> resourceAccess = jwt.getClaimAsMap("resource_access");
        if (resourceAccess == null || !(resourceAccess.get(CLIENT_KEYCLOAK) instanceof Map<?, ?> client)) {
            return List.of();
        }
        if (!(client.get("roles") instanceof Collection<?> roles)) {
            return List.of();
        }
        return roles.stream()
                .<GrantedAuthority>map(role -> new SimpleGrantedAuthority("ROLE_" + role))
                .toList();
    }
}
