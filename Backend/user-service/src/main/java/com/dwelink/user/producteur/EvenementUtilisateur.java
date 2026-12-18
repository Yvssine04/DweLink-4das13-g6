package com.dwelink.user.producteur;

import java.time.LocalDateTime;

public record EvenementUtilisateur(
        String type,
        Long utilisateurId,
        String email,
        String nouveauStatut,
        LocalDateTime date
) {
}
