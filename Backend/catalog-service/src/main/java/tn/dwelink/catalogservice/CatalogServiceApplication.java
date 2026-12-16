package tn.dwelink.catalogservice;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableDiscoveryClient
@OpenAPIDefinition(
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
@EnableFeignClients
public class CatalogServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(CatalogServiceApplication.class, args);
	}

}
