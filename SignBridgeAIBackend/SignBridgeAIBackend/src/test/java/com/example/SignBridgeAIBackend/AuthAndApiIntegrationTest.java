package com.example.SignBridgeAIBackend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.SignBridgeAIBackend.repository.UserRepository;
import com.example.SignBridgeAIBackend.security.CookieUtils;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import java.util.Arrays;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@Transactional
class AuthAndApiIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private MockMvc mockMvc;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();
    }

    @Test
    void fullAuthTokenRotationPreferencesAndConversationOwnershipFlow() throws Exception {
        // 1. Public root health and unauthenticated protected route checks
        mockMvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(get("/api/auth/session"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(false));

        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        // 2. Swagger OpenAPI docs are publicly accessible
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk());

        // 3. Signup creates user, hashes password with BCrypt, and sets HttpOnly cookies
        String signupPayload = """
                {
                  "fullName": "Karthik Subramanian",
                  "email": "karthik@example.com",
                  "password": "StrongPassword123",
                  "confirmPassword": "StrongPassword123",
                  "userType": "DEAF",
                  "preferredLanguage": "Tamil"
                }
                """;

        MvcResult signupResult = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.email").value("karthik@example.com"))
                .andExpect(jsonPath("$.user.preferences.voiceOutputLanguage").value("Tamil"))
                .andReturn();

        JsonNode signupJson = objectMapper.readTree(signupResult.getResponse().getContentAsString());
        String devVerificationToken = signupJson.get("devVerificationToken").asText();
        assertThat(devVerificationToken).isNotBlank();

        var savedUser = userRepository.findByEmailIgnoreCase("karthik@example.com").orElseThrow();
        assertThat(savedUser.getPasswordHash()).isNotEqualTo("StrongPassword123");
        assertThat(passwordEncoder.matches("StrongPassword123", savedUser.getPasswordHash())).isTrue();

        // 4. Duplicate email signup fails with 409
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupPayload))
                .andExpect(status().isConflict());

        // 5. Verify email using SHA-256-backed verification token
        mockMvc.perform(post("/api/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + devVerificationToken + "\"}"))
                .andExpect(status().isOk());

        // 6. Invalid login fails with 401
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"karthik@example.com\",\"password\":\"WrongPass\",\"rememberMe\":false}"))
                .andExpect(status().isUnauthorized());

        // 7. Valid login issues access + refresh cookies
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"karthik@example.com\",\"password\":\"StrongPassword123\",\"rememberMe\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.emailVerified").value(true))
                .andReturn();

        Cookie accessCookie = findCookie(loginResult, CookieUtils.ACCESS_TOKEN_COOKIE);
        Cookie refreshCookie = findCookie(loginResult, CookieUtils.REFRESH_TOKEN_COOKIE);
        assertThat(accessCookie).isNotNull();
        assertThat(refreshCookie).isNotNull();
        assertThat(accessCookie.isHttpOnly()).isTrue();
        assertThat(refreshCookie.isHttpOnly()).isTrue();

        // 8. Authenticated /api/auth/me and /api/auth/session work
        mockMvc.perform(get("/api/auth/me").cookie(accessCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Karthik Subramanian"));

        mockMvc.perform(get("/api/auth/session").cookie(accessCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true))
                .andExpect(jsonPath("$.user.email").value("karthik@example.com"));

        // 9. Refresh rotates refresh token and issues new cookies
        MvcResult refreshResult = mockMvc.perform(post("/api/auth/refresh").cookie(refreshCookie))
                .andExpect(status().isOk())
                .andReturn();

        Cookie rotatedAccess = findCookie(refreshResult, CookieUtils.ACCESS_TOKEN_COOKIE);
        Cookie rotatedRefresh = findCookie(refreshResult, CookieUtils.REFRESH_TOKEN_COOKIE);
        assertThat(rotatedAccess).isNotNull();
        assertThat(rotatedRefresh).isNotNull();
        assertThat(rotatedRefresh.getValue()).isNotEqualTo(refreshCookie.getValue());

        // 10. Replaying the old refresh token is detected and rejected
        mockMvc.perform(post("/api/auth/refresh").cookie(refreshCookie))
                .andExpect(status().isUnauthorized());

        // Because reuse detection revoked all active tokens, the rotated refresh token is now also revoked
        mockMvc.perform(post("/api/auth/refresh").cookie(rotatedRefresh))
                .andExpect(status().isUnauthorized());

        // Re-login to test Preferences and Conversations
        MvcResult reloginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"karthik@example.com\",\"password\":\"StrongPassword123\",\"rememberMe\":false}"))
                .andExpect(status().isOk())
                .andReturn();
        Cookie freshAccess = findCookie(reloginResult, CookieUtils.ACCESS_TOKEN_COOKIE);

        // 11. Update preferences
        mockMvc.perform(put("/api/users/preferences")
                        .cookie(freshAccess)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "voiceOutputLanguage": "English",
                                  "textSize": "LARGE",
                                  "communicationMode": "SIGN_TO_SPEECH",
                                  "captionsEnabled": true,
                                  "highContrastEnabled": true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.textSize").value("LARGE"))
                .andExpect(jsonPath("$.highContrastEnabled").value(true));

        // 12. Create conversation and verify ownership isolation
        String convPayload = """
                {
                  "conversationType": "SIGN_TO_SPEECH",
                  "sourceLanguage": "ISL",
                  "targetLanguage": "English",
                  "messages": [
                    {
                      "messageType": "SIGN_INPUT",
                      "recognizedText": "Hello",
                      "translatedText": "Hello"
                    }
                  ]
                }
                """;
        MvcResult convResult = mockMvc.perform(post("/api/conversations")
                        .cookie(freshAccess)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(convPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.messages[0].recognizedText").value("Hello"))
                .andReturn();
        String convId = objectMapper.readTree(convResult.getResponse().getContentAsString()).get("id").asText();

        // Create a second user and ensure they cannot read or delete User 1's conversation
        MvcResult user2Signup = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Meera Nair",
                                  "email": "meera@example.com",
                                  "password": "AnotherPassword123",
                                  "confirmPassword": "AnotherPassword123",
                                  "userType": "HEARING",
                                  "preferredLanguage": "English"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        Cookie user2Access = findCookie(user2Signup, CookieUtils.ACCESS_TOKEN_COOKIE);

        mockMvc.perform(get("/api/conversations/" + convId).cookie(user2Access))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/conversations/" + convId).cookie(user2Access))
                .andExpect(status().isNotFound());

        // Owner can delete their own conversation
        mockMvc.perform(delete("/api/conversations/" + convId).cookie(freshAccess))
                .andExpect(status().isOk());
    }

    private Cookie findCookie(MvcResult result, String name) {
        Cookie[] cookies = result.getResponse().getCookies();
        if (cookies == null) {
            return null;
        }
        return Arrays.stream(cookies)
                .filter(c -> name.equals(c.getName()))
                .findFirst()
                .orElse(null);
    }
}
