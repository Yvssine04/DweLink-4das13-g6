package tn.dwelink.pharmacyservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import feign.FeignException;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tn.dwelink.pharmacyservice.client.UtilisateurClient;
import tn.dwelink.pharmacyservice.client.UtilisateurResponse;
import tn.dwelink.pharmacyservice.dto.MembreResponse;
import tn.dwelink.pharmacyservice.entity.MembrePharmacie;
import tn.dwelink.pharmacyservice.entity.Pharmacie;
import tn.dwelink.pharmacyservice.enums.RoleMembre;
import tn.dwelink.pharmacyservice.enums.StatutMembre;
import tn.dwelink.pharmacyservice.exception.ConflitException;
import tn.dwelink.pharmacyservice.repository.MembrePharmacieRepository;

class MembreServiceTest {

    private final PharmacieService pharmacieService = mock(PharmacieService.class);
    private final MembrePharmacieRepository membreRepository = mock(MembrePharmacieRepository.class);
    private final UtilisateurClient utilisateurClient = mock(UtilisateurClient.class);
    private final MembreService service = new MembreService(pharmacieService, membreRepository, utilisateurClient);
    private final Pharmacie pharmacie = Pharmacie.builder().id(1L).build();

    @BeforeEach
    void preparer() {
        pharmacie.getMembres().add(membre(1L, 2L, RoleMembre.TITULAIRE));
        pharmacie.getMembres().add(membre(2L, 4L, RoleMembre.ASSISTANT));
        when(pharmacieService.charger(1L)).thenReturn(pharmacie);
    }

    @Test
    void listeLesVraisNomsDuPlusRecentAuPlusAncien() {
        when(utilisateurClient.trouver(2L)).thenReturn(utilisateur(2L, "Sami", "Trabelsi"));
        when(utilisateurClient.trouver(4L)).thenReturn(utilisateur(4L, "Karim", "Mansour"));
        assertThat(service.lister(1L, 2L)).extracting(MembreResponse::nom).containsExactly("Mansour", "Trabelsi");
    }

    @Test
    void unUtilisateurIntrouvableNEmpechePasLesAutresNoms() {
        when(utilisateurClient.trouver(2L)).thenThrow(mock(FeignException.NotFound.class));
        when(utilisateurClient.trouver(4L)).thenReturn(utilisateur(4L, "Karim", "Mansour"));
        assertThat(service.lister(1L, 2L)).extracting(MembreResponse::prenom).containsExactly("Karim", null);
    }

    @Test
    void uneSeuleTentativeSiUserServiceEstIndisponible() {
        when(utilisateurClient.trouver(any())).thenThrow(new RuntimeException("user-service injoignable"));
        List<MembreResponse> membres = service.lister(1L, 2L);
        assertThat(membres).hasSize(2).allMatch(m -> m.prenom() == null && m.nom() == null);
        verify(utilisateurClient, times(1)).trouver(any());
    }

    @Test
    void refuseDeRejoindreUnePharmacieNonValidee() {
        assertThatThrownBy(() -> service.demander(1L, 9L))
                .isInstanceOf(ConflitException.class)
                .hasMessage("On ne peut rejoindre qu'une pharmacie validée");
    }

    private MembrePharmacie membre(Long id, Long utilisateurId, RoleMembre role) {
        return MembrePharmacie.builder()
                .id(id).utilisateurId(utilisateurId).role(role).statut(StatutMembre.ACTIF).pharmacie(pharmacie).build();
    }

    private static UtilisateurResponse utilisateur(Long id, String prenom, String nom) {
        return new UtilisateurResponse(id, prenom + "@dwelink.tn", prenom, nom, "PHARMACIEN", "ACTIF");
    }
}
