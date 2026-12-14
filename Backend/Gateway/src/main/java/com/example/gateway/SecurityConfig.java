package com.example.gateway;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.web.server.SecurityWebFilterChain;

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
                .authorizeExchange(exchange -> exchange
                        // Eureka et supervision
                        .pathMatchers("/eureka/**", "/actuator/**").permitAll()
                        // Documentation Swagger de la Gateway et des microservices (/pharmacy/v3/api-docs, ...)
                        .pathMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**",
                                "/*/v3/api-docs/**", "/webjars/**").permitAll()
                        // Routes publiques de user-service : inscription et connexion
                        .pathMatchers("/api/auth/**").permitAll()
                        // Tout le reste : token Keycloak obligatoire
                        .anyExchange().authenticated())
                .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()))
                .build();
    }
}
