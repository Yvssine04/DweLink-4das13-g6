package tn.dwelink.donationservice.client;

public record PharmacieResponse(
        Long id,
        String nom,
        String statut,
        Long titulaireId
) {
}
