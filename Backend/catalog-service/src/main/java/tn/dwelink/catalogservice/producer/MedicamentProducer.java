package tn.dwelink.catalogservice.producer;

import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;
import tn.dwelink.catalogservice.config.RabbitMQConfig;

@Service
public class MedicamentProducer {

    private final RabbitTemplate rabbitTemplate;

    public MedicamentProducer(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void envoyerRetrait(String message) {
        try {
            rabbitTemplate.convertAndSend(
                    RabbitMQConfig.EXCHANGE, RabbitMQConfig.ROUTING_KEY_RETRAIT, message);
            System.out.println("Notification envoyée à RabbitMQ : " + message);
        } catch (Exception e) {
            // RabbitMQ indisponible : le retrait reste enregistré
            System.out.println("RabbitMQ indisponible, message non envoyé : " + e.getMessage());
        }
    }
}