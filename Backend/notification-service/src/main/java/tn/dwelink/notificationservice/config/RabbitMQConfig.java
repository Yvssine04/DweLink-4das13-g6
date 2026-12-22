package tn.dwelink.notificationservice.config;

import org.springframework.amqp.core.Queue;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String PHARMACIE_QUEUE = "pharmacieQueue";
    public static final String STOCK_QUEUE = "stockQueue";

    /** File durable : elle survit au redémarrage de RabbitMQ. */
    @Bean
    public Queue pharmacieQueue() {
        return new Queue(PHARMACIE_QUEUE, true);
    }

    /** Les messages reçus sont en JSON. Un message illisible est rejeté, il n'est pas relu en boucle. */
    @Bean
    public MessageConverter convertisseurJson() {
        return new JacksonJsonMessageConverter();
    }

    /** File durable des alertes de stock envoyées par inventory-service. */
    @Bean
    public Queue stockQueue() {
        return new Queue(STOCK_QUEUE, true);
    }
}
