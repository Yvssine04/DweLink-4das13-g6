package tn.dwelink.inventoryservice.client;

import java.util.List;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

// "pharmacy-service" = son nom dans Eureka : Feign demande l'adresse à Eureka
@FeignClient(name = "pharmacy-service")
public interface PharmacieClient {

    // Même chemin et mêmes paramètres que le controller de pharmacy-service
    @GetMapping("/api/pharmacies/proches")
    List<PharmacieProcheResponse> proches(@RequestParam("lat") double lat,
                                          @RequestParam("lng") double lng,
                                          @RequestParam("rayonKm") double rayonKm);

    // L'utilisateur est-il membre actif de cette pharmacie ? (route publique de pharmacy-service)
    @GetMapping("/api/pharmacies/{id}/membres/verifier")
    VerificationMembreResponse verifierMembre(@PathVariable("id") Long pharmacieId,
                                              @RequestParam("utilisateurId") Long utilisateurId);
}