package com.example.gateway;

import org.springframework.cloud.loadbalancer.annotation.LoadBalancerClient;
import org.springframework.context.annotation.Configuration;

// Active le Load Balancer Random uniquement pour USER-SERVICE.
// UserLoadBalancerConfig n'a volontairement PAS @Configuration : sinon Spring la
// chargerait dans le contexte principal et le Random s'appliquerait a TOUS les services.
// Le name doit correspondre a l'id utilise dans lb://USER-SERVICE.
@Configuration
@LoadBalancerClient(name = "USER-SERVICE", configuration = UserLoadBalancerConfig.class)
public class UserLoadBalancerClient {
}