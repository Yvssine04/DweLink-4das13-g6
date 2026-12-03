package com.example.gateway;

import org.springframework.cloud.loadbalancer.annotation.LoadBalancerClient;
import org.springframework.context.annotation.Configuration;

@Configuration
@LoadBalancerClient(
    name = "donation-service",
    configuration = DonationLoadBalancerConfig.class
)
public class DonationLoadBalancerClient {
}