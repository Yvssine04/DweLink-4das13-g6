package com.dwelink.reservation.service;

import com.dwelink.reservation.client.CatalogueClient;
import com.dwelink.reservation.client.ContactPatientResponse;
import com.dwelink.reservation.client.MedicamentResponse;
import com.dwelink.reservation.client.PharmacieClient;
import com.dwelink.reservation.client.PharmacieResponse;
import com.dwelink.reservation.client.ReservationStockRequest;
import com.dwelink.reservation.client.ReservationStockResponse;
import com.dwelink.reservation.client.StockClient;
import com.dwelink.reservation.client.UtilisateurClient;
import com.dwelink.reservation.client.VerificationMembreResponse;
import com.dwelink.reservation.dto.request.CreerReservationRequest;
import com.dwelink.reservation.dto.request.LigneReservationRequest;
import com.dwelink.reservation.dto.response.HistoriqueStatutResponse;
import com.dwelink.reservation.dto.response.LigneReservationResponse;
import com.dwelink.reservation.dto.response.ReservationResponse;
import com.dwelink.reservation.entity.HistoriqueStatutReservation;
import com.dwelink.reservation.entity.LigneReservation;
import com.dwelink.reservation.entity.Reservation;
import com.dwelink.reservation.enums.StatutReservation;
import com.dwelink.reservation.exception.AccesInterditException;
import com.dwelink.reservation.exception.ConflitException;
import com.dwelink.reservation.exception.ReponseDistanteInvalideException;
import com.dwelink.reservation.exception.ReservationIntrouvableException;
import com.dwelink.reservation.exception.RessourceIntrouvableException;
import com.dwelink.reservation.exception.ServiceIndisponibleException;
import com.dwelink.reservation.producteur.EvenementReservation;
import com.dwelink.reservation.producteur.ReservationProducteur;
import com.dwelink.reservation.producteur.TypeEvenementReservation;
import com.dwelink.reservation.repository.ReservationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import feign.FeignException;
import feign.codec.DecodeException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.ThreadLocalRandom;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Supplier;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReservationService {

    private static final int MAX_RESERVATIONS_ACTIVES = 3;
    private static final String STATUT_PHARMACIE_VALIDEE = "VALIDEE";
    private static final String STATUT_MEDICAMENT_RETIRE = "RETIRE";
    private static final List<StatutReservation> STATUTS_ACTIFS = List.of(
            StatutReservation.EN_ATTENTE,
            StatutReservation.CONFIRMEE
    );
    private static final DateTimeFormatter FORMAT_DATE_REFERENCE = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final ReservationRepository reservationRepository;
    private final CatalogueClient catalogueClient;
    private final PharmacieClient pharmacieClient;
    private final StockClient stockClient;
    private final UtilisateurClient utilisateurClient;
    private final ReservationProducteur reservationProducteur;
    private final ApplicationEventPublisher evenements;
    private final ObjectMapper objectMapper;

    @Transactional
    public ReservationResponse creer(Long patientId, CreerReservationRequest request) {
        long actives = reservationRepository.countByPatientIdAndStatutIn(patientId, STATUTS_ACTIFS);
        if (actives >= MAX_RESERVATIONS_ACTIVES) {
            throw new ConflitException("Un patient ne peut pas avoir plus de 3 réservations actives");

        }

        PharmacieResponse pharmacie = trouverPharmacie(request.pharmacieId());
        if (!STATUT_PHARMACIE_VALIDEE.equals(pharmacie.statut())) {
            throw new ConflitException("La pharmacie n'est pas validée");
        }

        Reservation reservation = new Reservation();
        reservation.setReference(genererReference());
        reservation.setPatientId(patientId);
        reservation.setPharmacieId(request.pharmacieId());
        for (LigneReservationRequest ligneRequest : request.lignes()) {
            MedicamentResponse medicament = trouverMedicament(ligneRequest.medicamentId());
            if (STATUT_MEDICAMENT_RETIRE.equals(medicament.statut())) {
                throw new ConflitException("Le médicament " + medicament.nomCommercial() + " est retiré du marché");
            }
            reservation.getLignes().add(toLigne(ligneRequest, medicament, reservation));
        }
        reservation.enregistrerCreation(patientId);
        Reservation enregistree = reservationRepository.saveAndFlush(reservation);
        enregistree.setReference("RES-" + enregistree.getId());

        ReservationStockResponse stockResponse = reserverStock(enregistree);
        try {
            Map<Long, BigDecimal> prixParMedicament = stockResponse.lignes().stream()
                    .collect(Collectors.toMap(
                            ReservationStockResponse.Ligne::medicamentId,
                            ReservationStockResponse.Ligne::prixUnitaire,
                            (a, b) -> a));
            for (LigneReservation ligne : enregistree.getLignes()) {
                BigDecimal prix = prixParMedicament.get(ligne.getMedicamentId());
                if (prix == null) {
                    throw new ReponseDistanteInvalideException(
                            "Prix unitaire manquant dans la réponse de inventory-service pour le médicament "
                                    + ligne.getMedicamentId(), null);
                }
                ligne.setPrixUnitaire(prix);
            }
            enregistree = reservationRepository.saveAndFlush(enregistree);
            evenements.publishEvent(EvenementReservation.de(
                    TypeEvenementReservation.RESERVATION_CREEE, enregistree, null, pharmacie.titulaireId()));
            return toResponse(enregistree);
        } catch (RuntimeException ex) {
            reservationProducteur.envoyer(EvenementReservation.de(
                    TypeEvenementReservation.RESERVATION_ANNULEE,
                    enregistree,
                    "Erreur lors de la finalisation de la réservation"));
            throw ex;
        }
    }

    @Transactional(readOnly = true)
    public ReservationResponse trouverPourPatient(Long id, Long patientId) {
        Reservation reservation = trouver(id);
        verifierProprietaire(reservation, patientId);
        return toResponse(reservation);
    }

    @Transactional(readOnly = true)
    public ReservationResponse trouver(Long id, Long utilisateurId, boolean estPatient, boolean estPharmacien) {
        Reservation reservation = trouver(id);
        verifierAccesConsultation(reservation, utilisateurId, estPatient, estPharmacien);
        return toResponse(reservation);
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> mesReservations(Long patientId, StatutReservation statut) {
        List<Reservation> reservations = statut == null
                ? reservationRepository.findByPatientIdOrderByDateCreationDesc(patientId)
                : reservationRepository.findByPatientIdAndStatutOrderByDateCreationDesc(patientId, statut);
        return reservations.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> reservationsPharmacie(Long pharmacienId, Long pharmacieId, StatutReservation statut) {
        verifierMembreActif(pharmacieId, pharmacienId);
        List<Reservation> reservations = statut == null
                ? reservationRepository.findByPharmacieIdOrderByDateCreationDesc(pharmacieId)
                : reservationRepository.findByPharmacieIdAndStatutOrderByDateCreationDesc(pharmacieId, statut);
        return reservations.stream().map(this::toResponse).toList();
    }

    @Transactional
    public ReservationResponse confirmer(Long id, Long pharmacienId) {
        Reservation reservation = trouver(id);
        verifierMembreActif(reservation.getPharmacieId(), pharmacienId);
        reservation.confirmer(pharmacienId);
        evenements.publishEvent(EvenementReservation.de(TypeEvenementReservation.RESERVATION_CONFIRMEE, reservation, null));
        return toResponse(reservation);
    }

    @Transactional
    public ReservationResponse refuser(Long id, Long pharmacienId, String motif) {
        Reservation reservation = trouver(id);
        verifierMembreActif(reservation.getPharmacieId(), pharmacienId);
        reservation.refuser(pharmacienId, motif);
        evenements.publishEvent(EvenementReservation.de(TypeEvenementReservation.RESERVATION_REFUSEE, reservation, motif.trim()));
        return toResponse(reservation);
    }

    @Transactional
    public ReservationResponse annuler(Long id, Long patientId) {
        Reservation reservation = trouver(id);
        verifierProprietaire(reservation, patientId);
        reservation.annuler(patientId);
        evenements.publishEvent(EvenementReservation.de(TypeEvenementReservation.RESERVATION_ANNULEE, reservation, null));
        return toResponse(reservation);
    }

    @Transactional
    public ReservationResponse terminer(Long id, Long pharmacienId, String codeRetrait) {
        Reservation reservation = trouver(id);
        verifierMembreActif(reservation.getPharmacieId(), pharmacienId);
        reservation.terminer(codeRetrait);
        HistoriqueStatutReservation dernier = reservation.getHistorique().get(reservation.getHistorique().size() - 1);
        dernier.setActeurId(pharmacienId);
        evenements.publishEvent(EvenementReservation.de(TypeEvenementReservation.RESERVATION_TERMINEE, reservation, null));
        return toResponse(reservation);
    }

    @Transactional(readOnly = true)
    public List<HistoriqueStatutResponse> historique(Long id, Long utilisateurId, boolean estPatient, boolean estPharmacien) {
        Reservation reservation = trouver(id);
        verifierAccesConsultation(reservation, utilisateurId, estPatient, estPharmacien);
        return reservation.getHistorique().stream().map(HistoriqueStatutResponse::from).toList();
    }

    /** Coordonnées du patient, réservées aux membres actifs de la pharmacie qui a reçu la réservation. */
    @Transactional(readOnly = true)
    public ContactPatientResponse contactPatient(Long id, Long pharmacienId) {
        Reservation reservation = trouver(id);
        verifierMembreActif(reservation.getPharmacieId(), pharmacienId);
        return appelerService("user-service", "Patient introuvable : " + reservation.getPatientId(),
                () -> utilisateurClient.trouverContact(reservation.getPatientId()));
    }

    @Scheduled(fixedRate = 60_000)
    @Transactional
    public void expirerEcheances() {
        LocalDateTime maintenant = LocalDateTime.now();
        List<Reservation> enAttente = reservationRepository
                .findByStatutAndDateLimiteReponseLessThanEqual(StatutReservation.EN_ATTENTE, maintenant);
        List<Reservation> confirmees = reservationRepository
                .findByStatutAndDateLimiteRetraitLessThanEqual(StatutReservation.CONFIRMEE, maintenant);
        int expirees = 0;
        for (Reservation reservation : enAttente) {
            reservation.expirer();
            evenements.publishEvent(EvenementReservation.de(
                    TypeEvenementReservation.RESERVATION_EXPIREE, reservation, "Délai de réponse de la pharmacie dépassé"));
            expirees++;
        }
        for (Reservation reservation : confirmees) {
            reservation.expirer();
            evenements.publishEvent(EvenementReservation.de(
                    TypeEvenementReservation.RESERVATION_EXPIREE, reservation, "Délai de retrait dépassé"));
            expirees++;
        }
        if (expirees > 0) {
            log.info("{} réservation(s) expirée(s)", expirees);
        }
    }

    @Transactional
    public void refuserParMedicamentRetire(Long medicamentId) {
        List<Reservation> reservations = reservationRepository
                .findDistinctByStatutAndLignesMedicamentId(StatutReservation.EN_ATTENTE, medicamentId);
        String motif = "Médicament retiré du marché";
        for (Reservation reservation : reservations) {
            reservation.refuserParSysteme(motif);
            evenements.publishEvent(EvenementReservation.de(
                    TypeEvenementReservation.RESERVATION_REFUSEE, reservation, motif));
        }
        if (!reservations.isEmpty()) {
            log.info("{} réservation(s) refusée(s) suite au retrait du médicament {}", reservations.size(), medicamentId);
        }
    }

    @Transactional
    public void annulerParPharmacieSuspendue(Long pharmacieId) {
        List<Reservation> reservations = reservationRepository
                .findByPharmacieIdAndStatutIn(pharmacieId, STATUTS_ACTIFS);
        String motif = "Pharmacie suspendue";
        for (Reservation reservation : reservations) {
            reservation.annulerParSysteme(motif);
            evenements.publishEvent(EvenementReservation.de(
                    TypeEvenementReservation.RESERVATION_ANNULEE, reservation, motif));
        }
        if (!reservations.isEmpty()) {
            log.info("{} réservation(s) annulée(s) suite à la suspension de la pharmacie {}", reservations.size(), pharmacieId);
        }
    }

    private Reservation trouver(Long id) {
        return reservationRepository.findById(id)
                .orElseThrow(() -> new ReservationIntrouvableException("Réservation introuvable"));
    }

    private void verifierProprietaire(Reservation reservation, Long patientId) {
        if (!reservation.getPatientId().equals(patientId)) {
            throw new AccesInterditException("Vous n'êtes pas autorisé à accéder à cette réservation");
        }
    }

    private void verifierAccesConsultation(Reservation reservation, Long utilisateurId,
                                           boolean estPatient, boolean estPharmacien) {
        if (estPatient && reservation.getPatientId().equals(utilisateurId)) {
            return;
        }
        if (estPharmacien) {
            verifierMembreActif(reservation.getPharmacieId(), utilisateurId);
            return;
        }
        throw new AccesInterditException("Vous n'êtes pas autorisé à accéder à cette réservation");
    }

    private PharmacieResponse trouverPharmacie(Long pharmacieId) {
        return appelerService("pharmacy-service", "Pharmacie introuvable : " + pharmacieId,
                () -> pharmacieClient.trouver(pharmacieId));
    }

    private MedicamentResponse trouverMedicament(Long medicamentId) {
        return appelerService("catalog-service", "Médicament introuvable : " + medicamentId,
                () -> catalogueClient.trouver(medicamentId));
    }

    private void verifierMembreActif(Long pharmacieId, Long pharmacienId) {
        if (pharmacienId == null) {
            throw new AccesInterditException("Vous n'êtes pas autorisé à consulter ces réservations");
        }
        VerificationMembreResponse verification = appelerService("pharmacy-service",
                "Pharmacie introuvable : " + pharmacieId,
                () -> pharmacieClient.verifierMembre(pharmacieId, pharmacienId));
        if (!verification.membreActif()) {
            throw new AccesInterditException("Vous n'êtes pas membre actif de cette pharmacie");
        }
    }

    private <T> T appelerService(String nomService, String message404, Supplier<T> appel) {
        try {
            return appel.get();
        } catch (RuntimeException e) {
            if (causeDeType(e, FeignException.Conflict.class)) {
                throw new ConflitException(extraireMessageConflit(e, "Conflit signalé par " + nomService));
            }
            if (causeDeType(e, FeignException.NotFound.class)) {
                throw new RessourceIntrouvableException(message404);
            }
            if (causeDeType(e, DecodeException.class)) {
                log.error("Réponse illisible de {} : {}", nomService, causeRacine(e));
                throw new ReponseDistanteInvalideException("Réponse invalide de " + nomService, e);
            }
            log.warn("Appel à {} impossible : {}", nomService, causeRacine(e));
            throw new ServiceIndisponibleException("Service " + nomService + " indisponible, réessayez plus tard", e);
        }
    }

    private ReservationStockResponse reserverStock(Reservation reservation) {
        List<ReservationStockRequest.Ligne> lignes = reservation.getLignes().stream()
                .map(l -> new ReservationStockRequest.Ligne(l.getMedicamentId(), l.getQuantite()))
                .toList();
        ReservationStockRequest stockRequest = new ReservationStockRequest(
                reservation.getId(), reservation.getPharmacieId(), lignes);
        return appelerService("inventory-service", "Article en stock introuvable",
                () -> stockClient.reserver(stockRequest));
    }

    private String extraireMessageConflit(Throwable e, String defaut) {
        for (Throwable t = e; t != null; t = t.getCause()) {
            if (t instanceof FeignException.Conflict conflict) {
                String body = conflict.contentUTF8();
                if (body != null && !body.isBlank()) {
                    try {
                        JsonNode node = objectMapper.readTree(body);
                        if (node.hasNonNull("message")) {
                            return node.get("message").asText();
                        }
                    } catch (Exception ignored) {
                    }
                }
            }
        }
        return defaut;
    }

    private static boolean causeDeType(Throwable e, Class<? extends Throwable> type) {
        for (Throwable t = e; t != null; t = t.getCause()) {
            if (type.isInstance(t)) {
                return true;
            }
        }
        return false;
    }

    private static String causeRacine(Throwable e) {
        Throwable t = e;
        while (t.getCause() != null && t.getCause() != t) {
            t = t.getCause();
        }
        return t.getClass().getSimpleName() + (t.getMessage() != null ? " (" + t.getMessage() + ")" : "");
    }

    private String genererReference() {
        String date = LocalDate.now().format(FORMAT_DATE_REFERENCE);
        String reference;
        do {
            int numero = ThreadLocalRandom.current().nextInt(1000, 10000);
            reference = "RES-" + date + "-" + numero;
        } while (reservationRepository.existsByReference(reference));
        return reference;
    }

    private LigneReservation toLigne(LigneReservationRequest request, MedicamentResponse medicament, Reservation reservation) {
        LigneReservation ligne = new LigneReservation();
        ligne.setMedicamentId(request.medicamentId());
        ligne.setNomMedicament(medicament.nomCommercial());
        ligne.setQuantite(request.quantite());
        ligne.setPrixUnitaire(BigDecimal.ZERO);
        ligne.setOrdonnanceRequise(Boolean.TRUE.equals(medicament.ordonnanceRequise()));
        ligne.setReservation(reservation);
        return ligne;
    }

    private ReservationResponse toResponse(Reservation reservation) {
        List<LigneReservationResponse> lignes = reservation.getLignes().stream()
                .map(LigneReservationResponse::from)
                .toList();
        return ReservationResponse.from(reservation, lignes);
    }
}
