package com.example.gateway;

import org.springframework.cloud.loadbalancer.annotation.LoadBalancerClient;
import org.springframework.context.annotation.Configuration;

@Configuration
@LoadBalancerClient(name = "catalog-service", configuration = CatalogLoadBalancerConfig.class)
public class CatalogLoadBalancerClient {
}

