package com.example.SignBridgeAIBackend.entity;

import com.example.SignBridgeAIBackend.enums.CommunicationMode;
import com.example.SignBridgeAIBackend.enums.TextSizeOption;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "user_preferences")
public class UserPreferences {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @OneToOne(fetch = FetchType.LAZY)
    @MapsId
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "voice_output_language", nullable = false, length = 40)
    private String voiceOutputLanguage;

    @Enumerated(EnumType.STRING)
    @Column(name = "text_size", nullable = false, length = 24)
    private TextSizeOption textSize = TextSizeOption.MEDIUM;

    @Enumerated(EnumType.STRING)
    @Column(name = "communication_mode", nullable = false, length = 32)
    private CommunicationMode communicationMode = CommunicationMode.BOTH;

    @Column(name = "captions_enabled", nullable = false)
    private boolean captionsEnabled = true;

    @Column(name = "high_contrast_enabled", nullable = false)
    private boolean highContrastEnabled = false;

    public UserPreferences() {
    }

    /** Creates sensible accessibility defaults matched to the user's preferred language. */
    public static UserPreferences defaultFor(User user) {
        UserPreferences prefs = new UserPreferences();
        prefs.setUser(user);
        String lang = user.getPreferredLanguage() != null && !user.getPreferredLanguage().isBlank()
                ? user.getPreferredLanguage()
                : "English";
        prefs.setVoiceOutputLanguage(lang);
        prefs.setTextSize(TextSizeOption.MEDIUM);
        prefs.setCommunicationMode(CommunicationMode.BOTH);
        prefs.setCaptionsEnabled(true);
        prefs.setHighContrastEnabled(false);
        return prefs;
    }

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public String getVoiceOutputLanguage() {
        return voiceOutputLanguage;
    }

    public void setVoiceOutputLanguage(String voiceOutputLanguage) {
        this.voiceOutputLanguage = voiceOutputLanguage;
    }

    public TextSizeOption getTextSize() {
        return textSize;
    }

    public void setTextSize(TextSizeOption textSize) {
        this.textSize = textSize;
    }

    public CommunicationMode getCommunicationMode() {
        return communicationMode;
    }

    public void setCommunicationMode(CommunicationMode communicationMode) {
        this.communicationMode = communicationMode;
    }

    public boolean isCaptionsEnabled() {
        return captionsEnabled;
    }

    public void setCaptionsEnabled(boolean captionsEnabled) {
        this.captionsEnabled = captionsEnabled;
    }

    public boolean isHighContrastEnabled() {
        return highContrastEnabled;
    }

    public void setHighContrastEnabled(boolean highContrastEnabled) {
        this.highContrastEnabled = highContrastEnabled;
    }
}
