package tn.dwelink.inventoryservice.securite;

import feign.FeignException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tn.dwelink.inventoryservice.client.PharmacieClient;
import tn.dwelink.inventoryservice.client.VerificationMembreResponse;
import tn.dwelink.inventoryservice.exception.AccesInterditException;
import tn.dwelink.inventoryservice.exception.RessourceIntrouvableException;
import tn.dwelink.inventoryservice.exception.ServiceIndisponibleException;

// Avant toute modification du stock : l'utilisateur doit être membre actif de la pharmacie
@Component
@RequiredArgsConstructor
public class AppartenancePharmacie {

    private final PharmacieClient pharmacieClient;
    private final UtilisateurCourant utilisateurCourant;

    public void verifier(Long pharmacieId) {
        Long utilisateurId = utilisateurCourant.id();
        VerificationMembreResponse reponse;
        try {
            reponse = pharmacieClient.verifierMembre(pharmacieId, utilisateurId);   // appel HTTP synchrone
        } catch (FeignException.NotFound e) {                                        // pharmacy a répondu 404
            throw new RessourceIntrouvableException("Pharmacie " + pharmacieId + " introuvable");
        } catch (RuntimeException e) {                                               // pharmacy éteint ou en erreur
            throw new ServiceIndisponibleException("Le service des pharmacies ne répond pas, réessayez plus tard");
        }
        if (!reponse.membreActif()) {
            throw new AccesInterditException("Vous n'êtes pas membre de la pharmacie " + pharmacieId);
        }
    }
}