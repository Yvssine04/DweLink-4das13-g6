package tn.dwelink.inventoryservice.producteur;

import java.time.LocalDateTime;
import lombok.RequiredArgsConstructor;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;
import tn.dwelink.inventoryservice.config.RabbitMQConfig;
import tn.dwelink.inventoryservice.document.ArticleStock;

@Service
@RequiredArgsConstructor
public class StockProducteur {

    private final RabbitTemplate rabbitTemplate;

    // etaitFaible : l'état AVANT l'opération. On n'alerte que si le stock VIENT de passer sous le seuil.
    public void alerterSiDevenuFaible(ArticleStock article, boolean etaitFaible, Long destinataireId) {
        if (etaitFaible || !article.estFaible()) {
            return;
        }
        EvenementStock evenement = new EvenementStock("STOCK_FAIBLE", article.getPharmacieId(),
                article.getMedicamentId(), article.quantiteDisponible(), article.getSeuilMinimal(),
                destinataireId, LocalDateTime.now());
        try {
            // Exchange commun de l'équipe + clé stock.faible (notification écoute "stock.*")
            rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE, RabbitMQConfig.CLE_STOCK_FAIBLE, evenement);
            System.out.println("Événement envoyé à RabbitMQ : " + evenement);
        } catch (AmqpException e) {
            // RabbitMQ arrêté : la vente reste enregistrée, seule l'alerte est perdue
            System.out.println("RabbitMQ indisponible, alerte non envoyée : " + e.getMessage());
        }
    }
}