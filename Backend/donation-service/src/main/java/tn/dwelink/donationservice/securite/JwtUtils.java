package tn.dwelink.donationservice.securite;

import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;

public final class JwtUtils {

    private JwtUtils() {
    }

    public static Long utilisateurId(Jwt jwt) {
        if (jwt == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Token JWT absent");
        }

        try {
            Long id = Long.valueOf(jwt.getClaimAsString("utilisateurId"));

            if (id <= 0) {
                throw new NumberFormatException();
            }

            return id;
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Identifiant utilisateur invalide");
        }
    }
}