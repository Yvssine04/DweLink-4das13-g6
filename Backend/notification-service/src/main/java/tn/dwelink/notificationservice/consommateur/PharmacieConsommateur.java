package tn.dwelink.notificationservice.consommateur;

import java.util.List;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tn.dwelink.notificationservice.config.RabbitMQConfig;
import tn.dwelink.notificationservice.service.NotificationService;

/** Transforme les événements de pharmacy-service en notifications enregistrées dans MongoDB. */
@Slf4j
@Service
public class PharmacieConsommateur {

    private static final String TYPE_NOTIFICATION = "PHARMACIE";

    private final NotificationService notificationService;
    private final List<Long> adminsIds;

    public PharmacieConsommateur(NotificationService notificationService,
                                 @Value("${notification.admins.ids:1}") List<Long> adminsIds) {
        this.notificationService = notificationService;
        this.adminsIds = adminsIds;
    }

    @RabbitListener(queues = RabbitMQConfig.PHARMACIE_QUEUE)
    public void recevoir(EvenementPharmacie evenement) {
        log.info("Événement reçu de RabbitMQ : {}", evenement);
        switch (String.valueOf(evenement.type())) {
            case "PHARMACIE_CREEE" -> notificationService.enregistrerEnvoyees(adminsIds, TYPE_NOTIFICATION,
                    "Nouvelle pharmacie à valider",
                    "La pharmacie « " + evenement.nomPharmacie() + " » (n° " + evenement.pharmacieId()
                            + ") attend votre validation.");
            case "STATUT_PHARMACIE_MODIFIE" -> annoncerStatut(evenement);
            default -> log.warn("Type d'événement inconnu, message ignoré : {}", evenement.type());
        }
    }

    private void annoncerStatut(EvenementPharmacie evenement) {
        if (evenement.titulaireId() == null) {
            log.warn("Pharmacie {} sans titulaire, message ignoré", evenement.pharmacieId());
            return;
        }
        notificationService.enregistrerEnvoyees(List.of(evenement.titulaireId()), TYPE_NOTIFICATION,
                "Statut de votre pharmacie",
                "Votre pharmacie " + evenement.nomPharmacie() + " est maintenant " + evenement.nouveauStatut());
    }
}
