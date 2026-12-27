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

class DonConsommateurTest {

    private final NotificationService notificationService = mock(NotificationService.class);
    private final DonConsommateur consommateur = new DonConsommateur(notificationService);

    @Test
    void donPropose_previentLeTitulaireDeLaPharmacie() {
        consommateur.recevoir(new EvenementDon("DON_PROPOSE", 7L, 2L, "Clamoxyl 1g", "Pharmacie Bourguiba", 12, null));

        verify(notificationService).enregistrerEnvoyees(eq(List.of(2L)), eq("DON"), eq("Nouveau don proposé"),
                contains("Don n° 7 : 12 boîte(s) de Clamoxyl 1g pour Pharmacie Bourguiba"));
    }

    @Test
    void decision_previentLeDonateur() {
        consommateur.recevoir(new EvenementDon("DON_ACCEPTE", 7L, 11L, null, null, 12, null));
        consommateur.recevoir(new EvenementDon("DON_REFUSE", 8L, 11L, null, null, 3, null));

        verify(notificationService).enregistrerEnvoyees(eq(List.of(11L)), eq("DON"), eq("Don accepté"), contains("Don n° 7"));
        verify(notificationService).enregistrerEnvoyees(eq(List.of(11L)), eq("DON"), eq("Don refusé"), contains("Don n° 8"));
    }

    @Test
    void sansDestinataire_neCreeAucuneNotification() {
        consommateur.recevoir(new EvenementDon("DON_PROPOSE", 7L, null, "Clamoxyl 1g", "Pharmacie Bourguiba", 12, null));

        verify(notificationService, never()).enregistrerEnvoyees(any(), any(), any(), any());
    }
}
