package tn.dwelink.pharmacyservice.config;

import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE = "dwelink.events";
    public static final String CLE_PHARMACIE_CREEE = "pharmacie.creee";
    public static final String CLE_STATUT_MODIFIE = "pharmacie.statut-modifie";

    /**
     * Exchange topic commun à tous les services (le même que catalog-service).
     * Les files qui reçoivent les messages sont déclarées par les consommateurs (notification-service).
     */
    @Bean
    public TopicExchange dwelinkExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    /** Les messages sont envoyés en JSON. */
    @Bean
    public MessageConverter convertisseurJson() {
        return new JacksonJsonMessageConverter();
    }
}
