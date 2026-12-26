package com.dwelink.reservation.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "user-service")
public interface UtilisateurClient {

    @GetMapping("/api/utilisateurs/{id}/contact")
    ContactPatientResponse trouverContact(@PathVariable("id") Long id);
}
