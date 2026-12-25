package tn.dwelink.inventoryservice.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.dwelink.inventoryservice.dto.DisponibiliteResponse;
import tn.dwelink.inventoryservice.dto.ReservationStockRequest;
import tn.dwelink.inventoryservice.dto.ReservationStockResponse;
import tn.dwelink.inventoryservice.service.DisponibiliteService;
import tn.dwelink.inventoryservice.service.ReservationStockService;
import tn.dwelink.inventoryservice.dto.MouvementResponse;


// Routes appelées par tout le monde (disponibilité) et par les autres services (réservation)
@RestController
@RequiredArgsConstructor
@Tag(name = "Disponibilité et réservations", description = "Routes publiques et internes")
public class StockPublicController {

    private final ReservationStockService reservationStockService;
    private final DisponibiliteService disponibiliteService;

    // GET /api/disponibilite?medicamentId=500&lat=36.8065&lng=10.1815&rayonKm=5
    @Operation(summary = "Pharmacies proches qui ont le médicament, de la plus proche à la plus lointaine")
    @GetMapping("/api/disponibilite")
    public List<DisponibiliteResponse> disponibilite(@RequestParam Long medicamentId,
                                                     @RequestParam double lat,
                                                     @RequestParam double lng,
                                                     @RequestParam(defaultValue = "5") double rayonKm) {
        return disponibiliteService.rechercher(medicamentId, lat, lng, rayonKm);
    }

    @Operation(summary = "Mettre des boîtes de côté, tout ou rien (appel de reservation-service)")
    @PostMapping("/api/stock/reservations")
    @ResponseStatus(HttpStatus.CREATED)   // 201 au lieu de 200 : on a créé quelque chose
    public ReservationStockResponse reserver(@Valid @RequestBody ReservationStockRequest req) {
        return reservationStockService.reserver(req);
    }

    @Operation(summary = "Rendre au stock les boîtes d'une réservation refusée, annulée ou expirée (appel de reservation-service)")
    @PreAuthorize("hasAnyRole('PHARMACIEN','ADMIN')")   // normalement via RabbitMQ ; route gardée pour les tests
    @PostMapping("/api/stock/reservations/{reservationId}/liberation")
    public List<MouvementResponse> liberer(@PathVariable Long reservationId) {
        return reservationStockService.liberer(reservationId);
    }

    @Operation(summary = "Sortir du stock les boîtes d'une réservation terminée (appel de reservation-service)")
    @PreAuthorize("hasAnyRole('PHARMACIEN','ADMIN')")
    @PostMapping("/api/stock/reservations/{reservationId}/retrait")
    public List<MouvementResponse> retirer(@PathVariable Long reservationId) {
        return reservationStockService.retirer(reservationId);
    }
}