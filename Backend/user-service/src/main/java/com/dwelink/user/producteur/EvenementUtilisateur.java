package com.dwelink.user.producteur;

import com.dwelink.user.entity.ProfilUtilisateur;

import java.time.LocalDateTime;

/** Message JSON publié sur l'exchange dwelink.events (clé utilisateur.*). */
public record EvenementUtilisateur(
        TypeEvenement type,
        Long utilisateurId,
        String email,
        String nomComplet,
        String role,
        String nouveauStatut,
        String commentaire,
        LocalDateTime date
) {

    public static EvenementUtilisateur de(TypeEvenement type, ProfilUtilisateur user, String nouveauStatut, String commentaire) {
        return new EvenementUtilisateur(type, user.getId(), user.getEmail(), user.getPrenom() + " " + user.getNom(),
                user.getRole().name(), nouveauStatut, commentaire, LocalDateTime.now());
    }
}
