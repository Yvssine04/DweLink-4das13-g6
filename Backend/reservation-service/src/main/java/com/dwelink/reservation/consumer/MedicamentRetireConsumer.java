package com.dwelink.reservation.consumer;

import com.dwelink.reservation.config.RabbitMQConfig;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;


@Service
public class MedicamentRetireConsumer {

    @RabbitListener(queues = RabbitMQConfig.QUEUE)
    public void recevoir(String message) {
        System.out.println("===========================");
        System.out.println(" MEDICAMENT RETIRE ");
        System.out.println("===========================");
        System.out.println(message);
        System.out.println("===========================");

        Long medicamentId = extraireMedicamentId(message);
        System.out.println("Identifiant du médicament retiré : " + medicamentId);

        // TODO : traitement propre au service
        //  Réservations  : refuser les réservations EN_ATTENTE contenant ce médicament

    }


    private Long extraireMedicamentId(String message) {
        String cle = "\"medicamentId\":";
        int debut = message.indexOf(cle) + cle.length();
        int fin = message.indexOf(",", debut);
        return Long.parseLong(message.substring(debut, fin).trim());
    }
}