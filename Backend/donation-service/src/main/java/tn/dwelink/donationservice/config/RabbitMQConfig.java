package tn.dwelink.donationservice.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE = "dwelink.events";
    public static final String ROUTING_KEY = "medicament.retire";


    public static final String QUEUE = "don.medicament.retire";

    public static final String PHARMACIE_QUEUE = "don.pharmacie-statut";
    public static final String PHARMACIE_ROUTING_KEY = "pharmacie.statut-modifie";

    @Bean
    public TopicExchange dwelinkExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    @Bean
    public Queue medicamentRetireQueue() {
        return new Queue(QUEUE, true);
    }

    @Bean
    public Binding medicamentRetireBinding(@org.springframework.beans.factory.annotation.Qualifier("medicamentRetireQueue") Queue medicamentRetireQueue,
                                           TopicExchange dwelinkExchange) {
        return BindingBuilder.bind(medicamentRetireQueue)
                .to(dwelinkExchange)
                .with(ROUTING_KEY);
    }

    @Bean
    public Queue pharmacieStatutQueue() {
        return new Queue(PHARMACIE_QUEUE, true);
    }

    @Bean
    public Binding pharmacieStatutBinding(
            @org.springframework.beans.factory.annotation.Qualifier("pharmacieStatutQueue")
            Queue pharmacieStatutQueue,
            TopicExchange dwelinkExchange) {
        return BindingBuilder.bind(pharmacieStatutQueue)
                .to(dwelinkExchange)
                .with(PHARMACIE_ROUTING_KEY);
    }
}