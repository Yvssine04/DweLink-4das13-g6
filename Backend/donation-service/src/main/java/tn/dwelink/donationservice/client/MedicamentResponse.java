package tn.dwelink.donationservice.client;

public record MedicamentResponse(
        Long id,
        String nomCommercial,
        Boolean ordonnanceRequise,
        String statut
) {
}
