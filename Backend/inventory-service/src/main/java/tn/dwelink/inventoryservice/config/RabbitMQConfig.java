package tn.dwelink.inventoryservice.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;

@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE = "dwelink.events";
    public static final String ROUTING_KEY = "medicament.retire";
    // Alerte publiée sur dwelink.events ; notification-service lie sa file stockQueue à "stock.*"
    public static final String CLE_STOCK_FAIBLE = "stock.faible";

    // Événements de reservation-service : rendre ou sortir les boîtes réservées
    public static final String FILE_RESERVATION = "stock.reservation";
    public static final String CLE_REFUSEE = "reservation.refusee";
    public static final String CLE_ANNULEE = "reservation.annulee";
    public static final String CLE_EXPIREE = "reservation.expiree";
    public static final String CLE_TERMINEE = "reservation.terminee";


    public static final String QUEUE = "stock.medicament.retire";

    @Bean
    public TopicExchange dwelinkExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    @Bean
    public Queue medicamentRetireQueue() {
        return new Queue(QUEUE, true);
    }

    @Bean
    public Binding medicamentRetireBinding(Queue medicamentRetireQueue,
                                           TopicExchange dwelinkExchange) {
        return BindingBuilder.bind(medicamentRetireQueue)
                .to(dwelinkExchange)
                .with(ROUTING_KEY);
    }

    // File durable de inventory pour les événements de reservation-service
    @Bean
    public Queue fileReservation() {
        return new Queue(FILE_RESERVATION, true);
    }

    // Une liaison par clé : seuls ces 4 événements arrivent dans stock.reservation
    @Bean
    public Binding liaisonRefusee(Queue fileReservation, TopicExchange dwelinkExchange) {
        return BindingBuilder.bind(fileReservation).to(dwelinkExchange).with(CLE_REFUSEE);
    }

    @Bean
    public Binding liaisonAnnulee(Queue fileReservation, TopicExchange dwelinkExchange) {
        return BindingBuilder.bind(fileReservation).to(dwelinkExchange).with(CLE_ANNULEE);
    }

    @Bean
    public Binding liaisonExpiree(Queue fileReservation, TopicExchange dwelinkExchange) {
        return BindingBuilder.bind(fileReservation).to(dwelinkExchange).with(CLE_EXPIREE);
    }

    @Bean
    public Binding liaisonTerminee(Queue fileReservation, TopicExchange dwelinkExchange) {
        return BindingBuilder.bind(fileReservation).to(dwelinkExchange).with(CLE_TERMINEE);
    }

    // RabbitTemplate qui envoie en JSON (le consommateur "médicament retiré" garde le texte simple)
    @Bean
    public RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(new JacksonJsonMessageConverter());
        return template;
    }
}