package tn.dwelink.notificationservice.consommateur;

import java.util.List;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tn.dwelink.notificationservice.config.RabbitMQConfig;
import tn.dwelink.notificationservice.service.NotificationService;

/**
 * Prévient les administrateurs d'une inscription ou d'une demande pour devenir pharmacien,
 * et le demandeur de la décision de l'administrateur.
 */
@Slf4j
@Service
public class UtilisateurConsommateur {

    private static final String TYPE_COMPTE = "UTILISATEUR";
    private static final String TYPE_DEMANDE = "DEMANDE_PHARMACIEN";

    private final NotificationService notificationService;
    private final List<Long> adminsIds;

    public UtilisateurConsommateur(NotificationService notificationService,
                                   @Value("${notification.admins.ids:1}") List<Long> adminsIds) {
        this.notificationService = notificationService;
        this.adminsIds = adminsIds;
    }

    @RabbitListener(queues = RabbitMQConfig.UTILISATEUR_QUEUE)
    public void recevoir(EvenementUtilisateur evenement) {
        log.info("Événement utilisateur reçu de RabbitMQ : {} pour l'utilisateur {}",
                evenement.type(), evenement.utilisateurId());
        String nom = evenement.nomComplet() != null ? evenement.nomComplet() : evenement.email();
        switch (String.valueOf(evenement.type())) {
            case "UTILISATEUR_INSCRIT" -> notificationService.enregistrerEnvoyees(adminsIds, TYPE_COMPTE,
                    "Nouvel utilisateur",
                    nom + " (" + evenement.email() + ") vient de créer un compte " + libelleRole(evenement.role()) + ".");
            case "DEMANDE_PHARMACIEN_DEPOSEE" -> notificationService.enregistrerEnvoyees(adminsIds, TYPE_DEMANDE,
                    "Nouvelle demande pharmacien",
                    nom + " demande à devenir pharmacien. Le dossier attend votre décision.");
            case "DEMANDE_PHARMACIEN_DECIDEE" -> annoncerDecision(evenement);
            // L'utilisateur suspendu ne peut plus se connecter pour lire une notification
            default -> log.debug("Événement {} ignoré", evenement.type());
        }
    }

    private void annoncerDecision(EvenementUtilisateur evenement) {
        List<Long> demandeur = List.of(evenement.utilisateurId());
        String commentaire = evenement.commentaire() == null || evenement.commentaire().isBlank()
                ? "" : " Commentaire : " + evenement.commentaire().trim();
        if ("APPROUVEE".equals(evenement.nouveauStatut())) {
            notificationService.enregistrerEnvoyees(demandeur, TYPE_DEMANDE, "Demande pharmacien approuvée",
                    "Votre demande est approuvée. Déconnectez-vous puis reconnectez-vous pour ouvrir l'espace pharmacien."
                            + commentaire);
        } else {
            notificationService.enregistrerEnvoyees(demandeur, TYPE_DEMANDE, "Demande pharmacien refusée",
                    "Votre demande pour devenir pharmacien est refusée." + commentaire);
        }
    }

    private static String libelleRole(String role) {
        return role == null ? "" : role.toLowerCase();
    }
}
