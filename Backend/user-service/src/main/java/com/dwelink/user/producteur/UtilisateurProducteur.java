package com.dwelink.user.producteur;

import com.dwelink.user.config.RabbitMQConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionalEventListener;

@Service
public class UtilisateurProducteur {

    private static final Logger log = LoggerFactory.getLogger(UtilisateurProducteur.class);
    private final RabbitTemplate rabbitTemplate;

    public UtilisateurProducteur(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    @TransactionalEventListener
    public void publier(EvenementUtilisateur evenement) {
        try {
            rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE, cleDeRoutage(evenement.type()), evenement);
            log.info("Événement utilisateur envoyé à RabbitMQ : {}", evenement);
        } catch (AmqpException e) {
            log.error("Événement utilisateur non envoyé à RabbitMQ : {}", evenement, e);
        }
    }

    private static String cleDeRoutage(TypeEvenement type) {
        return switch (type) {
            case UTILISATEUR_INSCRIT -> RabbitMQConfig.CLE_INSCRIT;
            case DEMANDE_PHARMACIEN_DEPOSEE -> RabbitMQConfig.CLE_DEMANDE_DEPOSEE;
            case DEMANDE_PHARMACIEN_DECIDEE -> RabbitMQConfig.CLE_DEMANDE_DECIDEE;
            case STATUT_COMPTE_MODIFIE -> RabbitMQConfig.CLE_STATUT_MODIFIE;
        };
    }
}
