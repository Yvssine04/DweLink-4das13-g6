package tn.dwelink.donationservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "pharmacy-service")
public interface PharmacieClient {

    @GetMapping("/api/pharmacies/{id}")
    PharmacieResponse trouver(@PathVariable("id") Long id);

    @GetMapping("/api/pharmacies/{id}/membres/verifier")
    VerificationMembreResponse verifierMembre(
            @PathVariable("id") Long id,
            @RequestParam("utilisateurId") Long utilisateurId);
}
