package tn.dwelink.inventoryservice.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.dwelink.inventoryservice.dto.LotResponse;
import tn.dwelink.inventoryservice.dto.StatutLotRequest;
import tn.dwelink.inventoryservice.service.LotService;
import org.springframework.security.access.prepost.PreAuthorize;

@RestController                 // cette classe répond à des requêtes HTTP en JSON
@RequestMapping("/api/lots")    // toutes ses routes commencent par /api/lots
@RequiredArgsConstructor        // Lombok crée le constructeur qui injecte lotService
@Tag(name = "Lots", description = "Statut des lots")
public class LotController {

    private final LotService lotService;

    // PATCH /api/lots/{id}/statut   corps : {"statut": "BLOQUE"}
    @Operation(summary = "Bloquer ou débloquer un lot (un lot périmé ne peut pas être réactivé)")
    @PatchMapping("/{id}/statut")
    @PreAuthorize("hasRole('PHARMACIEN')")
    public LotResponse changerStatut(@PathVariable String id,
                                     @Valid @RequestBody StatutLotRequest req) {
        return lotService.changerStatut(id, req.statut());
    }
}