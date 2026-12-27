package tn.dwelink.donationservice.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import tn.dwelink.donationservice.entity.Don;
import tn.dwelink.donationservice.enums.StatutDon;

import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;

public interface DonRepository extends JpaRepository<Don, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT d FROM Don d WHERE d.id = :id")
    Optional<Don> findByIdForUpdate(@Param("id") Long id);

    List<Don> findByDonateurId(Long donateurId);
    Page<Don> findByPharmacieId(Long pharmacieId, Pageable pageable);
    Page<Don> findByStatut(StatutDon statut, Pageable pageable);
    Page<Don> findByPharmacieIdAndStatut(Long pharmacieId, StatutDon statut, Pageable pageable);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Don d SET d.statut = :nouveauStatut WHERE d.medicamentId = :medicamentId AND d.statut IN :statuts")
    int annulerDonsParMedicament(
            @Param("medicamentId") Long medicamentId,
            @Param("statuts") List<StatutDon> statuts,
            @Param("nouveauStatut") StatutDon nouveauStatut);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Don d SET d.statut = :nouveauStatut WHERE d.pharmacieId = :pharmacieId AND d.statut = :ancienStatut")
    int annulerDonsParPharmacie(
            @Param("pharmacieId") Long pharmacieId,
            @Param("ancienStatut") StatutDon ancienStatut,
            @Param("nouveauStatut") StatutDon nouveauStatut);
}
