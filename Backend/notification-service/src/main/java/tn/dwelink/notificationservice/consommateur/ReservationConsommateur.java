package tn.dwelink.notificationservice.consommateur;
import org.springframework.amqp.support.AmqpHeaders;
import org.springframework.messaging.handler.annotation.Header;

import java.util.List;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;

import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import tn.dwelink.notificationservice.config.RabbitMQConfig;
import tn.dwelink.notificationservice.service.NotificationService;

/** Transforme les événements de reservation-service en notifications pour le patient. */
@Slf4j
@Service
public class ReservationConsommateur {

    private static final String TYPE = "RESERVATION";
    private final NotificationService notificationService;

    public ReservationConsommateur(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @RabbitListener(queues = RabbitMQConfig.RESERVATION_QUEUE)
    public void recevoir(EvenementReservation e,
                         @Header(AmqpHeaders.RECEIVED_ROUTING_KEY) String cle) {
        log.info("Événement réservation reçu ({}) : {}", cle, e);
        String ref = e.reference();
        String motif = e.motif() == null ? "" : e.motif();
        switch (cle) {
            case "reservation.confirmee" -> envoyer(e.patientId(), "Réservation confirmée",
                    "Votre réservation " + ref + " est confirmée. Code de retrait : "
                            + e.codeRetrait() + " (valable 24 h).");
            case "reservation.refusee" -> envoyer(e.patientId(), "Réservation refusée",
                    "Votre réservation " + ref + " a été refusée. Motif : " + motif);
            case "reservation.annulee" -> envoyer(e.patientId(), "Réservation annulée",
                    "Votre réservation " + ref + " est annulée. " + motif);
            case "reservation.expiree" -> envoyer(e.patientId(), "Réservation expirée",
                    "Votre réservation " + ref + " a expiré. " + motif);
            case "reservation.creee" -> {
                if (e.pharmacienId() != null) {
                    envoyer(e.pharmacienId(), "Nouvelle réservation",
                            "Nouvelle réservation " + ref + " à traiter dans votre pharmacie.");
                }
            }
            default -> log.debug("Événement {} ignoré", cle);
        }
    }

    private void envoyer(Long patientId, String titre, String texte) {
        notificationService.enregistrerEnvoyees(List.of(patientId), TYPE, titre, texte);
    }
}