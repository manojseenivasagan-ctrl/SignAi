package com.example.SignBridgeAIBackend.dto;

import com.example.SignBridgeAIBackend.enums.MessageType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateConversationMessageRequest(
        @NotNull(message = "Message type is required")
        MessageType messageType,

        @NotBlank(message = "Recognized text is required")
        @Size(max = 2000, message = "Recognized text is too long")
        String recognizedText,

        @Size(max = 2000, message = "Translated text is too long")
        String translatedText
) {
}
