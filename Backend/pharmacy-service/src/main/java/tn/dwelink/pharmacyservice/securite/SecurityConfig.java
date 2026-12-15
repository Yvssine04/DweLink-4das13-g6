package tn.dwelink.pharmacyservice.securite;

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
 * pharmacy-service est un Resource Server : il valide les tokens JWT émis par Keycloak (realm dwelink).
 * Les rôles du client Keycloak "pharmacy-service" (resource_access.pharmacy-service.roles)
 * deviennent des autorités ROLE_xxx, utilisées par @PreAuthorize("hasRole('xxx')").
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    /** Client Keycloak qui porte les rôles ADMIN et PHARMACIEN. */
    private static final String CLIENT_KEYCLOAK = "pharmacy-service";

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // Consultations liées à un utilisateur ou à un rôle : token obligatoire
                        .requestMatchers(HttpMethod.GET, "/api/pharmacies/mes-pharmacies", "/api/pharmacies/admin",
                                "/api/pharmacies/en-attente", "/api/pharmacies/statistiques", "/api/pharmacies/*/membres").authenticated()
                        // Autres consultations des pharmacies : publiques
                        .requestMatchers(HttpMethod.GET, "/api/pharmacies/**").permitAll()
                        // Supervision et documentation
                        .requestMatchers("/actuator/**", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        // Tout le reste : token Keycloak obligatoire
                        .anyRequest().authenticated())
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())));
        return http.build();
    }

    private JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(SecurityConfig::rolesClient);
        return converter;
    }

    /** resource_access.pharmacy-service.roles = ["PHARMACIEN"] → [ROLE_PHARMACIEN]. */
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
