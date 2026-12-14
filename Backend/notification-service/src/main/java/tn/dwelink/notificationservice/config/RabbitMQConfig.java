package tn.dwelink.notificationservice.config;

import org.springframework.amqp.core.Queue;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String PHARMACIE_QUEUE = "pharmacieQueue";

    /** File durable : elle survit au redémarrage de RabbitMQ. */
    @Bean
    public Queue pharmacieQueue() {
        return new Queue(PHARMACIE_QUEUE, true);
    }
}
