package tn.dwelink.donationservice.consumer;

import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import tn.dwelink.donationservice.config.RabbitMQConfig;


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
        //  Dons          : annuler les dons EN_ATTENTE ou ACCEPTE de ce médicament
    }

    // Le message est {"medicamentId":1,"dateRetrait":"2026-12-16"}
    private Long extraireMedicamentId(String message) {
        String cle = "\"medicamentId\":";
        int debut = message.indexOf(cle) + cle.length();
        int fin = message.indexOf(",", debut);
        return Long.parseLong(message.substring(debut, fin).trim());
    }
}