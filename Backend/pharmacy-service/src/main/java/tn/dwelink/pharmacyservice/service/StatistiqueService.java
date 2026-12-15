package tn.dwelink.pharmacyservice.service;

import java.time.LocalDateTime;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.dwelink.pharmacyservice.dto.StatistiquesPharmaciesResponse;
import tn.dwelink.pharmacyservice.enums.StatutMembre;
import tn.dwelink.pharmacyservice.enums.StatutPharmacie;
import tn.dwelink.pharmacyservice.repository.GardeRepository;
import tn.dwelink.pharmacyservice.repository.MembrePharmacieRepository;
import tn.dwelink.pharmacyservice.repository.PharmacieRepository;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StatistiqueService {

    private final PharmacieRepository pharmacieRepository;
    private final GardeRepository gardeRepository;
    private final MembrePharmacieRepository membreRepository;

    public StatistiquesPharmaciesResponse calculer() {
        // Un statut sans pharmacie apparaît avec la valeur 0
        Map<StatutPharmacie, Long> parStatut = new EnumMap<>(StatutPharmacie.class);
        for (StatutPharmacie statut : StatutPharmacie.values()) {
            parStatut.put(statut, pharmacieRepository.countByStatut(statut));
        }

        Map<String, Long> parVille = new LinkedHashMap<>();
        pharmacieRepository.compterParVille().forEach(v -> parVille.put(v.getVille(), v.getNombre()));

        // Même règle que la recherche « de garde » : seules les pharmacies validées comptent
        LocalDateTime maintenant = LocalDateTime.now();
        long gardesEnCours = gardeRepository.countByDebutLessThanEqualAndFinGreaterThanEqualAndPharmacieStatut(
                maintenant, maintenant, StatutPharmacie.VALIDEE);

        return new StatistiquesPharmaciesResponse(
                pharmacieRepository.count(),
                parStatut,
                parVille,
                gardesEnCours,
                membreRepository.countByStatut(StatutMembre.EN_ATTENTE));
    }
}
