package tn.dwelink.inventoryservice.consumer;

import lombok.RequiredArgsConstructor;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import tn.dwelink.inventoryservice.config.RabbitMQConfig;
import tn.dwelink.inventoryservice.service.LotService;

@Service
@RequiredArgsConstructor   // Lombok injecte lotService
public class MedicamentRetireConsumer {

    private final LotService lotService;

    // Se réveille à chaque message posé dans la file stock.medicament.retire
    @RabbitListener(queues = RabbitMQConfig.QUEUE)
    public void recevoir(String message) {
        System.out.println("MEDICAMENT RETIRE reçu : " + message);

        Long medicamentId = extraireMedicamentId(message);
        int nombre = lotService.bloquerLotsDuMedicament(medicamentId);

        System.out.println("Médicament " + medicamentId + " : " + nombre + " lot(s) passé(s) à BLOQUE");
    }

    // Le message est {"medicamentId":500,"dateRetrait":"2026-12-17"}
    private Long extraireMedicamentId(String message) {
        String cle = "\"medicamentId\":";
        int debut = message.indexOf(cle) + cle.length();
        int fin = message.indexOf(",", debut);
        return Long.parseLong(message.substring(debut, fin).trim());
    }
}