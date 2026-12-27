package tn.dwelink.donationservice.consumer;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import tn.dwelink.donationservice.config.RabbitMQConfig;
import tn.dwelink.donationservice.service.DonAnnulationService;

import java.io.IOException;

@Service
public class MedicamentRetireConsumer {

    private static final Logger log =
            LoggerFactory.getLogger(MedicamentRetireConsumer.class);

    private final ObjectMapper objectMapper;
    private final DonAnnulationService donAnnulationService;

    public MedicamentRetireConsumer(
            ObjectMapper objectMapper,
            DonAnnulationService donAnnulationService) {
        this.objectMapper = objectMapper;
        this.donAnnulationService = donAnnulationService;
    }

    @RabbitListener(queues = RabbitMQConfig.QUEUE)
    public void recevoir(Message message) {

        JsonNode evenement;

        try {
            evenement = objectMapper.readTree(message.getBody());
        } catch (IOException e) {
            throw new AmqpRejectAndDontRequeueException(
                    "Message medicament.retire invalide", e);
        }

        JsonNode id = evenement == null
                ? null : evenement.get("medicamentId");

        if (id == null || !id.isIntegralNumber()
                || !id.canConvertToLong() || id.asLong() <= 0) {
            throw new AmqpRejectAndDontRequeueException(
                    "medicamentId invalide ou absent");
        }

        Long medicamentId = id.asLong();

        int nombre = donAnnulationService
                .annulerDonsMedicamentRetire(medicamentId);

        log.info("Medicament retire : id={}, dons annules={}",
                medicamentId, nombre);
    }
}