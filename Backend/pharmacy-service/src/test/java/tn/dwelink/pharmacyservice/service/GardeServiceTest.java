package tn.dwelink.pharmacyservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tn.dwelink.pharmacyservice.dto.GardeRequest;
import tn.dwelink.pharmacyservice.entity.Pharmacie;
import tn.dwelink.pharmacyservice.exception.ConflitException;
import tn.dwelink.pharmacyservice.exception.RequeteInvalideException;
import tn.dwelink.pharmacyservice.repository.GardeRepository;

class GardeServiceTest {

    private final PharmacieService pharmacieService = mock(PharmacieService.class);
    private final GardeRepository gardeRepository = mock(GardeRepository.class);
    private final GardeService service = new GardeService(pharmacieService, gardeRepository);
    private final LocalDateTime demain = LocalDateTime.now().plusDays(1);

    @BeforeEach
    void preparer() {
        when(pharmacieService.charger(1L)).thenReturn(Pharmacie.builder().id(1L).build());
        when(gardeRepository.save(any())).thenAnswer(appel -> appel.getArgument(0));
    }

    @Test
    void refuseUnDebutPasse() {
        GardeRequest requete = new GardeRequest(LocalDateTime.now().minusHours(1), demain);
        assertThatThrownBy(() -> service.ajouter(1L, requete, 2L))
                .isInstanceOf(RequeteInvalideException.class)
                .hasMessage("Une garde ne peut pas commencer dans le passé");
    }

    @Test
    void refuseUneFinAvantLeDebut() {
        GardeRequest requete = new GardeRequest(demain, demain.minusHours(1));
        assertThatThrownBy(() -> service.ajouter(1L, requete, 2L)).isInstanceOf(RequeteInvalideException.class);
    }

    @Test
    void refuseUnChevauchement() {
        when(gardeRepository.existsByPharmacieIdAndDebutLessThanAndFinGreaterThan(eq(1L), any(), any())).thenReturn(true);
        GardeRequest requete = new GardeRequest(demain, demain.plusHours(12));
        assertThatThrownBy(() -> service.ajouter(1L, requete, 2L)).isInstanceOf(ConflitException.class);
    }

    @Test
    void accepteUneGardeFuture() {
        GardeRequest requete = new GardeRequest(demain, demain.plusHours(12));
        assertThat(service.ajouter(1L, requete, 2L).debut()).isEqualTo(demain);
    }
}
