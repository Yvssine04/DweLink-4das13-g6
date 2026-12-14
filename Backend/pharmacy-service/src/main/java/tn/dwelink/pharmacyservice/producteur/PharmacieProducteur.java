package tn.dwelink.pharmacyservice.producteur;

import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;

@Service
public class PharmacieProducteur {

    private final RabbitTemplate rabbitTemplate;

    public PharmacieProducteur(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void envoyerNotification(String message) {
        rabbitTemplate.convertAndSend("pharmacieQueue", message);
        System.out.println("Notification envoyée à RabbitMQ : " + message);
    }
}
