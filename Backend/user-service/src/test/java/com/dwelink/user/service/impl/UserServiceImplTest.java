package com.dwelink.user.service.impl;

import com.dwelink.user.dto.request.DecisionDemandeRequest;
import com.dwelink.user.dto.request.RegisterRequest;
import com.dwelink.user.dto.request.StatutCompteRequest;
import com.dwelink.user.dto.response.AuthResponse;
import com.dwelink.user.dto.response.DemandePharmacienResponse;
import com.dwelink.user.dto.response.ProfilResponse;
import com.dwelink.user.entity.*;
import com.dwelink.user.producteur.EvenementUtilisateur;
import com.dwelink.user.producteur.TypeEvenement;
import com.dwelink.user.repository.DemandePharmacienRepository;
import com.dwelink.user.repository.JustificatifDemandeRepository;
import com.dwelink.user.repository.ProfilUtilisateurRepository;
import com.dwelink.user.service.KeycloakAdminClient;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

    @Mock
    private ProfilUtilisateurRepository userRepository;
    @Mock
    private DemandePharmacienRepository demandeRepository;
    @Mock
    private JustificatifDemandeRepository justificatifRepository;
    @Mock
    private KeycloakAdminClient keycloakAdminClient;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    @InjectMocks
    private UserServiceImpl userService;

    @Test
    void registerDonateur_shouldBeActifAndAssignDonateurRoleInKeycloak() {
        RegisterRequest req = new RegisterRequest();
        req.setEmail("donateur@test.tn");
        req.setMotDePasse("Test1234!");
        req.setPrenom("Karim");
        req.setNom("Ben");
        req.setRole("DONATEUR");

        when(userRepository.existsByEmail("donateur@test.tn")).thenReturn(false);
        when(userRepository.saveAndFlush(any(ProfilUtilisateur.class))).thenAnswer(inv -> {
            ProfilUtilisateur u = inv.getArgument(0);
            if (u.getId() == null) u.setId(11L);
            return u;
        });
        when(keycloakAdminClient.createUser(eq("donateur@test.tn"), eq("Test1234!"), eq("Karim"), eq("Ben"), eq(11L), eq("DONATEUR")))
                .thenReturn("kc-uuid-11");

        AuthResponse res = userService.register(req);

        assertEquals("DONATEUR", res.getRole());
        assertEquals("ACTIF", res.getStatut());
        verify(keycloakAdminClient).createUser("donateur@test.tn", "Test1234!", "Karim", "Ben", 11L, "DONATEUR");
        ArgumentCaptor<EvenementUtilisateur> evenement = ArgumentCaptor.forClass(EvenementUtilisateur.class);
        verify(eventPublisher).publishEvent(evenement.capture());
        assertEquals(TypeEvenement.UTILISATEUR_INSCRIT, evenement.getValue().type());
        assertEquals("Karim Ben", evenement.getValue().nomComplet());
        assertEquals("DONATEUR", evenement.getValue().role());
    }

    @Test
    void registerPharmacien_shouldBeEnAttenteAndHaveNoKeycloakRole() {
        RegisterRequest req = new RegisterRequest();
        req.setEmail("pharma@test.tn");
        req.setMotDePasse("Test1234!");
        req.setPrenom("Sami");
        req.setNom("Trabelsi");
        req.setRole("PHARMACIEN");

        when(userRepository.existsByEmail("pharma@test.tn")).thenReturn(false);
        when(userRepository.saveAndFlush(any(ProfilUtilisateur.class))).thenAnswer(inv -> {
            ProfilUtilisateur u = inv.getArgument(0);
            if (u.getId() == null) u.setId(12L);
            return u;
        });
        when(keycloakAdminClient.createUser(eq("pharma@test.tn"), eq("Test1234!"), eq("Sami"), eq("Trabelsi"), eq(12L), isNull()))
                .thenReturn("kc-uuid-12");

        AuthResponse res = userService.register(req);

        assertEquals("PHARMACIEN", res.getRole());
        assertEquals("EN_ATTENTE_VALIDATION", res.getStatut());
        verify(keycloakAdminClient).createUser("pharma@test.tn", "Test1234!", "Sami", "Trabelsi", 12L, null);
    }

    @Test
    void registerAdministrateur_shouldThrow400() {
        RegisterRequest req = new RegisterRequest();
        req.setEmail("hacker@test.tn");
        req.setMotDePasse("Test1234!");
        req.setPrenom("Hacker");
        req.setNom("Admin");
        req.setRole("ADMINISTRATEUR");

        when(userRepository.existsByEmail("hacker@test.tn")).thenReturn(false);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> userService.register(req));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verifyNoInteractions(keycloakAdminClient);
    }

    @Test
    void decideDemande_approuvee_shouldAssignPharmacienRolesAndPublishEvent() {
        ProfilUtilisateur admin = new ProfilUtilisateur();
        admin.setId(1L);
        ProfilUtilisateur user = new ProfilUtilisateur();
        user.setId(5L);
        user.setEmail("nour@test.tn");
        user.setKeycloakId("kc-5");
        user.setRole(RoleUtilisateur.PHARMACIEN);
        user.setStatut(StatutCompte.EN_ATTENTE_VALIDATION);

        DemandePharmacien demande = new DemandePharmacien();
        demande.setId(4L);
        demande.setUtilisateur(user);
        demande.setStatut(StatutDemande.DEPOSEE);

        JustificatifDemande justif = new JustificatifDemande();
        justif.setId(1L);
        justif.setDemande(demande);
        justif.setType(TypeJustificatif.DIPLOME);
        justif.setNomFichier("diplome.pdf");
        justif.setCheminFichier("uuid-diplome.pdf");
        demande.setJustificatifs(java.util.List.of(justif));

        DecisionDemandeRequest req = new DecisionDemandeRequest();
        req.setDecision("APPROUVEE");
        req.setCommentaire("OK");

        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));
        when(demandeRepository.findById(4L)).thenReturn(Optional.of(demande));
        when(demandeRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        DemandePharmacienResponse res = userService.decideDemande(4L, 1L, req);

        assertEquals("APPROUVEE", res.getStatut());
        assertEquals(StatutCompte.ACTIF, user.getStatut());
        verify(keycloakAdminClient).assignPharmacienRoles("kc-5", "nour@test.tn");
        verify(eventPublisher).publishEvent(any(EvenementUtilisateur.class));
    }

    @Test
    void decideDemande_approuveeWithoutJustificatif_shouldThrowConflict() {
        ProfilUtilisateur admin = new ProfilUtilisateur();
        admin.setId(1L);
        ProfilUtilisateur user = new ProfilUtilisateur();
        user.setId(5L);

        DemandePharmacien demande = new DemandePharmacien();
        demande.setId(4L);
        demande.setUtilisateur(user);
        demande.setStatut(StatutDemande.DEPOSEE);

        DecisionDemandeRequest req = new DecisionDemandeRequest();
        req.setDecision("APPROUVEE");

        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));
        when(demandeRepository.findById(4L)).thenReturn(Optional.of(demande));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> userService.decideDemande(4L, 1L, req));
        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
    }

    @Test
    void addJustificatifToDemande_wrongFileType_shouldThrowBadRequest() {
        ProfilUtilisateur user = new ProfilUtilisateur();
        user.setId(5L);
        DemandePharmacien demande = new DemandePharmacien();
        demande.setId(4L);
        demande.setUtilisateur(user);

        when(demandeRepository.findById(4L)).thenReturn(Optional.of(demande));

        org.springframework.mock.web.MockMultipartFile badFile = new org.springframework.mock.web.MockMultipartFile(
                "file", "script.exe", "application/octet-stream", "MZ_NOT_A_PDF".getBytes());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> userService.addJustificatifToDemande(4L, 5L, "DIPLOME", badFile));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void addJustificatifToDemande_oversizedFile_shouldThrowBadRequest() {
        ProfilUtilisateur user = new ProfilUtilisateur();
        user.setId(5L);
        DemandePharmacien demande = new DemandePharmacien();
        demande.setId(4L);
        demande.setUtilisateur(user);

        when(demandeRepository.findById(4L)).thenReturn(Optional.of(demande));

        byte[] big = new byte[5 * 1024 * 1024 + 1];
        org.springframework.mock.web.MockMultipartFile bigFile = new org.springframework.mock.web.MockMultipartFile(
                "file", "big.pdf", "application/pdf", big);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> userService.addJustificatifToDemande(4L, 5L, "DIPLOME", bigFile));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void getJustificatifFile_otherUser_shouldThrowForbidden() {
        ProfilUtilisateur owner = new ProfilUtilisateur();
        owner.setId(5L);
        DemandePharmacien demande = new DemandePharmacien();
        demande.setId(4L);
        demande.setUtilisateur(owner);

        when(demandeRepository.findById(4L)).thenReturn(Optional.of(demande));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> userService.getJustificatifFile(4L, 10L, 99L, false));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
    }

    @Test
    void updateAccountStatus_suspendu_shouldDisableInKeycloak() {
        ProfilUtilisateur user = new ProfilUtilisateur();
        user.setId(6L);
        user.setEmail("amira@test.tn");
        user.setRole(RoleUtilisateur.PATIENT);
        user.setStatut(StatutCompte.ACTIF);

        StatutCompteRequest req = new StatutCompteRequest();
        req.setStatut("SUSPENDU");

        when(userRepository.findById(6L)).thenReturn(Optional.of(user));
        when(userRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        ProfilResponse res = userService.updateAccountStatus(6L, 1L, req);

        assertEquals("SUSPENDU", res.getStatut());
        verify(keycloakAdminClient).setUserEnabled(null, "amira@test.tn", false);
        verify(eventPublisher).publishEvent(any(EvenementUtilisateur.class));
    }

    @Test
    void updateAccountStatus_ownAccount_shouldThrowForbidden() {
        StatutCompteRequest req = new StatutCompteRequest();
        req.setStatut("SUSPENDU");

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> userService.updateAccountStatus(6L, 6L, req));

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        verify(userRepository, never()).findById(any());
    }

    @Test
    void updateAccountStatus_enAttenteValidation_shouldThrowConflict() {
        ProfilUtilisateur user = new ProfilUtilisateur();
        user.setId(7L);
        user.setEmail("pharmacien@test.tn");
        user.setRole(RoleUtilisateur.PHARMACIEN);
        user.setStatut(StatutCompte.EN_ATTENTE_VALIDATION);

        StatutCompteRequest req = new StatutCompteRequest();
        req.setStatut("ACTIF");

        when(userRepository.findById(7L)).thenReturn(Optional.of(user));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> userService.updateAccountStatus(7L, 1L, req));

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(userRepository, never()).save(any());
    }

    @Test
    void register_whenKeycloakDown_shouldReturn503() {
        RegisterRequest req = new RegisterRequest();
        req.setEmail("down@test.tn");
        req.setMotDePasse("Test1234!");
        req.setPrenom("Test");
        req.setNom("Down");
        req.setRole("PATIENT");

        when(userRepository.existsByEmail("down@test.tn")).thenReturn(false);
        when(userRepository.saveAndFlush(any(ProfilUtilisateur.class))).thenAnswer(inv -> {
            ProfilUtilisateur u = inv.getArgument(0);
            u.setId(99L);
            return u;
        });
        when(keycloakAdminClient.createUser(any(), any(), any(), any(), any(), any()))
                .thenThrow(new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Keycloak est indisponible"));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> userService.register(req));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getStatusCode());
    }

    @Test
    void submitDemandePharmacien_whenAlreadyDeposeeOrApprouvee_shouldReturn409() {
        ProfilUtilisateur user = new ProfilUtilisateur();
        user.setId(5L);
        user.setEmail("pharma@test.tn");

        when(userRepository.findById(5L)).thenReturn(Optional.of(user));
        when(demandeRepository.existsByUtilisateurIdAndStatutIn(eq(5L), anyList())).thenReturn(true);

        com.dwelink.user.dto.request.DemandePharmacienRequest req = new com.dwelink.user.dto.request.DemandePharmacienRequest();
        req.setDiplome("Doctorat en Pharmacie");
        req.setUniversite("Faculté de Pharmacie de Monastir");
        req.setAnneeObtention(2020);
        req.setNumeroCin("12345678");
        req.setAnneesExperience(3);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> userService.submitDemandePharmacien(5L, req));
        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(demandeRepository, never()).save(any());
    }

    @Test
    void getMesDemandesPharmacien_shouldReturnOnlyUserDemandesWithJustificatifs() {
        ProfilUtilisateur user = new ProfilUtilisateur();
        user.setId(7L);
        user.setEmail("sami@test.tn");
        user.setPrenom("Sami");
        user.setNom("Trabelsi");

        DemandePharmacien demande = new DemandePharmacien();
        demande.setId(10L);
        demande.setUtilisateur(user);
        demande.setDiplome("PharmD");
        demande.setUniversite("Faculté de Pharmacie de Monastir");
        demande.setAnneeObtention(2019);
        demande.setNumeroCin("12345678");
        demande.setAnneesExperience(5);
        demande.setStatut(StatutDemande.DEPOSEE);

        JustificatifDemande justif = new JustificatifDemande();
        justif.setId(100L);
        justif.setDemande(demande);
        justif.setType(TypeJustificatif.DIPLOME);
        justif.setNomFichier("diplome.pdf");
        demande.setJustificatifs(java.util.List.of(justif));

        when(demandeRepository.findByUtilisateurId(7L)).thenReturn(java.util.List.of(demande));

        var result = userService.getMesDemandesPharmacien(7L);

        assertEquals(1, result.size());
        assertEquals("PharmD", result.get(0).getDiplome());
        assertEquals("12345678", result.get(0).getNumeroCin());
        assertEquals(1, result.get(0).getJustificatifs().size());
        assertEquals("diplome.pdf", result.get(0).getJustificatifs().get(0).getNomFichier());
    }

    @Test
    void getAllUsers_shouldReturnUserInternalResponses() {
        ProfilUtilisateur u1 = new ProfilUtilisateur();
        u1.setId(1L);
        u1.setEmail("admin@test.tn");
        u1.setPrenom("Admin");
        u1.setNom("DweLink");
        u1.setRole(RoleUtilisateur.ADMINISTRATEUR);
        u1.setStatut(StatutCompte.ACTIF);

        when(userRepository.findAll()).thenReturn(java.util.List.of(u1));

        var result = userService.getAllUsers();

        assertEquals(1, result.size());
        assertEquals("admin@test.tn", result.get(0).getEmail());
        assertEquals("ADMINISTRATEUR", result.get(0).getRole());
        assertEquals("ACTIF", result.get(0).getStatut());
    }
}
