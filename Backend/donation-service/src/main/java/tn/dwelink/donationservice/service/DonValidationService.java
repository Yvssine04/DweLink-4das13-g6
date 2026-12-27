package tn.dwelink.donationservice.service;

import feign.FeignException;
import feign.codec.DecodeException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tn.dwelink.donationservice.client.CatalogueClient;
import tn.dwelink.donationservice.client.PharmacieClient;
import tn.dwelink.donationservice.client.MedicamentResponse;
import tn.dwelink.donationservice.client.PharmacieResponse;
import tn.dwelink.donationservice.client.VerificationMembreResponse;

import java.util.function.Supplier;

@Service
public class DonValidationService {

    private final CatalogueClient catalogueClient;
    private final PharmacieClient pharmacieClient;

    public DonValidationService(
            CatalogueClient catalogueClient,
            PharmacieClient pharmacieClient) {
        this.catalogueClient = catalogueClient;
        this.pharmacieClient = pharmacieClient;
    }

    public MedicamentResponse verifierMedicament(Long medicamentId) {

        MedicamentResponse medicament = appelerService(
                "catalog-service",
                "Medicament introuvable : " + medicamentId,
                () -> catalogueClient.trouver(medicamentId));

        if (medicament.statut() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Statut du medicament manquant");
        }

        if ("RETIRE".equals(medicament.statut())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Ce medicament est retire du catalogue");
        }

        return medicament;
    }

    public PharmacieResponse verifierPharmacie(Long pharmacieId) {

        PharmacieResponse pharmacie = appelerService(
                "pharmacy-service",
                "Pharmacie introuvable : " + pharmacieId,
                () -> pharmacieClient.trouver(pharmacieId));

        if (pharmacie.statut() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Statut de la pharmacie manquant");
        }

        if (!"VALIDEE".equals(pharmacie.statut())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "La pharmacie doit etre validee");
        }

        return pharmacie;
    }

    public void verifierMembreActif(
            Long pharmacieId, Long pharmacienId) {

        if (pharmacieId == null || pharmacienId == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Acces interdit");
        }

        VerificationMembreResponse verification = appelerService(
                "pharmacy-service",
                "Pharmacie introuvable : " + pharmacieId,
                () -> pharmacieClient.verifierMembre(
                        pharmacieId, pharmacienId));

        if (!verification.membreActif()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Vous n'etes pas membre actif de cette pharmacie");
        }
    }

    private <T> T appelerService(
            String nomService,
            String message404,
            Supplier<T> appel) {

        T resultat;

        try {
            resultat = appel.get();

        } catch (RuntimeException e) {

            for (Throwable cause = e;
                 cause != null;
                 cause = cause.getCause()) {

                if (cause instanceof DecodeException) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_GATEWAY,
                            "Reponse invalide de " + nomService, e);
                }

                if (cause instanceof FeignException feign) {

                    switch (feign.status()) {
                        case 404:
                            throw new ResponseStatusException(
                                    HttpStatus.NOT_FOUND, message404, e);
                        case 409:
                            throw new ResponseStatusException(
                                    HttpStatus.CONFLICT,
                                    "Conflit signale par " + nomService, e);
                        case 401:
                        case 403:
                            throw new ResponseStatusException(
                                    HttpStatus.FORBIDDEN,
                                    "Acces distant refuse", e);
                        default:
                            break;
                    }
                }
            }

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Service " + nomService + " indisponible", e);
        }

        if (resultat == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Reponse vide de " + nomService);
        }

        return resultat;
    }
}