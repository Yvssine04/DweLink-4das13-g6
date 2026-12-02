package tn.dwelink.inventoryservice.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tn.dwelink.inventoryservice.dto.ReservationStockRequest;
import tn.dwelink.inventoryservice.dto.ReservationStockResponse;
import tn.dwelink.inventoryservice.service.ReservationStockService;

// Routes appelées par les autres services (réservation) et, en partie O, par tout le monde (disponibilité)
@RestController
@RequiredArgsConstructor
public class StockPublicController {

    private final ReservationStockService reservationStockService;

    @PostMapping("/api/stock/reservations")
    @ResponseStatus(HttpStatus.CREATED)   // 201 au lieu de 200 : on a créé quelque chose
    public ReservationStockResponse reserver(@Valid @RequestBody ReservationStockRequest req) {
        return reservationStockService.reserver(req);
    }
}