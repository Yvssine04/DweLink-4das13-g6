package tn.dwelink.inventoryservice.repository;

import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;
import tn.dwelink.inventoryservice.document.MouvementStock;
import tn.dwelink.inventoryservice.enums.TypeMouvement;

public interface MouvementStockRepository extends MongoRepository<MouvementStock, String> {

    List<MouvementStock> findByArticleStockIdOrderByDateMouvementDesc(String articleStockId);
    boolean existsByTypeAndReferenceId(TypeMouvement type, Long referenceId);
    // Les mouvements RESERVATION d'une réservation : quels lots, combien de boîtes
    List<MouvementStock> findByTypeAndReferenceId(TypeMouvement type, Long referenceId);
}