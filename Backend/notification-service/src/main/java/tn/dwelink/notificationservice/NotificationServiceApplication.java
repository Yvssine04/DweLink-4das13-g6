package tn.dwelink.notificationservice;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableDiscoveryClient
@EnableFeignClients
@OpenAPIDefinition(
		info = @Info(title = "Notification Service API", version = "1.0.0",
				description = "Microservice de gestion des notifications et des préférences"),
		servers = {
				@Server(url = "/", description = "Serveur courant"),
				@Server(url = "http://localhost:5000", description = "Gateway (5000)"),
				@Server(url = "http://localhost:8087", description = "Notification Microservice (8087)")
		})
public class NotificationServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(NotificationServiceApplication.class, args);
	}

}
