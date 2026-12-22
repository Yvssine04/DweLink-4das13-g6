package com.dwelink.reservation.config;


import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;


@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE = "dwelink.events";
    public static final String ROUTING_KEY = "medicament.retire";

    public static final String QUEUE = "reservation.medicament.retire ";
    public static final String PHARMACIE_STATUT_QUEUE = "reservation.pharmacie-statut";
    public static final String CLE_PHARMACIE_STATUT = "pharmacie.statut-modifie";

    public static final String CLE_CREEE = "reservation.creee";
    public static final String CLE_CONFIRMEE = "reservation.confirmee";
    public static final String CLE_REFUSEE = "reservation.refusee";
    public static final String CLE_ANNULEE = "reservation.annulee";
    public static final String CLE_EXPIREE = "reservation.expiree";
    public static final String CLE_TERMINEE = "reservation.terminee";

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

    @Bean
    public Queue pharmacieStatutQueue() {
        return new Queue(PHARMACIE_STATUT_QUEUE, true);
    }

    @Bean
    public Binding pharmacieStatutBinding(Queue pharmacieStatutQueue,
                                          TopicExchange dwelinkExchange) {
        return BindingBuilder.bind(pharmacieStatutQueue)
                .to(dwelinkExchange)
                .with(CLE_PHARMACIE_STATUT);
    }

    /** Les messages sont envoyés en JSON. */
    @Bean
    public MessageConverter convertisseurJson() {
        return new Jackson2JsonMessageConverter();
    }
}