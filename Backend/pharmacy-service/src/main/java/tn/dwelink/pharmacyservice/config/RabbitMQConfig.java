package tn.dwelink.pharmacyservice.config;

import org.springframework.amqp.core.Queue;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String PHARMACIE_QUEUE = "pharmacieQueue";

    /**
     * Même file durable que dans notification-service : elle existe ainsi dès le premier message,
     * même si notification-service n'a pas encore démarré.
     */
    @Bean
    public Queue pharmacieQueue() {
        return new Queue(PHARMACIE_QUEUE, true);
    }

    /** Les messages sont envoyés en JSON. */
    @Bean
    public MessageConverter convertisseurJson() {
        return new JacksonJsonMessageConverter();
    }
}
