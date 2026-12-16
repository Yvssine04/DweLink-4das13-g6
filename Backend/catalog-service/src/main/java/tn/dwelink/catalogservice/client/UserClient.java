package tn.dwelink.catalogservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "USER-SERVICE")
public interface UserClient {

    @GetMapping("/api/utilisateurs/{id}")
    UtilisateurResponse getUtilisateur(@PathVariable("id") Long id);
}
