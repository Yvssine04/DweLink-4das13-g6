package tn.dwelink.inventoryservice.service;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.dwelink.inventoryservice.client.PharmacieClient;
import tn.dwelink.inventoryservice.client.PharmacieProcheResponse;
import tn.dwelink.inventoryservice.dto.DisponibiliteResponse;
import tn.dwelink.inventoryservice.exception.RequeteInvalideException;
import tn.dwelink.inventoryservice.exception.ServiceIndisponibleException;
import tn.dwelink.inventoryservice.repository.ArticleStockRepository;

@Service
@RequiredArgsConstructor
public class DisponibiliteService {

    private final ArticleStockRepository articleRepository;
    private final PharmacieClient pharmacieClient;

    public List<DisponibiliteResponse> rechercher(Long medicamentId, double lat, double lng, double rayonKm) {
        // 0. Coordonnées absurdes → 400
        if (lat < -90 || lat > 90 || lng < -180 || lng > 180 || rayonKm <= 0) {
            throw new RequeteInvalideException("Coordonnées ou rayon invalides");
        }

        // 1. Demander à pharmacy-service les pharmacies proches (appel HTTP via Feign + Eureka)
        List<PharmacieProcheResponse> proches;
        try {
            proches = pharmacieClient.proches(lat, lng, rayonKm);
        } catch (RuntimeException e) {   // pharmacy-service éteint ou en erreur
            throw new ServiceIndisponibleException("Le service des pharmacies ne répond pas, réessayez plus tard");
        }
        if (proches.isEmpty()) {
            return List.of();
        }

        // 2. Les ranger dans une Map  id → pharmacie  pour les retrouver vite
        Map<Long, PharmacieProcheResponse> parId = proches.stream()
                .collect(Collectors.toMap(PharmacieProcheResponse::id, Function.identity(), (a, b) -> a));

        // 3. Dans MON stock : ce médicament, dans CES pharmacies, avec du stock vendable
        return articleRepository.findByMedicamentIdAndPharmacieIdIn(medicamentId, parId.keySet()).stream()
                .filter(a -> a.quantiteDisponible() > 0)
                .map(a -> {
                    PharmacieProcheResponse p = parId.get(a.getPharmacieId());
                    return new DisponibiliteResponse(p.id(), p.nom(), p.adresse(), p.ville(), p.telephone(),
                            p.distanceKm(), a.quantiteDisponible(), a.getPrixVente());
                })
                .sorted(Comparator.comparingDouble(DisponibiliteResponse::distanceKm))   // la plus proche d'abord
                .toList();
    }
}