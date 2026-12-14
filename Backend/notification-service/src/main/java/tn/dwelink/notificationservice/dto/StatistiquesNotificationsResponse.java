package tn.dwelink.notificationservice.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import tn.dwelink.notificationservice.enums.StatutEnvoi;

/** Chiffres du tableau de bord administrateur. septDerniersJours va du plus ancien à aujourd'hui. */
public record StatistiquesNotificationsResponse(
        long total,
        long nonLues,
        Map<String, Long> parType,
        Map<StatutEnvoi, Long> parStatutEnvoi,
        List<NombreParJour> septDerniersJours
) {

    public record NombreParJour(LocalDate jour, long nombre) {
    }
}
