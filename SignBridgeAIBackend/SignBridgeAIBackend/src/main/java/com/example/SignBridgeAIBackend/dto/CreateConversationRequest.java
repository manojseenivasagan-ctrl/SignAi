package com.example.SignBridgeAIBackend.dto;

import com.example.SignBridgeAIBackend.enums.ConversationType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CreateConversationRequest(
        @NotNull(message = "Conversation type is required")
        ConversationType conversationType,

        @NotBlank(message = "Source language is required")
        @Size(max = 40, message = "Source language must be 40 characters or fewer")
        String sourceLanguage,

        @NotBlank(message = "Target language is required")
        @Size(max = 40, message = "Target language must be 40 characters or fewer")
        String targetLanguage,

        @NotEmpty(message = "At least one conversation message is required")
        List<@Valid CreateConversationMessageRequest> messages
) {
}
