package tn.dwelink.donationservice.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tn.dwelink.donationservice.client.MedicamentResponse;
import tn.dwelink.donationservice.client.PharmacieResponse;
import tn.dwelink.donationservice.entity.Don;
import tn.dwelink.donationservice.enums.StatutDon;
import tn.dwelink.donationservice.producteur.EvenementDon;
import tn.dwelink.donationservice.producteur.TypeEvenementDon;
import tn.dwelink.donationservice.repository.DonRepository;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DonServiceImplTest {

    @Mock
    private DonRepository donRepository;
    @Mock
    private DonValidationService donValidationService;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    @InjectMocks
    private DonServiceImpl donService;

    @Test
    void addDon_publieUnEvenementPourLeTitulaire() {
        when(donValidationService.verifierMedicament(4L))
                .thenReturn(new MedicamentResponse(4L, "Clamoxyl 1g", true, "ACTIF"));
        when(donValidationService.verifierPharmacie(1L))
                .thenReturn(new PharmacieResponse(1L, "Pharmacie Bourguiba", "VALIDEE", 2L));
        when(donRepository.save(any(Don.class))).thenAnswer(appel -> appel.getArgument(0));

        donService.addDon(don());

        EvenementDon evenement = evenementPublie();
        assertEquals(TypeEvenementDon.DON_PROPOSE, evenement.type());
        assertEquals(2L, evenement.destinataireId());
        assertEquals("Clamoxyl 1g", evenement.nomMedicament());
        assertEquals("Pharmacie Bourguiba", evenement.nomPharmacie());
    }

    @Test
    void prendreDecision_publieUnEvenementPourLeDonateur() {
        when(donRepository.findByIdForUpdate(7L)).thenReturn(Optional.of(don()));
        when(donRepository.save(any(Don.class))).thenAnswer(appel -> appel.getArgument(0));

        donService.prendreDecision(7L, StatutDon.REFUSE, 2L);

        EvenementDon evenement = evenementPublie();
        assertEquals(TypeEvenementDon.DON_REFUSE, evenement.type());
        assertEquals(11L, evenement.destinataireId());
    }

    @Test
    void addDon_accepteUnNomLibreSansAppelerLeCatalogue() {
        when(donValidationService.verifierPharmacie(1L))
                .thenReturn(new PharmacieResponse(1L, "Pharmacie Bourguiba", "VALIDEE", 2L));
        when(donRepository.save(any(Don.class))).thenAnswer(appel -> appel.getArgument(0));

        Don don = donHorsCatalogue("  Vitamine C 500  ");
        assertEquals("Vitamine C 500", donService.addDon(don).getNomMedicament());

        assertEquals("Vitamine C 500", evenementPublie().nomMedicament());
        verify(donValidationService, never()).verifierMedicament(any());
    }

    @Test
    void addDon_ignoreLeNomLibreSiLeMedicamentVientDuCatalogue() {
        when(donValidationService.verifierMedicament(4L))
                .thenReturn(new MedicamentResponse(4L, "Clamoxyl 1g", true, "ACTIF"));
        when(donValidationService.verifierPharmacie(1L))
                .thenReturn(new PharmacieResponse(1L, "Pharmacie Bourguiba", "VALIDEE", 2L));
        when(donRepository.save(any(Don.class))).thenAnswer(appel -> appel.getArgument(0));

        Don don = don();
        don.setNomMedicament("Autre nom");
        assertNull(donService.addDon(don).getNomMedicament());
    }

    @Test
    void addDon_refuseUnDonSansMedicamentNiNom() {
        for (String nom : new String[]{null, "   "}) {
            ResponseStatusException erreur = assertThrows(ResponseStatusException.class,
                    () -> donService.addDon(donHorsCatalogue(nom)));
            assertEquals(HttpStatus.BAD_REQUEST, erreur.getStatusCode());
            assertEquals("Choisissez un médicament de la liste ou écrivez son nom", erreur.getReason());
        }
    }

    @Test
    void addDon_refuseUnNomTropCourtOuTropLong() {
        for (String nom : new String[]{"A", "x".repeat(121)}) {
            ResponseStatusException erreur = assertThrows(ResponseStatusException.class,
                    () -> donService.addDon(donHorsCatalogue(nom)));
            assertEquals(HttpStatus.BAD_REQUEST, erreur.getStatusCode());
        }
    }

    @Test
    void marquerRecu_accepteUnDonHorsCatalogue() {
        Don don = donHorsCatalogue("Vitamine C 500");
        don.setStatut(StatutDon.ACCEPTE);
        when(donRepository.findByIdForUpdate(7L)).thenReturn(Optional.of(don));
        when(donRepository.save(any(Don.class))).thenAnswer(appel -> appel.getArgument(0));

        assertEquals(StatutDon.RECU, donService.marquerRecu(7L, 2L).getStatut());
        verify(donValidationService, never()).verifierMedicament(any());
    }

    private static Don donHorsCatalogue(String nom) {
        Don don = don();
        don.setMedicamentId(null);
        don.setNomMedicament(nom);
        return don;
    }

    private EvenementDon evenementPublie() {
        ArgumentCaptor<EvenementDon> capture = ArgumentCaptor.forClass(EvenementDon.class);
        verify(eventPublisher).publishEvent(capture.capture());
        return capture.getValue();
    }

    private static Don don() {
        Don don = new Don();
        don.setId(7L);
        don.setDonateurId(11L);
        don.setPharmacieId(1L);
        don.setMedicamentId(4L);
        don.setQuantite(12);
        don.setStatut(StatutDon.EN_ATTENTE);
        return don;
    }
}
