package tn.dwelink.inventoryservice.securite;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import tn.dwelink.inventoryservice.exception.AccesInterditException;

// Lit l'id DweLink de l'utilisateur dans son token Keycloak (claim utilisateurId)
@Component
public class UtilisateurCourant {

    public Long id() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null
                || !(auth.getPrincipal() instanceof Jwt jwt)
                || !(jwt.getClaims().get("utilisateurId") instanceof Number utilisateurId)) {
            throw new AccesInterditException("Votre token ne contient pas d'identifiant DweLink (claim utilisateurId)");
        }
        return utilisateurId.longValue();
    }
}