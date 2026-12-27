package tn.dwelink.donationservice;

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
        info = @Info(title = "Donation Service API", version = "1.0.0",
                description = "Microservice de gestion des dons solidaires"),
        servers = {
                @Server(url = "/", description = "Serveur courant"),
                @Server(url = "http://localhost:5000", description = "Gateway (5000)"),
                @Server(url = "http://localhost:8086", description = "Donation Microservice (8086)")
        })
public class DonationServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(DonationServiceApplication.class, args);
    }

}
