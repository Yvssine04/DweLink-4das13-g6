package tn.dwelink.donationservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "catalog-service")
public interface CatalogueClient {

    @GetMapping("/api/medicaments/{id}")
    MedicamentResponse trouver(@PathVariable("id") Long id);
}
