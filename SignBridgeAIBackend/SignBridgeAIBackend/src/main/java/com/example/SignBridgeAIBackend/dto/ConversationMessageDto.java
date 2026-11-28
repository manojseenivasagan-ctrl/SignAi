package com.example.SignBridgeAIBackend.dto;

import com.example.SignBridgeAIBackend.entity.ConversationMessage;
import com.example.SignBridgeAIBackend.enums.MessageType;
import java.time.Instant;
import java.util.UUID;

public record ConversationMessageDto(
        UUID id,
        MessageType messageType,
        String recognizedText,
        String translatedText,
        Instant createdAt
) {
    public static ConversationMessageDto fromEntity(ConversationMessage message) {
        return new ConversationMessageDto(
                message.getId(),
                message.getMessageType(),
                message.getRecognizedText(),
                message.getTranslatedText(),
                message.getCreatedAt()
        );
    }
}
