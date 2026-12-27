package tn.dwelink.pharmacyservice.service;

import feign.FeignException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.dwelink.pharmacyservice.client.UtilisateurClient;
import tn.dwelink.pharmacyservice.client.UtilisateurResponse;
import tn.dwelink.pharmacyservice.dto.MembreResponse;
import tn.dwelink.pharmacyservice.dto.VerificationMembreResponse;
import tn.dwelink.pharmacyservice.entity.MembrePharmacie;
import tn.dwelink.pharmacyservice.entity.Pharmacie;
import tn.dwelink.pharmacyservice.enums.RoleMembre;
import tn.dwelink.pharmacyservice.enums.StatutMembre;
import tn.dwelink.pharmacyservice.enums.StatutPharmacie;
import tn.dwelink.pharmacyservice.exception.ConflitException;
import tn.dwelink.pharmacyservice.exception.RequeteInvalideException;
import tn.dwelink.pharmacyservice.exception.RessourceIntrouvableException;
import tn.dwelink.pharmacyservice.repository.MembrePharmacieRepository;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class MembreService {

    private final PharmacieService pharmacieService;
    private final MembrePharmacieRepository membreRepository;
    private final UtilisateurClient utilisateurClient;

    public MembreResponse demander(Long pharmacieId, Long utilisateurId) {
        Pharmacie pharmacie = pharmacieService.charger(pharmacieId);
        if (pharmacie.getStatut() != StatutPharmacie.VALIDEE) {
            throw new ConflitException("On ne peut rejoindre qu'une pharmacie validée");
        }
        MembrePharmacie existant = membreRepository.findByPharmacieIdAndUtilisateurId(pharmacieId, utilisateurId)
                .orElse(null);
        if (existant != null) {
            if (existant.getStatut() != StatutMembre.REFUSE) {
                throw new ConflitException("Cet utilisateur est déjà membre de cette pharmacie (ou a déjà fait une demande)");
            }
            existant.setStatut(StatutMembre.EN_ATTENTE);
            existant.setRole(RoleMembre.ASSISTANT);
            return MembreResponse.from(existant);
        }
        MembrePharmacie membre = MembrePharmacie.builder()
                .utilisateurId(utilisateurId)
                .role(RoleMembre.ASSISTANT)
                .statut(StatutMembre.EN_ATTENTE)
                .pharmacie(pharmacie)
                .build();
        pharmacie.getMembres().add(membre);
        return MembreResponse.from(membreRepository.save(membre));
    }

    public MembreResponse decider(Long pharmacieId, Long membreId, StatutMembre decision, Long appelantId) {
        if (decision != StatutMembre.ACTIF && decision != StatutMembre.REFUSE) {
            throw new RequeteInvalideException("La décision doit être ACTIF ou REFUSE");
        }
        pharmacieService.charger(pharmacieId);
        pharmacieService.verifierTitulaire(pharmacieId, appelantId);
        MembrePharmacie membre = chargerMembre(pharmacieId, membreId);
        if (membre.getStatut() != StatutMembre.EN_ATTENTE) {
            throw new ConflitException("Cette demande a déjà été traitée (statut actuel : " + membre.getStatut() + ")");
        }
        membre.setStatut(decision);
        return MembreResponse.from(membre);
    }

    public void retirer(Long pharmacieId, Long membreId, Long appelantId) {
        Pharmacie pharmacie = pharmacieService.charger(pharmacieId);
        pharmacieService.verifierTitulaire(pharmacieId, appelantId);
        MembrePharmacie membre = chargerMembre(pharmacieId, membreId);
        if (membre.getRole() == RoleMembre.TITULAIRE) {
            throw new ConflitException("Impossible de retirer le titulaire : une pharmacie doit toujours en avoir un");
        }
        pharmacie.getMembres().remove(membre);
    }

    /**
     * Compte suspendu dans user-service : l'utilisateur perd ses rattachements (hors titulaire)
     * et les pharmacies dont il est titulaire passent en SUSPENDUE.
     */
    public void suspendreUtilisateur(Long utilisateurId) {
        List<MembrePharmacie> lignes = membreRepository.findByUtilisateurId(utilisateurId);
        for (MembrePharmacie membre : lignes) {
            Pharmacie pharmacie = membre.getPharmacie();
            if (membre.getRole() == RoleMembre.TITULAIRE) {
                pharmacieService.changerStatut(pharmacie.getId(), StatutPharmacie.SUSPENDUE);
            } else {
                pharmacie.getMembres().remove(membre);
            }
        }
    }

    @Transactional(readOnly = true)
    public VerificationMembreResponse verifier(Long pharmacieId, Long utilisateurId) {
        pharmacieService.charger(pharmacieId);
        return membreRepository.findByPharmacieIdAndUtilisateurId(pharmacieId, utilisateurId)
                .filter(m -> m.getStatut() == StatutMembre.ACTIF)
                .map(m -> new VerificationMembreResponse(true, m.getRole()))
                .orElse(new VerificationMembreResponse(false, null));
    }

    /** Du plus récent au plus ancien. Le nom de chaque membre est lu dans user-service ; sans réponse, la liste est renvoyée sans les noms. */
    @Transactional(readOnly = true)
    public List<MembreResponse> lister(Long pharmacieId, Long appelantId) {
        Pharmacie pharmacie = pharmacieService.charger(pharmacieId);
        pharmacieService.verifierTitulaire(pharmacieId, appelantId);

        List<MembreResponse> reponses = new ArrayList<>();
        boolean serviceDisponible = true;
        List<MembrePharmacie> membres = pharmacie.getMembres().stream()
                .sorted(Comparator.comparing(MembrePharmacie::getId).reversed())
                .toList();
        for (MembrePharmacie membre : membres) {
            UtilisateurResponse utilisateur = null;
            // Après une panne, les appels suivants ne feraient qu'ajouter leur délai d'attente
            if (serviceDisponible) {
                try {
                    utilisateur = utilisateurClient.trouver(membre.getUtilisateurId());
                } catch (RuntimeException e) {
                    serviceDisponible = PharmacieService.causeDeType(e, FeignException.NotFound.class);
                    log.warn("Nom du membre {} (utilisateur {}) indisponible : {}",
                            membre.getId(), membre.getUtilisateurId(), PharmacieService.causeRacine(e));
                }
            }
            reponses.add(utilisateur == null
                    ? MembreResponse.from(membre)
                    : MembreResponse.from(membre, utilisateur.prenom(), utilisateur.nom()));
        }
        return reponses;
    }

    private MembrePharmacie chargerMembre(Long pharmacieId, Long membreId) {
        return membreRepository.findById(membreId)
                .filter(m -> m.getPharmacie().getId().equals(pharmacieId))
                .orElseThrow(() -> new RessourceIntrouvableException(
                        "Membre " + membreId + " introuvable dans la pharmacie " + pharmacieId));
    }
}
