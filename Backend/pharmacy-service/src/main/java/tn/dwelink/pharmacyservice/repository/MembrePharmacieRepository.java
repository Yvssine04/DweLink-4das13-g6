package tn.dwelink.pharmacyservice.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import tn.dwelink.pharmacyservice.entity.MembrePharmacie;
import tn.dwelink.pharmacyservice.enums.RoleMembre;
import tn.dwelink.pharmacyservice.enums.StatutMembre;

public interface MembrePharmacieRepository extends JpaRepository<MembrePharmacie, Long> {

    Optional<MembrePharmacie> findByPharmacieIdAndUtilisateurId(Long pharmacieId, Long utilisateurId);

    boolean existsByPharmacieIdAndUtilisateurIdAndStatut(Long pharmacieId, Long utilisateurId, StatutMembre statut);

    boolean existsByPharmacieIdAndUtilisateurIdAndRoleAndStatut(Long pharmacieId, Long utilisateurId, RoleMembre role, StatutMembre statut);

    List<MembrePharmacie> findByUtilisateurId(Long utilisateurId);

    /** De la pharmacie la plus récente à la plus ancienne, chargée dans la même requête. */
    @EntityGraph(attributePaths = "pharmacie")
    List<MembrePharmacie> findByUtilisateurIdAndStatutInOrderByPharmacieIdDesc(Long utilisateurId, Collection<StatutMembre> statuts);

    long countByStatut(StatutMembre statut);
}
