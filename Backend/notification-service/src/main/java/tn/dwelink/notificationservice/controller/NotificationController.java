package tn.dwelink.notificationservice.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tn.dwelink.notificationservice.dto.NombreNonLuesResponse;
import tn.dwelink.notificationservice.dto.NotificationRequest;
import tn.dwelink.notificationservice.dto.NotificationResponse;
import tn.dwelink.notificationservice.dto.PreferenceRequest;
import tn.dwelink.notificationservice.dto.PreferenceResponse;
import tn.dwelink.notificationservice.dto.StatistiquesNotificationsResponse;
import tn.dwelink.notificationservice.securite.UtilisateurCourant;
import tn.dwelink.notificationservice.service.NotificationService;
import tn.dwelink.notificationservice.service.PreferenceNotificationService;
import tn.dwelink.notificationservice.service.StatistiqueService;

@RestController
@RequestMapping("/api/notifications")
@Tag(name = "Notifications", description = "Notifications et préférences de l'utilisateur du token")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;
    private final PreferenceNotificationService preferenceService;
    private final StatistiqueService statistiqueService;
    private final UtilisateurCourant utilisateurCourant;

    @Operation(summary = "Envoyer une notification à un utilisateur (administrateur uniquement)")
    @ApiResponse(responseCode = "201", description = "Notification créée")
    @ApiResponse(responseCode = "400", description = "Données invalides")
    @ApiResponse(responseCode = "403", description = "Rôle ADMIN requis")
    @ApiResponse(responseCode = "404", description = "Destinataire introuvable")
    @ApiResponse(responseCode = "503", description = "Service Utilisateurs indisponible")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public NotificationResponse creer(@Valid @RequestBody NotificationRequest req) {
        return notificationService.creer(req);
    }

    @Operation(summary = "Lister mes notifications (toutes, lues ou non lues)")
    @ApiResponse(responseCode = "200", description = "Mes notifications, de la plus récente à la plus ancienne")
    @ApiResponse(responseCode = "403", description = "Token sans claim utilisateurId")
    @GetMapping
    public List<NotificationResponse> mesNotifications(@RequestParam(required = false) Boolean lue) {
        return notificationService.mesNotifications(utilisateurCourant.id(), lue);
    }

    @Operation(summary = "Statistiques de toutes les notifications (administrateur uniquement)")
    @ApiResponse(responseCode = "200", description = "Total, non lues, par type, par statut d'envoi, 7 derniers jours")
    @ApiResponse(responseCode = "403", description = "Rôle ADMIN requis")
    @GetMapping("/statistiques")
    @PreAuthorize("hasRole('ADMIN')")
    public StatistiquesNotificationsResponse statistiques() {
        return statistiqueService.calculer();
    }

    @Operation(summary = "Compter mes notifications non lues")
    @ApiResponse(responseCode = "200", description = "Nombre de notifications non lues")
    @ApiResponse(responseCode = "403", description = "Token sans claim utilisateurId")
    @GetMapping("/non-lues/nombre")
    public NombreNonLuesResponse nombreNonLues() {
        return new NombreNonLuesResponse(notificationService.nombreNonLues(utilisateurCourant.id()));
    }

    @Operation(summary = "Marquer toutes mes notifications comme lues")
    @ApiResponse(responseCode = "204", description = "Notifications marquées comme lues")
    @ApiResponse(responseCode = "403", description = "Token sans claim utilisateurId")
    @PutMapping("/tout-lu")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void toutMarquerCommeLu() {
        notificationService.toutMarquerCommeLu(utilisateurCourant.id());
    }

    @Operation(summary = "Consulter mes préférences")
    @ApiResponse(responseCode = "200", description = "Préférences enregistrées, ou valeurs par défaut")
    @ApiResponse(responseCode = "403", description = "Token sans claim utilisateurId")
    @GetMapping("/preferences")
    public PreferenceResponse mesPreferences() {
        return preferenceService.consulter(utilisateurCourant.id());
    }

    @Operation(summary = "Modifier mes préférences")
    @ApiResponse(responseCode = "200", description = "Préférences enregistrées")
    @ApiResponse(responseCode = "400", description = "Données invalides")
    @ApiResponse(responseCode = "403", description = "Token sans claim utilisateurId")
    @PutMapping("/preferences")
    public PreferenceResponse modifierPreferences(@Valid @RequestBody PreferenceRequest req) {
        return preferenceService.modifier(utilisateurCourant.id(), req);
    }

    @Operation(summary = "Marquer une de mes notifications comme lue")
    @ApiResponse(responseCode = "200", description = "Notification lue")
    @ApiResponse(responseCode = "403", description = "La notification appartient à un autre utilisateur, ou token sans claim utilisateurId")
    @ApiResponse(responseCode = "404", description = "Notification introuvable")
    @PutMapping("/{id}/lue")
    public NotificationResponse marquerCommeLue(@PathVariable String id) {
        return notificationService.marquerCommeLue(id, utilisateurCourant.id());
    }
}
