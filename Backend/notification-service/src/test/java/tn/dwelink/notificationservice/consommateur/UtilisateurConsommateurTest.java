package tn.dwelink.notificationservice.consommateur;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import java.util.List;
import org.junit.jupiter.api.Test;
import tn.dwelink.notificationservice.service.NotificationService;

class UtilisateurConsommateurTest {

    private static final List<Long> ADMINS = List.of(1L, 9L);

    private final NotificationService notificationService = mock(NotificationService.class);
    private final UtilisateurConsommateur consommateur = new UtilisateurConsommateur(notificationService, ADMINS);

    @Test
    void inscription_previentTousLesAdministrateurs() {
        consommateur.recevoir(evenement("UTILISATEUR_INSCRIT", "DONATEUR", "ACTIF", null));

        verify(notificationService).enregistrerEnvoyees(eq(ADMINS), eq("UTILISATEUR"), eq("Nouvel utilisateur"),
                contains("Nour Gharbi (nour@test.tn) vient de créer un compte donateur"));
    }

    @Test
    void demandeDeposee_previentTousLesAdministrateurs() {
        consommateur.recevoir(evenement("DEMANDE_PHARMACIEN_DEPOSEE", "PATIENT", "DEPOSEE", null));

        verify(notificationService).enregistrerEnvoyees(eq(ADMINS), eq("DEMANDE_PHARMACIEN"),
                eq("Nouvelle demande pharmacien"), contains("Nour Gharbi"));
    }

    @Test
    void decision_previentLeDemandeurAvecLeCommentaire() {
        consommateur.recevoir(evenement("DEMANDE_PHARMACIEN_DECIDEE", "PHARMACIEN", "APPROUVEE", null));
        consommateur.recevoir(evenement("DEMANDE_PHARMACIEN_DECIDEE", "PATIENT", "REFUSEE", "Diplôme illisible"));

        verify(notificationService).enregistrerEnvoyees(eq(List.of(5L)), eq("DEMANDE_PHARMACIEN"),
                eq("Demande pharmacien approuvée"), contains("reconnectez-vous"));
        verify(notificationService).enregistrerEnvoyees(eq(List.of(5L)), eq("DEMANDE_PHARMACIEN"),
                eq("Demande pharmacien refusée"), contains("Diplôme illisible"));
    }

    @Test
    void changementDeStatutDuCompte_estIgnore() {
        consommateur.recevoir(evenement("STATUT_COMPTE_MODIFIE", "PATIENT", "SUSPENDU", null));

        verify(notificationService, never()).enregistrerEnvoyees(any(), any(), any(), any());
    }

    private static EvenementUtilisateur evenement(String type, String role, String statut, String commentaire) {
        return new EvenementUtilisateur(type, 5L, "nour@test.tn", "Nour Gharbi", role, statut, commentaire, null);
    }
}
