package tn.dwelink.inventoryservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;
import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.servers.Server;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;

@SpringBootApplication
@EnableFeignClients
@OpenAPIDefinition(
        security = @SecurityRequirement(name = "keycloak"),
		info = @Info(title = "Inventory Service API", version = "1.0.0",
				description = "Stock, lots, mouvements, réservations et disponibilité"),
		servers = {
				@Server(url = "/", description = "Serveur courant"),
				@Server(url = "http://localhost:5000", description = "Gateway (5000)"),
				@Server(url = "http://localhost:8084", description = "Inventory Microservice (8084)")
		})
@SecurityScheme(name = "keycloak", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT",
        description = "Token Keycloak (realm dwelink, client gateway)")
public class InventoryServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(InventoryServiceApplication.class, args);
	}




}
