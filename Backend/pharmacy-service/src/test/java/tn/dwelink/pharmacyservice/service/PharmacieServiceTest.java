package tn.dwelink.pharmacyservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.context.ApplicationEventPublisher;
import tn.dwelink.pharmacyservice.client.UtilisateurClient;
import tn.dwelink.pharmacyservice.client.UtilisateurResponse;
import tn.dwelink.pharmacyservice.entity.Pharmacie;
import tn.dwelink.pharmacyservice.enums.StatutPharmacie;
import tn.dwelink.pharmacyservice.exception.ConflitException;
import tn.dwelink.pharmacyservice.repository.GardeRepository;
import tn.dwelink.pharmacyservice.repository.MembrePharmacieRepository;
import tn.dwelink.pharmacyservice.repository.PharmacieRepository;

class PharmacieServiceTest {

    private static final long ADMIN = 1L;

    private final PharmacieRepository pharmacieRepository = mock(PharmacieRepository.class);
    private final UtilisateurClient utilisateurClient = mock(UtilisateurClient.class);
    private final PharmacieService service = new PharmacieService(pharmacieRepository,
            mock(MembrePharmacieRepository.class), mock(GardeRepository.class), utilisateurClient,
            mock(ApplicationEventPublisher.class));

    @BeforeEach
    void preparer() {
        when(utilisateurClient.trouver(ADMIN)).thenReturn(
                new UtilisateurResponse(ADMIN, "admin@dwelink.tn", "Admin", "DweLink", "ADMINISTRATEUR", "ACTIF"));
    }

    @ParameterizedTest
    @CsvSource({"EN_ATTENTE,VALIDEE", "EN_ATTENTE,SUSPENDUE", "VALIDEE,SUSPENDUE", "SUSPENDUE,VALIDEE"})
    void accepteLesTransitionsPrevues(StatutPharmacie avant, StatutPharmacie apres) {
        avecStatut(avant);
        assertThat(service.changerStatut(1L, apres, ADMIN).statut()).isEqualTo(apres);
    }

    @ParameterizedTest
    @CsvSource({"VALIDEE,EN_ATTENTE", "SUSPENDUE,EN_ATTENTE", "VALIDEE,VALIDEE", "EN_ATTENTE,EN_ATTENTE"})
    void refuseLesAutresTransitions(StatutPharmacie avant, StatutPharmacie apres) {
        avecStatut(avant);
        assertThatThrownBy(() -> service.changerStatut(1L, apres, ADMIN))
                .isInstanceOf(ConflitException.class)
                .hasMessage("Transition de statut interdite : " + avant + " → " + apres);
    }

    /** Suspension d'un titulaire : une pharmacie déjà suspendue ne doit pas provoquer d'erreur. */
    @Test
    void leChangementInterneResteSansControle() {
        avecStatut(StatutPharmacie.SUSPENDUE);
        assertThat(service.changerStatut(1L, StatutPharmacie.SUSPENDUE).statut()).isEqualTo(StatutPharmacie.SUSPENDUE);
    }

    private void avecStatut(StatutPharmacie statut) {
        when(pharmacieRepository.findById(1L))
                .thenReturn(Optional.of(Pharmacie.builder().id(1L).statut(statut).build()));
    }
}
