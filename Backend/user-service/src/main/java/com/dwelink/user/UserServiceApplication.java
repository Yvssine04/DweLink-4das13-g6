package com.dwelink.user;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;

@EnableDiscoveryClient
@SpringBootApplication
@OpenAPIDefinition(
        info = @Info(title = "User Service API", version = "1.0.0",
                description = "Microservice de gestion des utilisateurs et de l'authentification"),
        servers = {
                @Server(url = "/", description = "Serveur courant"),
                @Server(url = "http://localhost:8088", description = "Gateway (8088)"),
                @Server(url = "http://localhost:8081", description = "User Microservice (8081)")
        })
public class UserServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(UserServiceApplication.class, args);
    }
}
