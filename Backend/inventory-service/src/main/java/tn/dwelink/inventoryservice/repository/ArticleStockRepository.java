package tn.dwelink.inventoryservice.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;
import tn.dwelink.inventoryservice.document.ArticleStock;
import java.util.Collection;

public interface ArticleStockRepository extends MongoRepository<ArticleStock, String> {

    List<ArticleStock> findByPharmacieId(Long pharmacieId);

    boolean existsByPharmacieIdAndMedicamentId(Long pharmacieId, Long medicamentId);

    // Cherche l'article qui contient le lot : MongoDB regarde dans la liste "lots"
    Optional<ArticleStock> findByLotsId(String lotId);

    Optional<ArticleStock> findByPharmacieIdAndMedicamentId(Long pharmacieId, Long medicamentId);
    // Les articles de CE médicament dans une LISTE de pharmacies
    List<ArticleStock> findByMedicamentIdAndPharmacieIdIn(Long medicamentId, Collection<Long> pharmacieIds);
    List<ArticleStock> findByMedicamentId(Long medicamentId);
}