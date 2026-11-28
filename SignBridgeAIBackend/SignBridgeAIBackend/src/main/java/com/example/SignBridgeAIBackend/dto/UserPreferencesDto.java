package com.example.SignBridgeAIBackend.dto;

import com.example.SignBridgeAIBackend.entity.UserPreferences;
import com.example.SignBridgeAIBackend.enums.CommunicationMode;
import com.example.SignBridgeAIBackend.enums.TextSizeOption;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UserPreferencesDto(
        @NotBlank(message = "Voice output language is required")
        @Size(max = 40, message = "Voice output language must be 40 characters or fewer")
        String voiceOutputLanguage,

        @NotNull(message = "Text size is required")
        TextSizeOption textSize,

        @NotNull(message = "Communication mode is required")
        CommunicationMode communicationMode,

        boolean captionsEnabled,

        boolean highContrastEnabled
) {
    public static UserPreferencesDto fromEntity(UserPreferences prefs) {
        return new UserPreferencesDto(
                prefs.getVoiceOutputLanguage(),
                prefs.getTextSize(),
                prefs.getCommunicationMode(),
                prefs.isCaptionsEnabled(),
                prefs.isHighContrastEnabled()
        );
    }
}
