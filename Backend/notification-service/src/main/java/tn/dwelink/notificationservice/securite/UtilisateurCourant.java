package tn.dwelink.notificationservice.securite;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import tn.dwelink.notificationservice.exception.AccesInterditException;

/**
 * Utilisateur qui fait la requête, d'après son token Keycloak (claim utilisateurId).
 * Un en-tête X-Utilisateur-Id éventuel est ignoré : il peut être falsifié.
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
}
