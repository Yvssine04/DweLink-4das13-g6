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
public class PharmacieStatutConsumer {

    private static final Logger log =
            LoggerFactory.getLogger(PharmacieStatutConsumer.class);

    private final ObjectMapper objectMapper;
    private final DonAnnulationService donAnnulationService;

    public PharmacieStatutConsumer(
            ObjectMapper objectMapper,
            DonAnnulationService donAnnulationService) {
        this.objectMapper = objectMapper;
        this.donAnnulationService = donAnnulationService;
    }

    @RabbitListener(queues = RabbitMQConfig.PHARMACIE_QUEUE)
    public void recevoir(Message message) {

        JsonNode evenement;

        try {
            evenement = objectMapper.readTree(message.getBody());
        } catch (IOException e) {
            throw new AmqpRejectAndDontRequeueException(
                    "Message pharmacie.statut-modifie invalide", e);
        }

        JsonNode id = evenement == null
                ? null : evenement.get("pharmacieId");

        JsonNode statut = evenement == null
                ? null : evenement.get("nouveauStatut");

        if (id == null || !id.isIntegralNumber()
                || !id.canConvertToLong() || id.asLong() <= 0
                || statut == null || !statut.isTextual()
                || statut.asText().isBlank()) {
            throw new AmqpRejectAndDontRequeueException(
                    "Evenement pharmacie invalide");
        }

        Long pharmacieId = id.asLong();
        String nouveauStatut = statut.asText();

        if (!"SUSPENDUE".equals(nouveauStatut)) {
            log.info("Evenement pharmacie ignore : id={}, statut={}",
                    pharmacieId, nouveauStatut);
            return;
        }

        int nombre = donAnnulationService
                .annulerDonsPharmacieSuspendue(pharmacieId);

        log.info("Pharmacie suspendue : id={}, dons annules={}",
                pharmacieId, nombre);
    }
}