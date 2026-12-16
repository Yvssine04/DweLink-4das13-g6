package tn.dwelink.catalogservice;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableDiscoveryClient
@OpenAPIDefinition(
		info = @Info(
				title       = "Catalog Service API",
				version     = "1.0",
				description = "Microservice de gestion du catalogue des médicaments – sécurisé par Keycloak (realm dwelink). Les lectures sont publiques, les écritures nécessitent le rôle ADMIN."
		),
		servers = {
				@Server(url = "/", description = "Serveur courant"),
				@Server(
						url = "http://localhost:5000",
						description = "Gateway (5000)"
				),
				@Server(
						url = "http://localhost:8083",
						description = "Catalog Microservice (8083)"
				)
		}
)
@SecurityScheme(
		name        = "Bearer Token",
		type        = SecuritySchemeType.HTTP,
		scheme      = "bearer",
		bearerFormat = "JWT",
		description = "Colle le access_token Keycloak (sans le préfixe 'Bearer')"
)
@EnableFeignClients
public class CatalogServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(CatalogServiceApplication.class, args);
	}

}
