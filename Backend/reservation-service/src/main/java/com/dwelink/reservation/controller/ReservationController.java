package com.dwelink.reservation.controller;

import com.dwelink.reservation.dto.request.CreerReservationRequest;
import com.dwelink.reservation.dto.request.RefuserReservationRequest;
import com.dwelink.reservation.dto.request.TerminerReservationRequest;
import com.dwelink.reservation.dto.response.HistoriqueStatutResponse;
import com.dwelink.reservation.dto.response.ReservationResponse;
import com.dwelink.reservation.enums.StatutReservation;
import com.dwelink.reservation.service.ReservationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/reservations")
@Tag(name = "Reservations", description = "Gestion des réservations")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService reservationService;

    @Operation(summary = "Creer une reservation de medicaments")
    @ApiResponse(responseCode = "201", description = "Reservation creee")
    @ApiResponse(responseCode = "400", description = "Donnees invalides")
    @ApiResponse(responseCode = "404", description = "Pharmacie ou medicament introuvable")
    @ApiResponse(responseCode = "409", description = "Limite de reservations actives atteinte")
    @ApiResponse(responseCode = "503", description = "Service externe indisponible")
    @PostMapping
    public ResponseEntity<ReservationResponse> creer(
            // TODO: replace with Keycloak JWT later
            @RequestHeader("X-User-Id") Long userId,
            @Valid @RequestBody CreerReservationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(reservationService.creer(userId, request));
    }

    @Operation(summary = "Lister mes reservations")
    @ApiResponse(responseCode = "200", description = "Liste des reservations du patient")
    @ApiResponse(responseCode = "400", description = "En-tete ou statut invalide")
    @GetMapping("/mes-reservations")
    public ResponseEntity<List<ReservationResponse>> mesReservations(
            // TODO: replace with Keycloak JWT later
            @RequestHeader("X-User-Id") Long userId,
            @RequestParam(required = false) StatutReservation statut) {
        return ResponseEntity.ok(reservationService.mesReservations(userId, statut));
    }

    @Operation(summary = "Lister les reservations d'une pharmacie")
    @ApiResponse(responseCode = "200", description = "Liste des reservations de la pharmacie")
    @ApiResponse(responseCode = "400", description = "Parametre ou en-tete manquant ou invalide")
    @ApiResponse(responseCode = "403", description = "Acces interdit")
    @GetMapping
    public ResponseEntity<List<ReservationResponse>> reservationsPharmacie(
            // TODO: replace with Keycloak JWT later
            @RequestHeader("X-User-Id") Long userId,
            @RequestParam Long pharmacieId,
            @RequestParam(required = false) StatutReservation statut) {
        return ResponseEntity.ok(reservationService.reservationsPharmacie(userId, pharmacieId, statut));
    }

    @Operation(summary = "Consulter une reservation par ID")
    @ApiResponse(responseCode = "200", description = "Reservation trouvee")
    @ApiResponse(responseCode = "403", description = "Acces interdit")
    @ApiResponse(responseCode = "404", description = "Reservation introuvable")
    @GetMapping("/{id}")
    public ResponseEntity<ReservationResponse> trouver(
            @PathVariable Long id,
            // TODO: replace with Keycloak JWT later
            @RequestHeader("X-User-Id") Long userId) {
        return ResponseEntity.ok(reservationService.trouverPourPatient(id, userId));
    }

    @Operation(summary = "Confirmer une reservation en attente")
    @ApiResponse(responseCode = "200", description = "Reservation confirmee")
    @ApiResponse(responseCode = "404", description = "Reservation introuvable")
    @ApiResponse(responseCode = "409", description = "Statut invalide ou delai depasse")
    @PatchMapping("/{id}/confirmer")
    public ResponseEntity<ReservationResponse> confirmer(
            @PathVariable Long id,
            // TODO: replace with Keycloak JWT later
            @RequestHeader("X-User-Id") Long userId) {
        return ResponseEntity.ok(reservationService.confirmer(id, userId));
    }

    @Operation(summary = "Refuser une reservation en attente")
    @ApiResponse(responseCode = "200", description = "Reservation refusee")
    @ApiResponse(responseCode = "400", description = "Motif manquant ou donnees invalides")
    @ApiResponse(responseCode = "404", description = "Reservation introuvable")
    @ApiResponse(responseCode = "409", description = "Statut invalide ou delai depasse")
    @PatchMapping("/{id}/refuser")
    public ResponseEntity<ReservationResponse> refuser(
            @PathVariable Long id,
            // TODO: replace with Keycloak JWT later
            @RequestHeader("X-User-Id") Long userId,
            @Valid @RequestBody RefuserReservationRequest request) {
        return ResponseEntity.ok(reservationService.refuser(id, userId, request.motif()));
    }

    @Operation(summary = "Annuler une reservation par le patient")
    @ApiResponse(responseCode = "200", description = "Reservation annulee")
    @ApiResponse(responseCode = "403", description = "Acces interdit")
    @ApiResponse(responseCode = "404", description = "Reservation introuvable")
    @ApiResponse(responseCode = "409", description = "Reservation deja cloturee")
    @PatchMapping("/{id}/annuler")
    public ResponseEntity<ReservationResponse> annuler(
            @PathVariable Long id,
            // TODO: replace with Keycloak JWT later
            @RequestHeader("X-User-Id") Long userId) {
        return ResponseEntity.ok(reservationService.annuler(id, userId));
    }

    @Operation(summary = "Terminer une reservation apres validation du code de retrait")
    @ApiResponse(responseCode = "200", description = "Reservation terminee")
    @ApiResponse(responseCode = "400", description = "Code de retrait incorrect ou invalide")
    @ApiResponse(responseCode = "404", description = "Reservation introuvable")
    @ApiResponse(responseCode = "409", description = "Statut invalide ou delai de retrait depasse")
    @PatchMapping("/{id}/terminer")
    public ResponseEntity<ReservationResponse> terminer(
            @PathVariable Long id,
            // TODO: replace with Keycloak JWT later
            @RequestHeader("X-User-Id") Long userId,
            @Valid @RequestBody TerminerReservationRequest request) {
        return ResponseEntity.ok(reservationService.terminer(id, userId, request.codeRetrait()));
    }

    @Operation(summary = "Consulter l'historique des statuts d'une reservation")
    @ApiResponse(responseCode = "200", description = "Historique de la reservation")
    @ApiResponse(responseCode = "403", description = "Acces interdit")
    @ApiResponse(responseCode = "404", description = "Reservation introuvable")
    @GetMapping("/{id}/historique")
    public ResponseEntity<List<HistoriqueStatutResponse>> historique(
            @PathVariable Long id,
            // TODO: replace with Keycloak JWT later
            @RequestHeader("X-User-Id") Long userId) {
        return ResponseEntity.ok(reservationService.historique(id, userId));
    }
}
