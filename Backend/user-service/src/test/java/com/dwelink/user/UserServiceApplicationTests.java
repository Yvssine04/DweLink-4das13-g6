package com.dwelink.user;

import com.dwelink.user.dto.request.RegisterRequest;
import com.dwelink.user.dto.response.AuthResponse;
import com.dwelink.user.service.KeycloakAdminClient;
import com.dwelink.user.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@SpringBootTest
@ActiveProfiles("test")
class UserServiceApplicationTests {

    @Autowired
    private UserService userService;

    @MockBean
    private KeycloakAdminClient keycloakAdminClient;

    @Test
    void contextLoads() {
        assertNotNull(userService);
    }

    @Test
    void testRegisterUser() {
        when(keycloakAdminClient.createUser(eq("test@dwelink.tn"), eq("password123"), eq("Amira"), eq("Ben Ali"), anyLong(), eq("PATIENT")))
                .thenReturn("kc-uuid-test");

        RegisterRequest registerReq = new RegisterRequest();
        registerReq.setEmail("test@dwelink.tn");
        registerReq.setMotDePasse("password123");
        registerReq.setPrenom("Amira");
        registerReq.setNom("Ben Ali");
        registerReq.setTelephone("22334455");
        registerReq.setRole("PATIENT");

        AuthResponse authRes = userService.register(registerReq);
        assertNotNull(authRes);
        assertEquals("test@dwelink.tn", authRes.getEmail());
        assertEquals("PATIENT", authRes.getRole());
        assertEquals("ACTIF", authRes.getStatut());
    }
}
