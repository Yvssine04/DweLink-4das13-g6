package com.dwelink.reservation.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "inventory-service")
public interface StockClient {

    @PostMapping("/api/stock/reservations")
    ReservationStockResponse reserver(@RequestBody ReservationStockRequest request);
}
