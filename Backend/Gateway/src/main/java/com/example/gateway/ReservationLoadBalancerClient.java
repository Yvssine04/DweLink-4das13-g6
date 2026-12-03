package com.example.gateway;

import org.springframework.cloud.loadbalancer.annotation.LoadBalancerClient;
import org.springframework.context.annotation.Configuration;

// Active le Load Balancer Random uniquement pour reservation-service.
// ReservationLoadBalancerConfig n'a volontairement PAS @Configuration : sinon Spring la
// chargerait dans le contexte principal et le Random s'appliquerait a TOUS les services.
// Sans l'annotation, elle n'est utilisee que pour le client "reservation-service" declare ici.
@Configuration
@LoadBalancerClient(name = "reservation-service", configuration = ReservationLoadBalancerConfig.class)
public class ReservationLoadBalancerClient {
}
