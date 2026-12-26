package com.example.gateway;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsConfigurationSource;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;

import java.util.List;

/**
 * La Gateway (Spring Cloud Gateway, WebFlux) est un Resource Server : toute requête vers un
 * microservice doit porter un token Keycloak valide (realm dwelink), sauf les routes publiques ci-dessous.
 * Le header Authorization est transmis tel quel au microservice, qui vérifie les rôles.
 */
@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

    @Bean
    public SecurityWebFilterChain securityWebFilterChain(ServerHttpSecurity http) {
        return http
                .csrf(ServerHttpSecurity.CsrfSpec::disable)
                // Autorise le frontend Angular (voir corsConfigurationSource)
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .authorizeExchange(exchange -> exchange
                        // Requêtes préliminaires (préflight) du navigateur : envoyées sans token
                        .pathMatchers(HttpMethod.OPTIONS).permitAll()
                        // Eureka et supervision
                        .pathMatchers("/eureka/**", "/actuator/**").permitAll()
                        // Documentation Swagger de la Gateway et des microservices (/pharmacy/v3/api-docs, ...)
                        .pathMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**",
                                "/*/v3/api-docs/**", "/webjars/**").permitAll()
                        // Routes publiques de user-service : inscription et connexion
                        .pathMatchers("/api/auth/**").permitAll()
                        // Images des médicaments : publiques (servies par catalog-service via /images/**)
                        .pathMatchers(HttpMethod.GET, "/images/**").permitAll()
                        // Lecture publique du catalogue
                        .pathMatchers(HttpMethod.GET, "/api/medicaments/**").permitAll()
                        .pathMatchers(HttpMethod.GET, "/api/principes-actifs/**").permitAll()
                        // Coordonnées d'un utilisateur : API interne, appelée seulement entre microservices.
                        // Un pharmacien les lit par /api/reservations/{id}/patient, qui vérifie sa pharmacie.
                        .pathMatchers("/api/utilisateurs/*/contact").denyAll()
                        // Tout le reste : token Keycloak obligatoire
                        .anyExchange().authenticated())
                .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()))
                .build();
    }

    /** CORS : seul le frontend Angular (http://localhost:4200) peut appeler la Gateway depuis un navigateur. */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of("http://localhost:4200"));
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        // X-User-Id : en-tête attendu par reservation-service (les autres services lisent X-Utilisateur-Id)
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Utilisateur-Id", "X-User-Id"));
        cors.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cors);
        return source;
    }
}
