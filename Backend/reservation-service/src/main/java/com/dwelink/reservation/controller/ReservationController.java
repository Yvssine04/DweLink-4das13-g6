package com.dwelink.reservation.controller;

import com.dwelink.reservation.client.ContactPatientResponse;
import com.dwelink.reservation.dto.request.CreerReservationRequest;
import com.dwelink.reservation.dto.request.RefuserReservationRequest;
import com.dwelink.reservation.dto.request.TerminerReservationRequest;
import com.dwelink.reservation.dto.response.HistoriqueStatutResponse;
import com.dwelink.reservation.dto.response.ReservationResponse;
import com.dwelink.reservation.enums.StatutReservation;
import com.dwelink.reservation.securite.UtilisateurCourant;
import com.dwelink.reservation.service.ReservationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/reservations")
@Tag(name = "Reservations", description = "Gestion des réservations. L'utilisateur est lu dans le token (claim utilisateurId).")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService reservationService;
    private final UtilisateurCourant utilisateurCourant;

    @Operation(summary = "Creer une reservation de medicaments")
    @ApiResponse(responseCode = "201", description = "Reservation creee")
    @ApiResponse(responseCode = "400", description = "Donnees invalides")
    @ApiResponse(responseCode = "403", description = "Role PATIENT requis")
    @ApiResponse(responseCode = "404", description = "Pharmacie ou medicament introuvable")
    @ApiResponse(responseCode = "409", description = "Limite de reservations actives atteinte")
    @ApiResponse(responseCode = "503", description = "Service externe indisponible")
    @PostMapping
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ReservationResponse> creer(
            @Valid @RequestBody CreerReservationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(reservationService.creer(utilisateurCourant.id(), request));
    }

    @Operation(summary = "Lister mes reservations")
    @ApiResponse(responseCode = "200", description = "Liste des reservations du patient")
    @ApiResponse(responseCode = "400", description = "Statut invalide")
    @ApiResponse(responseCode = "403", description = "Role PATIENT requis")
    @GetMapping("/mes-reservations")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<List<ReservationResponse>> mesReservations(
            @RequestParam(required = false) StatutReservation statut) {
        return ResponseEntity.ok(reservationService.mesReservations(utilisateurCourant.id(), statut));
    }

    @Operation(summary = "Lister les reservations d'une pharmacie")
    @ApiResponse(responseCode = "200", description = "Liste des reservations de la pharmacie")
    @ApiResponse(responseCode = "400", description = "Parametre manquant ou invalide")
    @ApiResponse(responseCode = "403", description = "Acces interdit")
    @GetMapping
    @PreAuthorize("hasRole('PHARMACIEN')")
    public ResponseEntity<List<ReservationResponse>> reservationsPharmacie(
            @RequestParam Long pharmacieId,
            @RequestParam(required = false) StatutReservation statut) {
        return ResponseEntity.ok(reservationService.reservationsPharmacie(utilisateurCourant.id(), pharmacieId, statut));
    }

    @Operation(summary = "Consulter une reservation par ID")
    @ApiResponse(responseCode = "200", description = "Reservation trouvee")
    @ApiResponse(responseCode = "403", description = "Acces interdit")
    @ApiResponse(responseCode = "404", description = "Reservation introuvable")
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('PATIENT','PHARMACIEN')")
    public ResponseEntity<ReservationResponse> trouver(
            @PathVariable Long id) {
        return ResponseEntity.ok(reservationService.trouver(
                id, utilisateurCourant.id(), utilisateurCourant.aRole("PATIENT"), utilisateurCourant.aRole("PHARMACIEN")));
    }

    @Operation(summary = "Consulter les coordonnees du patient d'une reservation")
    @ApiResponse(responseCode = "200", description = "Nom, email, telephone et adresse du patient")
    @ApiResponse(responseCode = "403", description = "Acces interdit")
    @ApiResponse(responseCode = "404", description = "Reservation ou patient introuvable")
    @ApiResponse(responseCode = "503", description = "Service externe indisponible")
    @GetMapping("/{id}/patient")
    @PreAuthorize("hasRole('PHARMACIEN')")
    public ResponseEntity<ContactPatientResponse> contactPatient(
            @PathVariable Long id) {
        return ResponseEntity.ok(reservationService.contactPatient(id, utilisateurCourant.id()));
    }

    @Operation(summary = "Confirmer une reservation en attente")
    @ApiResponse(responseCode = "200", description = "Reservation confirmee")
    @ApiResponse(responseCode = "403", description = "Acces interdit")
    @ApiResponse(responseCode = "404", description = "Reservation introuvable")
    @ApiResponse(responseCode = "409", description = "Statut invalide ou delai depasse")
    @PatchMapping("/{id}/confirmer")
    @PreAuthorize("hasRole('PHARMACIEN')")
    public ResponseEntity<ReservationResponse> confirmer(
            @PathVariable Long id) {
        return ResponseEntity.ok(reservationService.confirmer(id, utilisateurCourant.id()));
    }

    @Operation(summary = "Refuser une reservation en attente")
    @ApiResponse(responseCode = "200", description = "Reservation refusee")
    @ApiResponse(responseCode = "400", description = "Motif manquant ou donnees invalides")
    @ApiResponse(responseCode = "403", description = "Acces interdit")
    @ApiResponse(responseCode = "404", description = "Reservation introuvable")
    @ApiResponse(responseCode = "409", description = "Statut invalide ou delai depasse")
    @PatchMapping("/{id}/refuser")
    @PreAuthorize("hasRole('PHARMACIEN')")
    public ResponseEntity<ReservationResponse> refuser(
            @PathVariable Long id,
            @Valid @RequestBody RefuserReservationRequest request) {
        return ResponseEntity.ok(reservationService.refuser(id, utilisateurCourant.id(), request.motif()));
    }

    @Operation(summary = "Annuler une reservation par le patient")
    @ApiResponse(responseCode = "200", description = "Reservation annulee")
    @ApiResponse(responseCode = "403", description = "Acces interdit")
    @ApiResponse(responseCode = "404", description = "Reservation introuvable")
    @ApiResponse(responseCode = "409", description = "Reservation deja cloturee")
    @PatchMapping("/{id}/annuler")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ReservationResponse> annuler(
            @PathVariable Long id) {
        return ResponseEntity.ok(reservationService.annuler(id, utilisateurCourant.id()));
    }

    @Operation(summary = "Terminer une reservation apres validation du code de retrait")
    @ApiResponse(responseCode = "200", description = "Reservation terminee")
    @ApiResponse(responseCode = "400", description = "Code de retrait incorrect ou invalide")
    @ApiResponse(responseCode = "403", description = "Acces interdit")
    @ApiResponse(responseCode = "404", description = "Reservation introuvable")
    @ApiResponse(responseCode = "409", description = "Statut invalide ou delai de retrait depasse")
    @PatchMapping("/{id}/terminer")
    @PreAuthorize("hasRole('PHARMACIEN')")
    public ResponseEntity<ReservationResponse> terminer(
            @PathVariable Long id,
            @Valid @RequestBody TerminerReservationRequest request) {
        return ResponseEntity.ok(reservationService.terminer(id, utilisateurCourant.id(), request.codeRetrait()));
    }

    @Operation(summary = "Consulter l'historique des statuts d'une reservation")
    @ApiResponse(responseCode = "200", description = "Historique de la reservation")
    @ApiResponse(responseCode = "403", description = "Acces interdit")
    @ApiResponse(responseCode = "404", description = "Reservation introuvable")
    @GetMapping("/{id}/historique")
    @PreAuthorize("hasAnyRole('PATIENT','PHARMACIEN')")
    public ResponseEntity<List<HistoriqueStatutResponse>> historique(
            @PathVariable Long id) {
        return ResponseEntity.ok(reservationService.historique(
                id, utilisateurCourant.id(), utilisateurCourant.aRole("PATIENT"), utilisateurCourant.aRole("PHARMACIEN")));
    }
}
