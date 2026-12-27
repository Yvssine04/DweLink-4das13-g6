package tn.dwelink.pharmacyservice.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import tn.dwelink.pharmacyservice.entity.Pharmacie;
import tn.dwelink.pharmacyservice.enums.StatutPharmacie;

public interface PharmacieRepository extends JpaRepository<Pharmacie, Long> {

    boolean existsByNumeroAutorisation(String numeroAutorisation);

    List<Pharmacie> findByStatut(StatutPharmacie statut);

    List<Pharmacie> findByStatutOrderByIdDesc(StatutPharmacie statut);

    List<Pharmacie> findAllByOrderByIdDesc();

    List<Pharmacie> findByVilleIgnoreCaseAndStatut(String ville, StatutPharmacie statut);

    long countByStatut(StatutPharmacie statut);

    /** Nombre de pharmacies par ville, sans distinguer les majuscules ("Tunis" et "tunis" comptent ensemble). */
    @Query("""
            select min(p.ville) as ville, count(p) as nombre
            from Pharmacie p
            group by lower(p.ville)
            order by count(p) desc, min(p.ville)
            """)
    List<NombreParVille> compterParVille();

    interface NombreParVille {

        String getVille();

        long getNombre();
    }
}
