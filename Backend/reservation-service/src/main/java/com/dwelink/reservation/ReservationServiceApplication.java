package com.dwelink.reservation;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableDiscoveryClient
@EnableScheduling
@OpenAPIDefinition(
        info = @Info(title = "Reservation Service API"),
        servers = {
                @Server(url = "/", description = "Serveur courant"),
                @Server(url = "http://localhost:8088", description = "Gateway (8088)"),
                @Server(url = "http://localhost:8085", description = "Reservation Microservice (8085)")
        })
public class ReservationServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(ReservationServiceApplication.class, args);
    }
}
