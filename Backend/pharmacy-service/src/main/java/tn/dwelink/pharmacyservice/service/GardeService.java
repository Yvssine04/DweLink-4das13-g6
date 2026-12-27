package tn.dwelink.pharmacyservice.service;

import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.dwelink.pharmacyservice.dto.GardeRequest;
import tn.dwelink.pharmacyservice.dto.GardeResponse;
import tn.dwelink.pharmacyservice.entity.Garde;
import tn.dwelink.pharmacyservice.entity.Pharmacie;
import tn.dwelink.pharmacyservice.exception.ConflitException;
import tn.dwelink.pharmacyservice.exception.RequeteInvalideException;
import tn.dwelink.pharmacyservice.repository.GardeRepository;

@Service
@RequiredArgsConstructor
@Transactional
public class GardeService {

    private final PharmacieService pharmacieService;
    private final GardeRepository gardeRepository;

    @Transactional(readOnly = true)
    public List<GardeResponse> lister(Long pharmacieId) {
        pharmacieService.charger(pharmacieId);
        return gardeRepository.findByPharmacieIdOrderByDebut(pharmacieId).stream().map(GardeResponse::from).toList();
    }

    public GardeResponse ajouter(Long pharmacieId, GardeRequest req, Long utilisateurId) {
        Pharmacie pharmacie = pharmacieService.charger(pharmacieId);
        pharmacieService.verifierTitulaire(pharmacieId, utilisateurId);

        if (!req.fin().isAfter(req.debut())) {
            throw new RequeteInvalideException("La fin de la garde doit être après son début");
        }
        // Fuseau de l'application : TZ Africa/Tunis dans Docker
        if (req.debut().isBefore(LocalDateTime.now())) {
            throw new RequeteInvalideException("Une garde ne peut pas commencer dans le passé");
        }
        if (gardeRepository.existsByPharmacieIdAndDebutLessThanAndFinGreaterThan(pharmacieId, req.fin(), req.debut())) {
            throw new ConflitException("Cette garde chevauche une garde existante");
        }

        Garde garde = Garde.builder()
                .debut(req.debut())
                .fin(req.fin())
                .pharmacie(pharmacie)
                .build();
        pharmacie.getGardes().add(garde);
        return GardeResponse.from(gardeRepository.save(garde));
    }
}
