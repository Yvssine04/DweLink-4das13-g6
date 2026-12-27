package tn.dwelink.pharmacyservice.service;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import feign.FeignException;
import feign.codec.DecodeException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.dwelink.pharmacyservice.client.UtilisateurClient;
import tn.dwelink.pharmacyservice.client.UtilisateurResponse;
import tn.dwelink.pharmacyservice.dto.PharmacieMembreResponse;
import tn.dwelink.pharmacyservice.dto.PharmacieProcheResponse;
import tn.dwelink.pharmacyservice.dto.PharmacieRequest;
import tn.dwelink.pharmacyservice.dto.PharmacieResponse;
import tn.dwelink.pharmacyservice.entity.MembrePharmacie;
import tn.dwelink.pharmacyservice.entity.Pharmacie;
import tn.dwelink.pharmacyservice.enums.RoleMembre;
import tn.dwelink.pharmacyservice.enums.StatutMembre;
import tn.dwelink.pharmacyservice.enums.StatutPharmacie;
import tn.dwelink.pharmacyservice.exception.AccesInterditException;
import tn.dwelink.pharmacyservice.exception.ConflitException;
import tn.dwelink.pharmacyservice.exception.ReponseDistanteInvalideException;
import tn.dwelink.pharmacyservice.exception.RessourceIntrouvableException;
import tn.dwelink.pharmacyservice.exception.ServiceIndisponibleException;
import tn.dwelink.pharmacyservice.producteur.EvenementPharmacie;
import tn.dwelink.pharmacyservice.producteur.TypeEvenement;
import tn.dwelink.pharmacyservice.repository.GardeRepository;
import tn.dwelink.pharmacyservice.repository.MembrePharmacieRepository;
import tn.dwelink.pharmacyservice.repository.PharmacieRepository;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class PharmacieService {

    private static final double RAYON_TERRE_KM = 6371.0;
    private static final String ROLE_PHARMACIEN = "PHARMACIEN";
    private static final String ROLE_ADMINISTRATEUR = "ADMINISTRATEUR";
    private static final String STATUT_ACTIF = "ACTIF";

    /** Changements de statut permis à un administrateur. EN_ATTENTE → SUSPENDUE est un refus. */
    private static final Map<StatutPharmacie, Set<StatutPharmacie>> TRANSITIONS = Map.of(
            StatutPharmacie.EN_ATTENTE, Set.of(StatutPharmacie.VALIDEE, StatutPharmacie.SUSPENDUE),
            StatutPharmacie.VALIDEE, Set.of(StatutPharmacie.SUSPENDUE),
            StatutPharmacie.SUSPENDUE, Set.of(StatutPharmacie.VALIDEE));

    private final PharmacieRepository pharmacieRepository;
    private final MembrePharmacieRepository membreRepository;
    private final GardeRepository gardeRepository;
    private final UtilisateurClient utilisateurClient;
    private final ApplicationEventPublisher evenements;

    public PharmacieResponse creer(PharmacieRequest req, Long utilisateurId) {
        verifierPharmacienValide(utilisateurId);
        String numero = req.numeroAutorisation().trim();
        if (pharmacieRepository.existsByNumeroAutorisation(numero)) {
            throw new ConflitException("Numéro d'autorisation déjà utilisé : " + numero);
        }
        Pharmacie pharmacie = new Pharmacie();
        appliquer(pharmacie, req);
        pharmacie.setStatut(StatutPharmacie.EN_ATTENTE);

        MembrePharmacie titulaire = MembrePharmacie.builder()
                .utilisateurId(utilisateurId)
                .role(RoleMembre.TITULAIRE)
                .statut(StatutMembre.ACTIF)
                .pharmacie(pharmacie)
                .build();
        pharmacie.getMembres().add(titulaire);

        Pharmacie enregistree = pharmacieRepository.save(pharmacie);
        evenements.publishEvent(EvenementPharmacie.de(TypeEvenement.PHARMACIE_CREEE, enregistree));
        return PharmacieResponse.from(enregistree);
    }

    /** Le nom du titulaire est lu dans user-service ; sans réponse, la fiche est renvoyée sans le nom. */
    @Transactional(readOnly = true)
    public PharmacieResponse trouver(Long id) {
        PharmacieResponse reponse = PharmacieResponse.from(charger(id));
        if (reponse.titulaireId() == null) {
            return reponse;
        }
        try {
            UtilisateurResponse titulaire = utilisateurClient.trouver(reponse.titulaireId());
            return titulaire == null ? reponse : reponse.avecTitulaire(titulaire.prenom(), titulaire.nom());
        } catch (RuntimeException e) {
            log.warn("Nom du titulaire {} de la pharmacie {} indisponible : {}",
                    reponse.titulaireId(), id, causeRacine(e));
            return reponse;
        }
    }

    public PharmacieResponse modifier(Long id, PharmacieRequest req, Long utilisateurId) {
        Pharmacie pharmacie = charger(id);
        verifierTitulaire(id, utilisateurId);
        String numero = req.numeroAutorisation().trim();
        if (!pharmacie.getNumeroAutorisation().equals(numero)
                && pharmacieRepository.existsByNumeroAutorisation(numero)) {
            throw new ConflitException("Numéro d'autorisation déjà utilisé : " + numero);
        }
        appliquer(pharmacie, req);
        return PharmacieResponse.from(pharmacie);
    }

    /** Changement de statut demandé via l'API : réservé à un administrateur actif (vérifié auprès de user-service). */
    public PharmacieResponse changerStatut(Long id, StatutPharmacie statut, Long utilisateurId) {
        StatutPharmacie actuel = charger(id).getStatut();
        verifierAdministrateurActif(utilisateurId);
        if (!TRANSITIONS.get(actuel).contains(statut)) {
            throw new ConflitException("Transition de statut interdite : " + actuel + " → " + statut);
        }
        return changerStatut(id, statut);
    }

    /** Changement de statut interne (ex. suspension automatique d'un titulaire), sans contrôle d'accès. */
    PharmacieResponse changerStatut(Long id, StatutPharmacie statut) {
        Pharmacie pharmacie = charger(id);
        // Même statut : rien à annoncer au titulaire
        if (pharmacie.getStatut() != statut) {
            pharmacie.setStatut(statut);
            pharmacieRepository.save(pharmacie);
            evenements.publishEvent(EvenementPharmacie.de(TypeEvenement.STATUT_PHARMACIE_MODIFIE, pharmacie));
        }
        return PharmacieResponse.from(pharmacie);
    }

    @Transactional(readOnly = true)
    public List<PharmacieResponse> rechercher(String ville, boolean deGarde) {
        List<Pharmacie> pharmacies = (ville == null || ville.isBlank())
                ? pharmacieRepository.findByStatut(StatutPharmacie.VALIDEE)
                : pharmacieRepository.findByVilleIgnoreCaseAndStatut(ville.trim(), StatutPharmacie.VALIDEE);

        if (deGarde) {
            LocalDateTime maintenant = LocalDateTime.now();
            Set<Long> idsDeGarde = gardeRepository.findByDebutLessThanEqualAndFinGreaterThanEqual(maintenant, maintenant)
                    .stream()
                    .map(g -> g.getPharmacie().getId())
                    .collect(Collectors.toSet());
            pharmacies = pharmacies.stream().filter(p -> idsDeGarde.contains(p.getId())).toList();
        }
        return pharmacies.stream().map(PharmacieResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<PharmacieResponse> enAttente() {
        return pharmacieRepository.findByStatutOrderByIdDesc(StatutPharmacie.EN_ATTENTE).stream()
                .map(PharmacieResponse::from)
                .toList();
    }

    /**
     * Pharmacies dont l'utilisateur est titulaire ou membre actif, quel que soit leur statut.
     * Avec inclureEnAttente, celles qui n'ont pas encore répondu à sa demande sont ajoutées.
     */
    @Transactional(readOnly = true)
    public List<PharmacieMembreResponse> mesPharmacies(Long utilisateurId, boolean inclureEnAttente) {
        Set<StatutMembre> statuts = inclureEnAttente
                ? Set.of(StatutMembre.ACTIF, StatutMembre.EN_ATTENTE)
                : Set.of(StatutMembre.ACTIF);
        return membreRepository.findByUtilisateurIdAndStatutInOrderByPharmacieIdDesc(utilisateurId, statuts).stream()
                .map(PharmacieMembreResponse::from)
                .toList();
    }

    /** Vue administrateur : toutes les pharmacies, ou seulement celles d'un statut, de la plus récente à la plus ancienne. */
    @Transactional(readOnly = true)
    public List<PharmacieResponse> listerPourAdmin(StatutPharmacie statut) {
        List<Pharmacie> pharmacies = statut == null
                ? pharmacieRepository.findAllByOrderByIdDesc()
                : pharmacieRepository.findByStatutOrderByIdDesc(statut);
        return pharmacies.stream().map(PharmacieResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<PharmacieProcheResponse> proches(double lat, double lng, double rayonKm) {
        return pharmacieRepository.findByStatut(StatutPharmacie.VALIDEE).stream()
                .filter(p -> p.getLatitude() != null && p.getLongitude() != null)
                .map(p -> PharmacieProcheResponse.from(p, distanceKm(lat, lng, p.getLatitude(), p.getLongitude())))
                .filter(r -> r.distanceKm() <= rayonKm)
                .sorted(Comparator.comparingDouble(PharmacieProcheResponse::distanceKm))
                .toList();
    }

    Pharmacie charger(Long id) {
        return pharmacieRepository.findById(id)
                .orElseThrow(() -> new RessourceIntrouvableException("Pharmacie introuvable : " + id));
    }

    void verifierTitulaire(Long pharmacieId, Long utilisateurId) {
        if (!membreRepository.existsByPharmacieIdAndUtilisateurIdAndRoleAndStatut(
                pharmacieId, utilisateurId, RoleMembre.TITULAIRE, StatutMembre.ACTIF)) {
            throw new AccesInterditException("Seul le titulaire actif peut modifier cette pharmacie");
        }
    }

    /** Interroge user-service : seul un PHARMACIEN au compte ACTIF peut créer une pharmacie. */
    private void verifierPharmacienValide(Long utilisateurId) {
        if (!aRoleActif(trouverUtilisateur(utilisateurId), ROLE_PHARMACIEN)) {
            throw new AccesInterditException("Seul un pharmacien validé peut créer une pharmacie");
        }
    }

    /** Interroge user-service : seul un ADMINISTRATEUR au compte ACTIF peut changer le statut d'une pharmacie. */
    private void verifierAdministrateurActif(Long utilisateurId) {
        if (!aRoleActif(trouverUtilisateur(utilisateurId), ROLE_ADMINISTRATEUR)) {
            throw new AccesInterditException("Seul un administrateur actif peut changer le statut d'une pharmacie");
        }
    }

    private static boolean aRoleActif(UtilisateurResponse utilisateur, String role) {
        return utilisateur != null
                && role.equals(utilisateur.role())
                && STATUT_ACTIF.equals(utilisateur.statut());
    }

    /**
     * Appelle user-service (GET /api/utilisateurs/{id}).
     * Utilisateur inconnu → 404 ; réponse illisible → 502 ;
     * injoignable, trop lent, erreur 5xx ou circuit ouvert → 503.
     */
    private UtilisateurResponse trouverUtilisateur(Long utilisateurId) {
        try {
            return utilisateurClient.trouver(utilisateurId);
        } catch (RuntimeException e) {
            if (causeDeType(e, FeignException.NotFound.class)) {
                throw new RessourceIntrouvableException("Utilisateur introuvable : " + utilisateurId);
            }
            if (causeDeType(e, DecodeException.class)) {
                log.error("Réponse illisible de user-service pour l'utilisateur {} : {}", utilisateurId, causeRacine(e));
                throw new ReponseDistanteInvalideException("Réponse invalide du service Utilisateurs", e);
            }
            // Injoignable, trop lent, erreur 5xx ou circuit ouvert.
            log.warn("Appel à user-service impossible pour l'utilisateur {} : {}", utilisateurId, causeRacine(e));
            throw new ServiceIndisponibleException("Service Utilisateurs indisponible, réessayez plus tard", e);
        }
    }

    static boolean causeDeType(Throwable e, Class<? extends Throwable> type) {
        for (Throwable t = e; t != null; t = t.getCause()) {
            if (type.isInstance(t)) {
                return true;
            }
        }
        return false;
    }

    static String causeRacine(Throwable e) {
        Throwable t = e;
        while (t.getCause() != null && t.getCause() != t) {
            t = t.getCause();
        }
        return t.getClass().getSimpleName() + (t.getMessage() != null ? " (" + t.getMessage() + ")" : "");
    }

    static double distanceKm(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return 2 * RAYON_TERRE_KM * Math.asin(Math.sqrt(a));
    }

    private void appliquer(Pharmacie p, PharmacieRequest req) {
        // Sans trim, « Tunis » et « Tunis  » seraient deux villes, et « A1 » et « A1  » deux autorisations
        p.setNom(req.nom().trim());
        p.setNumeroAutorisation(req.numeroAutorisation().trim());
        p.setAdresse(req.adresse());
        p.setVille(req.ville().trim());
        p.setLatitude(req.latitude());
        p.setLongitude(req.longitude());
        p.setTelephone(req.telephone());
    }
}
