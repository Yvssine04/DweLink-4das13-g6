package com.dwelink.reservation.securite;

import com.dwelink.reservation.exception.AccesInterditException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

/**
 * Utilisateur qui fait la requête, d'après son token Keycloak (claim utilisateurId).
 * Aucun en-tête (X-User-Id / X-Utilisateur-Id) n'est lu : l'identité vient uniquement du JWT.
 */
@Component
public class UtilisateurCourant {

    private static final String CLAIM = "utilisateurId";

    public Long id() {
        Authentication authentification = SecurityContextHolder.getContext().getAuthentication();
        if (authentification == null
                || !(authentification.getPrincipal() instanceof Jwt jwt)
                || !(jwt.getClaims().get(CLAIM) instanceof Number utilisateurId)) {
            throw new AccesInterditException("Votre token ne contient pas d'identifiant DweLink (claim utilisateurId)");
        }
        return utilisateurId.longValue();
    }

    public boolean aRole(String role) {
        Authentication authentification = SecurityContextHolder.getContext().getAuthentication();
        if (authentification == null) {
            return false;
        }
        String autorite = "ROLE_" + role;
        return authentification.getAuthorities().stream()
                .anyMatch(a -> autorite.equals(a.getAuthority()));
    }
}
