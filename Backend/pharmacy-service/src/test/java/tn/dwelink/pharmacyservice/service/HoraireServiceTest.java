package tn.dwelink.pharmacyservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.LocalTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tn.dwelink.pharmacyservice.dto.HoraireRequest;
import tn.dwelink.pharmacyservice.entity.Pharmacie;
import tn.dwelink.pharmacyservice.enums.JourSemaine;
import tn.dwelink.pharmacyservice.exception.RequeteInvalideException;
import tn.dwelink.pharmacyservice.repository.HoraireRepository;
import tn.dwelink.pharmacyservice.repository.PharmacieRepository;

class HoraireServiceTest {

    private final PharmacieService pharmacieService = mock(PharmacieService.class);
    private final HoraireService service = new HoraireService(
            pharmacieService, mock(PharmacieRepository.class), mock(HoraireRepository.class));

    @BeforeEach
    void preparer() {
        when(pharmacieService.charger(1L)).thenReturn(Pharmacie.builder().id(1L).build());
    }

    @Test
    void refuseDeuxCreneauxSuperposesLeMemeJour() {
        List<HoraireRequest> horaires = List.of(
                horaire(JourSemaine.LUNDI, "12:00", "18:00"), horaire(JourSemaine.LUNDI, "08:00", "14:00"));
        assertThatThrownBy(() -> service.remplacer(1L, horaires, 2L))
                .isInstanceOf(RequeteInvalideException.class)
                .hasMessage("Les horaires du LUNDI se chevauchent");
    }

    @Test
    void accepteUneCoupureEtLesMemesHeuresUnAutreJour() {
        List<HoraireRequest> horaires = List.of(
                horaire(JourSemaine.LUNDI, "08:00", "12:00"), horaire(JourSemaine.LUNDI, "12:00", "18:00"),
                horaire(JourSemaine.MARDI, "08:00", "12:00"));
        assertThat(service.remplacer(1L, horaires, 2L)).hasSize(3);
    }

    private static HoraireRequest horaire(JourSemaine jour, String ouverture, String fermeture) {
        return new HoraireRequest(jour, LocalTime.parse(ouverture), LocalTime.parse(fermeture));
    }
}
