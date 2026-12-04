package tn.dwelink.catalogservice;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;

@SpringBootApplication
@EnableDiscoveryClient
@OpenAPIDefinition(
		servers = {
				@Server(url = "/", description = "Serveur courant"),
				@Server(
						url = "http://localhost:8088",
						description = "Gateway (8088)"
				),
				@Server(
						url = "http://localhost:8083",
						description = "Catalog Microservice (8083)"
				)
		}
)
public class CatalogServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(CatalogServiceApplication.class, args);
	}

}
