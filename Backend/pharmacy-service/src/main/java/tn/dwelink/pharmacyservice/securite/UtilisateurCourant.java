package tn.dwelink.pharmacyservice.securite;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import tn.dwelink.pharmacyservice.exception.AccesInterditException;

/**
 * Utilisateur qui fait la requête, d'après son token Keycloak (claim utilisateurId).
 * L'en-tête X-Utilisateur-Id est facultatif : s'il est présent, il doit être égal à ce claim.
 */
@Component
@RequiredArgsConstructor
public class UtilisateurCourant {

    private static final String CLAIM = "utilisateurId";
    private static final String EN_TETE = "X-Utilisateur-Id";

    private final HttpServletRequest requete;

    public Long id() {
        Authentication authentification = SecurityContextHolder.getContext().getAuthentication();
        if (authentification == null
                || !(authentification.getPrincipal() instanceof Jwt jwt)
                || !(jwt.getClaims().get(CLAIM) instanceof Number utilisateurId)) {
            throw new AccesInterditException("Votre token ne contient pas d'identifiant DweLink (claim utilisateurId)");
        }
        String enTete = requete.getHeader(EN_TETE);
        if (enTete != null && !enTete.trim().equals(String.valueOf(utilisateurId.longValue()))) {
            throw new AccesInterditException("L'en-tête " + EN_TETE + " ne correspond pas à l'utilisateur du token");
        }
        return utilisateurId.longValue();
    }
}
