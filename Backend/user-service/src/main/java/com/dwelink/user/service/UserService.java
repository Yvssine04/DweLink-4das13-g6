package com.dwelink.user.service;

import com.dwelink.user.dto.request.*;
import com.dwelink.user.dto.response.*;

import java.util.List;

public interface UserService {
    AuthResponse register(RegisterRequest request);
    ProfilResponse getCurrentUserProfile(Long utilisateurId);
    ProfilResponse updateCurrentUserProfile(Long utilisateurId, UpdateProfilRequest request);

    DemandePharmacienResponse submitDemandePharmacien(Long utilisateurId, DemandePharmacienRequest request);
    JustificatifResponse addJustificatifToDemande(Long demandeId, Long utilisateurId, JustificatifRequest request);
    List<DemandePharmacienResponse> getMesDemandesPharmacien(Long utilisateurId);
    List<DemandePharmacienResponse> getDemandesPharmacien(String statut);
    DemandePharmacienResponse decideDemande(Long demandeId, Long adminId, DecisionDemandeRequest request);

    List<UserInternalResponse> getAllUsers();
    ProfilResponse updateAccountStatus(Long userId, StatutCompteRequest request);
    UserInternalResponse getUserInternalById(Long userId);
    UserContactResponse getUserContactById(Long userId);
}
