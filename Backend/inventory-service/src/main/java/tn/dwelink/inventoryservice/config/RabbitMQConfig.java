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
    public static final String STOCK_QUEUE = "stockQueue";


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
    // File durable lue par notification-service
    @Bean
    public Queue stockQueue() {
        return new Queue(STOCK_QUEUE, true);
    }

    // RabbitTemplate qui envoie en JSON (le consommateur "médicament retiré" garde le texte simple)
    @Bean
    public RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(new JacksonJsonMessageConverter());
        return template;
    }
}