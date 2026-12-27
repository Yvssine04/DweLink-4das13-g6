package tn.dwelink.notificationservice.consommateur;

import java.time.LocalDateTime;

/** Message JSON publié par user-service sur dwelink.events (mêmes champs que son EvenementUtilisateur). */
public record EvenementUtilisateur(
        String type,
        Long utilisateurId,
        String email,
        String nomComplet,
        String role,
        String nouveauStatut,
        String commentaire,
        LocalDateTime date
) {
}
