package tn.dwelink.donationservice.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.dwelink.donationservice.enums.StatutDon;
import tn.dwelink.donationservice.repository.DonRepository;

import java.util.List;

@Service
public class DonAnnulationService {

    private final DonRepository donRepository;

    public DonAnnulationService(DonRepository donRepository) {
        this.donRepository = donRepository;
    }

    @Transactional
    public int annulerDonsMedicamentRetire(Long medicamentId) {
        return donRepository.annulerDonsParMedicament(
                medicamentId,
                List.of(StatutDon.EN_ATTENTE, StatutDon.ACCEPTE),
                StatutDon.ANNULE
        );
    }

    @Transactional
    public int annulerDonsPharmacieSuspendue(Long pharmacieId) {
        return donRepository.annulerDonsParPharmacie(
                pharmacieId,
                StatutDon.EN_ATTENTE,
                StatutDon.ANNULE
        );
    }
}