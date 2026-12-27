package tn.dwelink.pharmacyservice.service;

import java.util.Comparator;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.dwelink.pharmacyservice.dto.HoraireRequest;
import tn.dwelink.pharmacyservice.dto.HoraireResponse;
import tn.dwelink.pharmacyservice.entity.Horaire;
import tn.dwelink.pharmacyservice.entity.Pharmacie;
import tn.dwelink.pharmacyservice.exception.RequeteInvalideException;
import tn.dwelink.pharmacyservice.repository.HoraireRepository;
import tn.dwelink.pharmacyservice.repository.PharmacieRepository;

@Service
@RequiredArgsConstructor
@Transactional
public class HoraireService {

    private final PharmacieService pharmacieService;
    private final PharmacieRepository pharmacieRepository;
    private final HoraireRepository horaireRepository;

    /** Le jour est stocké en texte dans la base : le tri du lundi au dimanche se fait donc ici. */
    @Transactional(readOnly = true)
    public List<HoraireResponse> lister(Long pharmacieId) {
        pharmacieService.charger(pharmacieId);
        return horaireRepository.findByPharmacieId(pharmacieId).stream()
                .sorted(Comparator.comparing(Horaire::getJour).thenComparing(Horaire::getHeureOuverture))
                .map(HoraireResponse::from)
                .toList();
    }

    public List<HoraireResponse> remplacer(Long pharmacieId, List<HoraireRequest> requetes, Long utilisateurId) {
        Pharmacie pharmacie = pharmacieService.charger(pharmacieId);
        pharmacieService.verifierTitulaire(pharmacieId, utilisateurId);

        for (HoraireRequest req : requetes) {
            if (!req.heureFermeture().isAfter(req.heureOuverture())) {
                throw new RequeteInvalideException("L'heure de fermeture doit être après l'heure d'ouverture ("
                        + req.jour() + ")");
            }
        }

        verifierChevauchements(requetes);

        pharmacie.getHoraires().clear();
        for (HoraireRequest req : requetes) {
            pharmacie.getHoraires().add(Horaire.builder()
                    .jour(req.jour())
                    .heureOuverture(req.heureOuverture())
                    .heureFermeture(req.heureFermeture())
                    .pharmacie(pharmacie)
                    .build());
        }
        pharmacieRepository.saveAndFlush(pharmacie);

        return pharmacie.getHoraires().stream().map(HoraireResponse::from).toList();
    }

    /** Plusieurs plages le même jour sont permises (coupure de midi), même contiguës, mais pas superposées. */
    private static void verifierChevauchements(List<HoraireRequest> requetes) {
        List<HoraireRequest> triees = requetes.stream()
                .sorted(Comparator.comparing(HoraireRequest::jour).thenComparing(HoraireRequest::heureOuverture))
                .toList();
        for (int i = 1; i < triees.size(); i++) {
            HoraireRequest precedente = triees.get(i - 1);
            HoraireRequest suivante = triees.get(i);
            if (precedente.jour() == suivante.jour()
                    && suivante.heureOuverture().isBefore(precedente.heureFermeture())) {
                throw new RequeteInvalideException("Les horaires du " + suivante.jour() + " se chevauchent");
            }
        }
    }
}
