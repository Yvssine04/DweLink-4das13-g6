package com.dwelink.user.config;

import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE = "dwelink.events";
    public static final String CLE_INSCRIT = "utilisateur.inscrit";
    public static final String CLE_DEMANDE_DEPOSEE = "utilisateur.demande-deposee";
    public static final String CLE_DEMANDE_DECIDEE = "utilisateur.demande-decidee";
    public static final String CLE_STATUT_MODIFIE = "utilisateur.statut-modifie";

    /** Exchange topic commun à tous les services ; la file est déclarée par notification-service. */
    @Bean
    public TopicExchange dwelinkExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    @Bean
    public MessageConverter jsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
