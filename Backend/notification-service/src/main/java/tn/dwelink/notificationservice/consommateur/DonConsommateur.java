package tn.dwelink.notificationservice.consommateur;

import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import tn.dwelink.notificationservice.config.RabbitMQConfig;
import tn.dwelink.notificationservice.service.NotificationService;

/** Prévient la pharmacie d'un nouveau don, et le donateur de la réponse de la pharmacie. */
@Slf4j
@Service
@RequiredArgsConstructor
public class DonConsommateur {

    private static final String TYPE_NOTIFICATION = "DON";

    private final NotificationService notificationService;

    @RabbitListener(queues = RabbitMQConfig.DON_QUEUE)
    public void recevoir(EvenementDon evenement) {
        log.info("Événement don reçu de RabbitMQ : {}", evenement);
        if (evenement.destinataireId() == null) {
            log.warn("Don {} sans destinataire, message ignoré", evenement.donId());
            return;
        }
        // Le frontend lit « Don n° … » pour ouvrir la fiche du don
        String don = "Don n° " + evenement.donId();
        switch (String.valueOf(evenement.type())) {
            case "DON_PROPOSE" -> envoyer(evenement, "Nouveau don proposé",
                    don + " : " + evenement.quantite() + " boîte(s) de " + evenement.nomMedicament()
                            + " pour " + evenement.nomPharmacie() + ". Il attend votre réponse.");
            case "DON_ACCEPTE" -> envoyer(evenement, "Don accepté",
                    don + " : la pharmacie accepte vos " + evenement.quantite()
                            + " boîte(s). Vous pouvez aller les déposer.");
            case "DON_REFUSE" -> envoyer(evenement, "Don refusé",
                    don + " : la pharmacie ne peut pas prendre vos boîtes. Vous pouvez les proposer à une autre pharmacie.");
            default -> log.warn("Type d'événement inconnu, message ignoré : {}", evenement.type());
        }
    }

    private void envoyer(EvenementDon evenement, String titre, String message) {
        notificationService.enregistrerEnvoyees(List.of(evenement.destinataireId()), TYPE_NOTIFICATION, titre, message);
    }
}
