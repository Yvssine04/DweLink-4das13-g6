package tn.dwelink.inventoryservice.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import  org.springframework.web.bind.annotation.RequestParam;
import tn.dwelink.inventoryservice.dto.DisponibiliteResponse;
import tn.dwelink.inventoryservice.dto.ReservationStockRequest;
import tn.dwelink.inventoryservice.dto.ReservationStockResponse;
import tn.dwelink.inventoryservice.service.ReservationStockService;
import tn.dwelink.inventoryservice.service.DisponibiliteService;

import java.util.List;

// Routes appelées par les autres services (réservation) et, en partie O, par tout le monde (disponibilité)
@RestController
@RequiredArgsConstructor
public class StockPublicController {

    private final ReservationStockService reservationStockService;
    private final DisponibiliteService disponibiliteService;





    // GET /api/disponibilite?medicamentId=500&lat=36.8065&lng=10.1815&rayonKm=5
    @GetMapping("/api/disponibilite")
    public List<DisponibiliteResponse> disponibilite(@RequestParam Long medicamentId,
                                                     @RequestParam double lat,
                                                     @RequestParam double lng,
                                                     @RequestParam(defaultValue = "5") double rayonKm) {
        return disponibiliteService.rechercher(medicamentId, lat, lng, rayonKm);
    }
    @PostMapping("/api/stock/reservations")
    @ResponseStatus(HttpStatus.CREATED)   // 201 au lieu de 200 : on a créé quelque chose
    public ReservationStockResponse reserver(@Valid @RequestBody ReservationStockRequest req) {
        return reservationStockService.reserver(req);
    }

}