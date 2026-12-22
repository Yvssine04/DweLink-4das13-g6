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

    /** Les messages reçus sont en JSON. Un message illisible est rejeté, il n'est pas relu en boucle. */
    @Bean
    public MessageConverter convertisseurJson() {
        return new JacksonJsonMessageConverter();
    }
}
