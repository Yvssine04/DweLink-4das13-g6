package tn.dwelink.donationservice.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tn.dwelink.donationservice.entity.ControleDon;
import tn.dwelink.donationservice.entity.Don;
import tn.dwelink.donationservice.entity.RemiseSolidaire;
import tn.dwelink.donationservice.client.PharmacieResponse;
import tn.dwelink.donationservice.enums.StatutDon;
import tn.dwelink.donationservice.producteur.EvenementDon;
import tn.dwelink.donationservice.producteur.TypeEvenementDon;
import tn.dwelink.donationservice.repository.DonRepository;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class DonServiceImpl implements IDonService {

    private static final int NOM_MIN = 2;
    private static final int NOM_MAX = 120;

    private final DonRepository donRepository;
    private final DonValidationService donValidationService;
    private final ApplicationEventPublisher eventPublisher;

    public DonServiceImpl(DonRepository donRepository, DonValidationService donValidationService,
                          ApplicationEventPublisher eventPublisher) {
        this.donRepository = donRepository;
        this.donValidationService = donValidationService;
        this.eventPublisher = eventPublisher;
    }

    @Override
    @Transactional
    public Don addDon(Don don) {
        String nomMedicament = verifierMedicament(don);
        PharmacieResponse pharmacie = donValidationService.verifierPharmacie(don.getPharmacieId());
        prepareRelations(don);
        Don enregistre = donRepository.save(don);
        eventPublisher.publishEvent(new EvenementDon(
                TypeEvenementDon.DON_PROPOSE, enregistre.getId(), pharmacie.titulaireId(),
                nomMedicament, pharmacie.nom(), enregistre.getQuantite(), LocalDateTime.now()));
        return enregistre;
    }

    @Override
    @Transactional
    public Don updateDon(Long id, Don don) {
        retrieveDon(id);
        verifierMedicament(don);
        donValidationService.verifierPharmacie(don.getPharmacieId());
        don.setId(id);
        prepareRelations(don);
        return donRepository.save(don);
    }

    @Override
    @Transactional
    public void deleteDon(Long id) {
        donRepository.delete(retrieveDon(id));
    }

    @Override
    public Don retrieveDon(Long id) {
        return donRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Don introuvable : " + id));
    }

    @Override
    public List<Don> retrieveAllDons() {
        return donRepository.findAll();
    }

    @Override
    public List<Don> retrieveMesDons(Long donateurId) {
        return donRepository.findByDonateurId(donateurId);
    }

    @Override
    public Page<Don> retrieveDons(Long pharmacieId, StatutDon statut, int page) {
        PageRequest pageable = PageRequest.of(page, 10);

        if (pharmacieId != null && statut != null) {
            return donRepository.findByPharmacieIdAndStatut(pharmacieId, statut, pageable);
        }
        if (pharmacieId != null) {
            return donRepository.findByPharmacieId(pharmacieId, pageable);
        }
        if (statut != null) {
            return donRepository.findByStatut(statut, pageable);
        }
        return donRepository.findAll(pageable);
    }

    @Override
    @Transactional
    public Don annulerDon(Long id, Long utilisateurId) {
        Don don = donRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Don introuvable"));
        if (utilisateurId == null || !utilisateurId.equals(don.getDonateurId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Vous ne pouvez pas annuler le don d'un autre utilisateur");
        }

        verifierDonEnAttente(don);
        don.setStatut(StatutDon.ANNULE);
        return donRepository.save(don);
    }

    @Override
    @Transactional
    public Don prendreDecision(Long id, StatutDon statut, Long pharmacienId) {
        if (statut != StatutDon.ACCEPTE && statut != StatutDon.REFUSE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La dÃ©cision doit Ãªtre ACCEPTE ou REFUSE");
        }

        Don don = donRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Don introuvable"));
        donValidationService.verifierMembreActif(
                don.getPharmacieId(), pharmacienId);

        verifierDonEnAttente(don);
        don.setStatut(statut);
        Don enregistre = donRepository.save(don);
        eventPublisher.publishEvent(new EvenementDon(
                statut == StatutDon.ACCEPTE ? TypeEvenementDon.DON_ACCEPTE : TypeEvenementDon.DON_REFUSE,
                enregistre.getId(), enregistre.getDonateurId(), null, null,
                enregistre.getQuantite(), LocalDateTime.now()));
        return enregistre;
    }

    @Override
    @Transactional
    public Don marquerRecu(Long id, Long pharmacienId) {
        Don don = donRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Don introuvable"));

        donValidationService.verifierMembreActif(
                don.getPharmacieId(), pharmacienId);

        if (don.getStatut() != StatutDon.ACCEPTE) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Seul un don accepte peut etre marque comme recu");
        }

        verifierMedicament(don);
        donValidationService.verifierPharmacie(don.getPharmacieId());

        don.setStatut(StatutDon.RECU);
        return donRepository.save(don);
    }

    /**
     * Le don porte soit un medicament du catalogue, verifie aupres de catalog-service, soit un nom libre.
     * Renvoie le nom du medicament.
     */
    private String verifierMedicament(Don don) {
        if (don.getMedicamentId() != null) {
            don.setNomMedicament(null);
            return donValidationService.verifierMedicament(don.getMedicamentId()).nomCommercial();
        }
        String nom = don.getNomMedicament() == null ? "" : don.getNomMedicament().trim();
        if (nom.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Choisissez un médicament de la liste ou écrivez son nom");
        }
        if (nom.length() < NOM_MIN || nom.length() > NOM_MAX) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Le nom du médicament doit contenir entre " + NOM_MIN + " et " + NOM_MAX + " caractères");
        }
        don.setNomMedicament(nom);
        return nom;
    }

    private void verifierDonEnAttente(Don don) {
        if (don.getStatut() != StatutDon.EN_ATTENTE) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cette operation exige un don EN_ATTENTE");
        }
    }

    private void prepareRelations(Don don) {
        ControleDon controleDon = don.getControleDon();
        if (controleDon != null) {
            controleDon.setDon(don);
        }

        if (don.getRemisesSolidaires() != null) {
            for (RemiseSolidaire remiseSolidaire : don.getRemisesSolidaires()) {
                remiseSolidaire.setDon(don);
            }
        }
    }
}
