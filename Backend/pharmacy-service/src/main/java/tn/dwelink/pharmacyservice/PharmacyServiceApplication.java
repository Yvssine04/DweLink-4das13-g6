package tn.dwelink.pharmacyservice;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableDiscoveryClient
@EnableFeignClients
@SecurityScheme(name = "keycloak", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT",
		description = "Token Keycloak (realm dwelink, client gateway)")
@OpenAPIDefinition(
		security = @SecurityRequirement(name = "keycloak"),
		info = @Info(title = "Pharmacy Service API", version = "1.0.0",
				description = "Gestion des pharmacies, horaires, gardes et membres"),
		servers = {
				@Server(url = "/", description = "Serveur courant"),
				@Server(url = "http://localhost:5000", description = "Gateway (5000)"),
				@Server(url = "http://localhost:8082", description = "Pharmacy Microservice (8082)")
		})
public class PharmacyServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(PharmacyServiceApplication.class, args);
	}

}
