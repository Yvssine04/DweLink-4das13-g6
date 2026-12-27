package com.dwelink.user.controller;

import com.dwelink.user.dto.response.DemandePharmacienResponse;
import com.dwelink.user.dto.response.UserInternalResponse;
import com.dwelink.user.security.config.SecurityConfig;
import com.dwelink.user.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(UserController.class)
@Import(SecurityConfig.class)
class UserControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private UserService userService;

    @MockBean
    private JwtDecoder jwtDecoder;

    @Test
    void getAllUsers_whenNonAdmin_shouldReturn403() throws Exception {
        mockMvc.perform(get("/api/utilisateurs")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void getAllUsers_whenAdmin_shouldReturn200() throws Exception {
        when(userService.getAllUsers()).thenReturn(List.of(
                new UserInternalResponse(1L, "admin@test.tn", "Admin", "Test", "ADMINISTRATEUR", "ACTIF")
        ));

        mockMvc.perform(get("/api/utilisateurs")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").value("admin@test.tn"));
    }

    @Test
    void getMesDemandes_whenAuthenticated_shouldReturn200() throws Exception {
        DemandePharmacienResponse resp = new DemandePharmacienResponse();
        resp.setId(10L);
        resp.setDiplome("Doctorat en Pharmacie");
        when(userService.getMesDemandesPharmacien(5L)).thenReturn(List.of(resp));

        mockMvc.perform(get("/api/demandes-pharmacien/mes-demandes")
                        .with(jwt().jwt(j -> j.claim("utilisateurId", "5"))
                                .authorities(new SimpleGrantedAuthority("ROLE_PATIENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].diplome").value("Doctorat en Pharmacie"));
    }
}
