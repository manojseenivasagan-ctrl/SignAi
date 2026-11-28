package com.example.SignBridgeAIBackend;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.SignBridgeAIBackend.entity.AuthToken;
import com.example.SignBridgeAIBackend.entity.Conversation;
import com.example.SignBridgeAIBackend.entity.ConversationMessage;
import com.example.SignBridgeAIBackend.entity.RefreshToken;
import com.example.SignBridgeAIBackend.entity.User;
import com.example.SignBridgeAIBackend.entity.UserPreferences;
import com.example.SignBridgeAIBackend.enums.AuthTokenType;
import com.example.SignBridgeAIBackend.enums.ConversationType;
import com.example.SignBridgeAIBackend.enums.MessageType;
import com.example.SignBridgeAIBackend.enums.UserType;
import com.example.SignBridgeAIBackend.repository.AuthTokenRepository;
import com.example.SignBridgeAIBackend.repository.ConversationRepository;
import com.example.SignBridgeAIBackend.repository.RefreshTokenRepository;
import com.example.SignBridgeAIBackend.repository.UserPreferencesRepository;
import com.example.SignBridgeAIBackend.repository.UserRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class PersistenceSchemaTest {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserPreferencesRepository preferencesRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private AuthTokenRepository authTokenRepository;

    @Autowired
    private ConversationRepository conversationRepository;

    @Test
    void persistsUserPreferencesTokensAndConversations() {
        User user = new User();
        user.setFullName("Ananya Krishnan");
        user.setEmail("ananya@example.com");
        user.setPasswordHash("$2a$12$exampleBcryptHashValue123456789012345678901234567890");
        user.setUserType(UserType.DEAF);
        user.setPreferredLanguage("Tamil");
        user.assignPreferences(UserPreferences.defaultFor(user));

        User savedUser = userRepository.saveAndFlush(user);

        assertThat(savedUser.getId()).isNotNull();
        assertThat(userRepository.existsByEmailIgnoreCase("ANANYA@EXAMPLE.COM")).isTrue();
        assertThat(preferencesRepository.findByUserId(savedUser.getId()))
                .isPresent()
                .get()
                .satisfies(prefs -> {
                    assertThat(prefs.getVoiceOutputLanguage()).isEqualTo("Tamil");
                    assertThat(prefs.isCaptionsEnabled()).isTrue();
                });

        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setUser(savedUser);
        refreshToken.setTokenHash("a".repeat(64));
        refreshToken.setExpiresAt(Instant.now().plus(7, ChronoUnit.DAYS));
        refreshToken.setRememberMe(true);
        refreshTokenRepository.saveAndFlush(refreshToken);

        assertThat(refreshTokenRepository.findByTokenHash("a".repeat(64))).isPresent();
        int revokedCount = refreshTokenRepository.revokeAllActiveByUserId(savedUser.getId());
        assertThat(revokedCount).isEqualTo(1);

        AuthToken authToken = new AuthToken();
        authToken.setUser(savedUser);
        authToken.setTokenType(AuthTokenType.EMAIL_VERIFICATION);
        authToken.setTokenHash("b".repeat(64));
        authToken.setExpiresAt(Instant.now().plus(1, ChronoUnit.DAYS));
        authTokenRepository.saveAndFlush(authToken);

        assertThat(authTokenRepository.findByTokenHashAndTokenType("b".repeat(64), AuthTokenType.EMAIL_VERIFICATION))
                .isPresent();

        Conversation conversation = new Conversation();
        conversation.setUser(savedUser);
        conversation.setConversationType(ConversationType.SIGN_TO_SPEECH);
        conversation.setSourceLanguage("ISL");
        conversation.setTargetLanguage("Tamil");

        ConversationMessage message = new ConversationMessage();
        message.setMessageType(MessageType.SIGN_INPUT);
        message.setRecognizedText("Vanakkam");
        message.setTranslatedText("Vanakkam");
        conversation.addMessage(message);

        Conversation savedConversation = conversationRepository.saveAndFlush(conversation);
        assertThat(conversationRepository.findByIdAndUserId(savedConversation.getId(), savedUser.getId()))
                .isPresent();
        assertThat(conversationRepository.findByUserIdOrderByCreatedAtDesc(savedUser.getId()))
                .hasSize(1);
    }
}
