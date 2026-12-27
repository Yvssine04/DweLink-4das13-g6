package com.dwelink.user.service.impl;

import com.dwelink.user.dto.request.*;
import com.dwelink.user.dto.response.*;
import com.dwelink.user.entity.*;
import com.dwelink.user.producteur.EvenementUtilisateur;
import com.dwelink.user.producteur.TypeEvenement;
import com.dwelink.user.repository.DemandePharmacienRepository;
import com.dwelink.user.repository.JustificatifDemandeRepository;
import com.dwelink.user.repository.ProfilUtilisateurRepository;
import com.dwelink.user.service.KeycloakAdminClient;
import com.dwelink.user.service.UserService;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class UserServiceImpl implements UserService {

    private final ProfilUtilisateurRepository userRepository;
    private final DemandePharmacienRepository demandeRepository;
    private final JustificatifDemandeRepository justificatifRepository;
    private final KeycloakAdminClient keycloakAdminClient;
    private final ApplicationEventPublisher eventPublisher;

    public UserServiceImpl(ProfilUtilisateurRepository userRepository,
                           DemandePharmacienRepository demandeRepository,
                           JustificatifDemandeRepository justificatifRepository,
                           KeycloakAdminClient keycloakAdminClient,
                           ApplicationEventPublisher eventPublisher) {
        this.userRepository = userRepository;
        this.demandeRepository = demandeRepository;
        this.justificatifRepository = justificatifRepository;
        this.keycloakAdminClient = keycloakAdminClient;
        this.eventPublisher = eventPublisher;
    }

    @Override
    public AuthResponse register(RegisterRequest request) {
        String email = request.getEmail().toLowerCase().trim();
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Un compte existe déjà avec cet email");
        }

        RoleUtilisateur role = RoleUtilisateur.PATIENT;
        if (StringUtils.hasText(request.getRole())) {
            try {
                role = RoleUtilisateur.valueOf(request.getRole().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rôle invalide: " + request.getRole());
            }
        }

        if (role == RoleUtilisateur.ADMINISTRATEUR) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L'inscription en tant qu'ADMINISTRATEUR est interdite");
        }

        ProfilUtilisateur user = new ProfilUtilisateur();
        user.setEmail(email);
        user.setPrenom(request.getPrenom());
        user.setNom(request.getNom());
        user.setTelephone(request.getTelephone());
        user.setRole(role);
        user.setStatut(role == RoleUtilisateur.PHARMACIEN ? StatutCompte.EN_ATTENTE_VALIDATION : StatutCompte.ACTIF);

        ProfilUtilisateur saved = userRepository.saveAndFlush(user);

        String keycloakRole = (role == RoleUtilisateur.PHARMACIEN) ? null : role.name();
        String keycloakId = keycloakAdminClient.createUser(
                email, request.getMotDePasse(), request.getPrenom(), request.getNom(), saved.getId(), keycloakRole);

        try {
            saved.setKeycloakId(keycloakId);
            saved = userRepository.saveAndFlush(saved);
        } catch (RuntimeException e) {
            keycloakAdminClient.deleteUser(keycloakId);
            throw e;
        }

        eventPublisher.publishEvent(EvenementUtilisateur.de(
                TypeEvenement.UTILISATEUR_INSCRIT, saved, saved.getStatut().name(), null));
        return new AuthResponse(saved.getId(), saved.getEmail(), saved.getPrenom(), saved.getNom(), saved.getRole().name(), saved.getStatut().name());
    }

    @Override
    @Transactional(readOnly = true)
    public ProfilResponse getCurrentUserProfile(Long utilisateurId) {
        ProfilUtilisateur user = userRepository.findById(utilisateurId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
        return mapToProfilResponse(user);
    }

    @Override
    public ProfilResponse updateCurrentUserProfile(Long utilisateurId, UpdateProfilRequest request) {
        ProfilUtilisateur user = userRepository.findById(utilisateurId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));

        if (StringUtils.hasText(request.getPrenom())) user.setPrenom(request.getPrenom());
        if (StringUtils.hasText(request.getNom())) user.setNom(request.getNom());
        if (request.getTelephone() != null) user.setTelephone(request.getTelephone());
        if (request.getAdresse() != null) user.setAdresse(request.getAdresse());
        if (StringUtils.hasText(request.getLangue())) user.setLangue(request.getLangue());
        if (request.getRayonRechercheKm() != null) user.setRayonRechercheKm(request.getRayonRechercheKm());

        ProfilUtilisateur updated = userRepository.save(user);
        return mapToProfilResponse(updated);
    }

    @Override
    public DemandePharmacienResponse submitDemandePharmacien(Long utilisateurId, DemandePharmacienRequest request) {
        ProfilUtilisateur user = userRepository.findById(utilisateurId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));

        if (demandeRepository.existsByUtilisateurIdAndStatutIn(
                utilisateurId, List.of(StatutDemande.DEPOSEE, StatutDemande.APPROUVEE))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Une demande est déjà en cours de traitement ou approuvée");
        }

        DemandePharmacien demande = new DemandePharmacien();
        demande.setUtilisateur(user);
        demande.setNumeroOrdre(request.getNumeroOrdre());
        demande.setDiplome(request.getDiplome());
        demande.setStatut(StatutDemande.DEPOSEE);

        DemandePharmacien saved = demandeRepository.save(demande);
        eventPublisher.publishEvent(EvenementUtilisateur.de(
                TypeEvenement.DEMANDE_PHARMACIEN_DEPOSEE, user, StatutDemande.DEPOSEE.name(), null));
        return mapToDemandeResponse(saved);
    }

    @Override
    public JustificatifResponse addJustificatifToDemande(Long demandeId, Long utilisateurId, JustificatifRequest request) {
        DemandePharmacien demande = demandeRepository.findById(demandeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Demande introuvable"));

        if (!demande.getUtilisateur().getId().equals(utilisateurId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Non autorisé à modifier cette demande");
        }

        TypeJustificatif type;
        try {
            type = TypeJustificatif.valueOf(request.getType().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Type de justificatif invalide");
        }

        JustificatifDemande justificatif = new JustificatifDemande();
        justificatif.setDemande(demande);
        justificatif.setType(type);
        justificatif.setNomFichier(request.getNomFichier());

        JustificatifDemande saved = justificatifRepository.save(justificatif);
        return new JustificatifResponse(saved.getId(), saved.getType().name(), saved.getNomFichier(), saved.getDateAjout());
    }

    @Override
    @Transactional(readOnly = true)
    public List<DemandePharmacienResponse> getDemandesPharmacien(String statut) {
        List<DemandePharmacien> list;
        if (StringUtils.hasText(statut)) {
            try {
                StatutDemande s = StatutDemande.valueOf(statut.toUpperCase());
                list = demandeRepository.findByStatut(s);
            } catch (IllegalArgumentException e) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Statut invalide: " + statut);
            }
        } else {
            list = demandeRepository.findAll();
        }
        return list.stream().map(this::mapToDemandeResponse).collect(Collectors.toList());
    }

    @Override
    public DemandePharmacienResponse decideDemande(Long demandeId, Long adminId, DecisionDemandeRequest request) {
        ProfilUtilisateur admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Administrateur introuvable"));

        DemandePharmacien demande = demandeRepository.findById(demandeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Demande introuvable"));

        if (demande.getStatut() != StatutDemande.DEPOSEE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cette demande a déjà été traitée");
        }

        StatutDemande decision;
        try {
            decision = StatutDemande.valueOf(request.getDecision().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Décision invalide: " + request.getDecision());
        }

        demande.setStatut(decision);
        demande.setExamineePar(admin.getId());
        demande.setCommentaireDecision(request.getCommentaire());
        demande.setDateDecision(LocalDateTime.now());

        ProfilUtilisateur user = demande.getUtilisateur();
        if (decision == StatutDemande.APPROUVEE) {
            user.setRole(RoleUtilisateur.PHARMACIEN);
            user.setStatut(StatutCompte.ACTIF);
            userRepository.save(user);
            keycloakAdminClient.assignPharmacienRoles(user.getKeycloakId(), user.getEmail());
        }

        DemandePharmacien saved = demandeRepository.save(demande);
        eventPublisher.publishEvent(EvenementUtilisateur.de(
                TypeEvenement.DEMANDE_PHARMACIEN_DECIDEE, user, decision.name(), request.getCommentaire()));
        return mapToDemandeResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<DemandePharmacienResponse> getMesDemandesPharmacien(Long utilisateurId) {
        return demandeRepository.findByUtilisateurId(utilisateurId).stream()
                .map(this::mapToDemandeResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserInternalResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(user -> new UserInternalResponse(
                        user.getId(),
                        user.getEmail(),
                        user.getPrenom(),
                        user.getNom(),
                        user.getRole().name(),
                        user.getStatut().name()))
                .collect(Collectors.toList());
    }

    @Override
    public ProfilResponse updateAccountStatus(Long userId, StatutCompteRequest request) {
        ProfilUtilisateur user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));

        StatutCompte nouveauStatut;
        try {
            nouveauStatut = StatutCompte.valueOf(request.getStatut().toUpperCase());
            user.setStatut(nouveauStatut);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Statut de compte invalide: " + request.getStatut());
        }

        ProfilUtilisateur saved = userRepository.save(user);
        keycloakAdminClient.setUserEnabled(saved.getKeycloakId(), saved.getEmail(), nouveauStatut == StatutCompte.ACTIF);
        eventPublisher.publishEvent(EvenementUtilisateur.de(
                TypeEvenement.STATUT_COMPTE_MODIFIE, saved, nouveauStatut.name(), null));
        return mapToProfilResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public UserInternalResponse getUserInternalById(Long userId) {
        ProfilUtilisateur user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
        return new UserInternalResponse(user.getId(), user.getEmail(), user.getPrenom(), user.getNom(), user.getRole().name(), user.getStatut().name());
    }

    @Override
    @Transactional(readOnly = true)
    public UserContactResponse getUserContactById(Long userId) {
        ProfilUtilisateur user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
        return new UserContactResponse(user.getId(), user.getEmail(), user.getPrenom(), user.getNom(), user.getTelephone(), user.getAdresse());
    }

    private ProfilResponse mapToProfilResponse(ProfilUtilisateur user) {
        ProfilResponse res = new ProfilResponse();
        res.setId(user.getId());
        res.setEmail(user.getEmail());
        res.setPrenom(user.getPrenom());
        res.setNom(user.getNom());
        res.setTelephone(user.getTelephone());
        res.setAdresse(user.getAdresse());
        res.setRole(user.getRole().name());
        res.setStatut(user.getStatut().name());
        res.setLangue(user.getLangue());
        res.setRayonRechercheKm(user.getRayonRechercheKm());
        res.setDateCreation(user.getDateCreation());
        return res;
    }

    private DemandePharmacienResponse mapToDemandeResponse(DemandePharmacien d) {
        DemandePharmacienResponse res = new DemandePharmacienResponse();
        res.setId(d.getId());
        res.setUtilisateurId(d.getUtilisateur().getId());
        res.setEmailUtilisateur(d.getUtilisateur().getEmail());
        res.setNomCompletUtilisateur(d.getUtilisateur().getPrenom() + " " + d.getUtilisateur().getNom());
        res.setNumeroOrdre(d.getNumeroOrdre());
        res.setDiplome(d.getDiplome());
        res.setStatut(d.getStatut().name());
        res.setDateDepot(d.getDateDepot());
        res.setDateDecision(d.getDateDecision());
        res.setExamineePar(d.getExamineePar());
        res.setCommentaireDecision(d.getCommentaireDecision());

        if (d.getJustificatifs() != null) {
            res.setJustificatifs(d.getJustificatifs().stream()
                    .map(j -> new JustificatifResponse(j.getId(), j.getType().name(), j.getNomFichier(), j.getDateAjout()))
                    .collect(Collectors.toList()));
        }
        return res;
    }
}
