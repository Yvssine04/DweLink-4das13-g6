package com.example.gateway;

import org.springframework.cloud.loadbalancer.annotation.LoadBalancerClient;
import org.springframework.context.annotation.Configuration;

// Active le Load Balancer Random uniquement pour notification-service.
// NotificationLoadBalancerConfig n'a volontairement PAS @Configuration : sinon Spring la
// chargerait dans le contexte principal et le Random s'appliquerait a TOUS les services.
// Sans l'annotation, elle n'est utilisee que pour le client "notification-service" declare ici.
@Configuration
@LoadBalancerClient(name = "notification-service", configuration = NotificationLoadBalancerConfig.class)
public class NotificationLoadBalancerClient {
}
