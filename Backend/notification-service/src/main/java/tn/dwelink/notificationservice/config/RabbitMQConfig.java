package tn.dwelink.notificationservice.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE = "dwelink.events";
    public static final String PHARMACIE_QUEUE = "pharmacieQueue";
    public static final String CLE_PHARMACIE = "pharmacie.*";
    public static final String STOCK_QUEUE = "stockQueue";
    public static final String CLE_STOCK = "stock.*";

    /** Exchange topic commun à tous les services (déclaré à l'identique par les producteurs). */
    @Bean
    public TopicExchange dwelinkExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    /** File durable : elle survit au redémarrage de RabbitMQ. */
    @Bean
    public Queue pharmacieQueue() {
        return new Queue(PHARMACIE_QUEUE, true);
    }

    /** Reçoit tous les événements pharmacie publiés par pharmacy-service (pharmacie.creee, pharmacie.statut-modifie). */
    @Bean
    public Binding liaisonPharmacie(Queue pharmacieQueue, TopicExchange dwelinkExchange) {
        return BindingBuilder.bind(pharmacieQueue).to(dwelinkExchange).with(CLE_PHARMACIE);
    }

    /** File durable des alertes de stock envoyées par inventory-service. */
    @Bean
    public Queue stockQueue() {
        return new Queue(STOCK_QUEUE, true);
    }

    /** Reçoit toutes les alertes de stock publiées par inventory-service (stock.faible, ...). */
    @Bean
    public Binding liaisonStock(Queue stockQueue, TopicExchange dwelinkExchange) {
        return BindingBuilder.bind(stockQueue).to(dwelinkExchange).with(CLE_STOCK);
    }

    /** Les messages reçus sont en JSON. Un message illisible est rejeté, il n'est pas relu en boucle. */
    @Bean
    public MessageConverter convertisseurJson() {
        return new JacksonJsonMessageConverter();
    }
    public static final String RESERVATION_QUEUE = "notification.reservation";
    public static final String CLE_RESERVATION = "reservation.*";

    @Bean
    public Queue reservationQueue() {
        return new Queue(RESERVATION_QUEUE, true);
    }

    @Bean
    public Binding liaisonReservation(Queue reservationQueue, TopicExchange dwelinkExchange) {
        return BindingBuilder.bind(reservationQueue).to(dwelinkExchange).with(CLE_RESERVATION);
    }

    public static final String DON_QUEUE = "donQueue";
    public static final String CLE_DON = "don.*";
    public static final String UTILISATEUR_QUEUE = "utilisateurQueue";
    public static final String CLE_UTILISATEUR = "utilisateur.*";

    /** File durable des événements de donation-service (don.propose, don.accepte, don.refuse). */
    @Bean
    public Queue donQueue() {
        return new Queue(DON_QUEUE, true);
    }

    @Bean
    public Binding liaisonDon(Queue donQueue, TopicExchange dwelinkExchange) {
        return BindingBuilder.bind(donQueue).to(dwelinkExchange).with(CLE_DON);
    }

    /** File durable des événements de user-service (inscription, demande pour devenir pharmacien, décision). */
    @Bean
    public Queue utilisateurQueue() {
        return new Queue(UTILISATEUR_QUEUE, true);
    }

    @Bean
    public Binding liaisonUtilisateur(Queue utilisateurQueue, TopicExchange dwelinkExchange) {
        return BindingBuilder.bind(utilisateurQueue).to(dwelinkExchange).with(CLE_UTILISATEUR);
    }
}
