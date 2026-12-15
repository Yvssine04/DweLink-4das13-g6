package tn.dwelink.notificationservice.service;

import static org.springframework.data.mongodb.core.aggregation.Aggregation.group;
import static org.springframework.data.mongodb.core.aggregation.Aggregation.newAggregation;
import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Service;
import tn.dwelink.notificationservice.dto.StatistiquesNotificationsResponse;
import tn.dwelink.notificationservice.dto.StatistiquesNotificationsResponse.NombreParJour;
import tn.dwelink.notificationservice.enums.StatutEnvoi;
import tn.dwelink.notificationservice.modele.Notification;

@Service
@RequiredArgsConstructor
public class StatistiqueService {

    private static final int NOMBRE_DE_JOURS = 7;

    private final MongoTemplate mongoTemplate;

    public StatistiquesNotificationsResponse calculer() {
        // Un statut sans notification apparaît avec la valeur 0
        Map<StatutEnvoi, Long> parStatutEnvoi = new EnumMap<>(StatutEnvoi.class);
        for (StatutEnvoi statut : StatutEnvoi.values()) {
            parStatutEnvoi.put(statut,
                    mongoTemplate.count(query(where("statutEnvoi").is(statut)), Notification.class));
        }
        return new StatistiquesNotificationsResponse(
                mongoTemplate.count(query(where("_id").exists(true)), Notification.class),
                mongoTemplate.count(query(where("lue").is(false)), Notification.class),
                compterParType(),
                parStatutEnvoi,
                septDerniersJours());
    }

    /** Du type le plus fréquent au moins fréquent. */
    private Map<String, Long> compterParType() {
        List<NombreParType> lignes = mongoTemplate.aggregate(
                newAggregation(group("type").count().as("nombre")), Notification.class, NombreParType.class)
                .getMappedResults();
        Map<String, Long> parType = new LinkedHashMap<>();
        lignes.stream()
                .sorted(Comparator.comparingLong(NombreParType::nombre).reversed())
                .forEach(l -> parType.put(String.valueOf(l.id()), l.nombre()));
        return parType;
    }

    /** Un jour sans notification apparaît avec la valeur 0. */
    private List<NombreParJour> septDerniersJours() {
        LocalDate premierJour = LocalDate.now().minusDays(NOMBRE_DE_JOURS - 1);
        return IntStream.range(0, NOMBRE_DE_JOURS)
                .mapToObj(premierJour::plusDays)
                .map(jour -> new NombreParJour(jour, mongoTemplate.count(
                        query(where("dateCreation").gte(jour.atStartOfDay()).lt(jour.plusDays(1).atStartOfDay())),
                        Notification.class)))
                .toList();
    }

    /** Résultat de l'agrégation : id contient le type. */
    private record NombreParType(String id, long nombre) {
    }
}
