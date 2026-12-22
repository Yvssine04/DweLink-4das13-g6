package tn.dwelink.notificationservice.consommateur;

import java.util.List;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tn.dwelink.notificationservice.config.RabbitMQConfig;
import tn.dwelink.notificationservice.service.NotificationService;

/** Transforme les alertes de inventory-service en notifications enregistrées dans MongoDB. */
@Slf4j
@Service
public class StockConsommateur {

    private static final String TYPE_NOTIFICATION = "STOCK";

    private final NotificationService notificationService;
    private final List<Long> adminsIds;

    public StockConsommateur(NotificationService notificationService,
                             @Value("${notification.admins.ids:1}") List<Long> adminsIds) {
        this.notificationService = notificationService;
        this.adminsIds = adminsIds;
    }

    @RabbitListener(queues = RabbitMQConfig.STOCK_QUEUE)
    public void recevoir(EvenementStock evenement) {
        log.info("Alerte de stock reçue de RabbitMQ : {}", evenement);
        if (!"STOCK_FAIBLE".equals(evenement.type())) {
            log.warn("Type d'alerte inconnu, message ignoré : {}", evenement.type());
            return;
        }
        // Le pharmacien qui a fait la vente, sinon (réservation) les administrateurs
        List<Long> destinataires = evenement.destinataireId() != null
                ? List.of(evenement.destinataireId())
                : adminsIds;
        notificationService.enregistrerEnvoyees(destinataires, TYPE_NOTIFICATION,
                "Stock faible",
                "Il reste " + evenement.quantiteDisponible() + " boîte(s) du médicament " + evenement.medicamentId()
                        + " dans la pharmacie " + evenement.pharmacieId()
                        + " (seuil " + evenement.seuilMinimal() + ").");
    }
}