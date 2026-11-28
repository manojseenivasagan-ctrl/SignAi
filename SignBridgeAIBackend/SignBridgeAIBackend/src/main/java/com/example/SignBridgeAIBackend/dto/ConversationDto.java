package com.example.SignBridgeAIBackend.dto;

import com.example.SignBridgeAIBackend.entity.Conversation;
import com.example.SignBridgeAIBackend.enums.ConversationType;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ConversationDto(
        UUID id,
        ConversationType conversationType,
        String sourceLanguage,
        String targetLanguage,
        Instant createdAt,
        List<ConversationMessageDto> messages
) {
    public static ConversationDto fromEntity(Conversation conversation, boolean includeMessages) {
        List<ConversationMessageDto> messageDtos = includeMessages
                ? conversation.getMessages().stream().map(ConversationMessageDto::fromEntity).toList()
                : List.of();
        return new ConversationDto(
                conversation.getId(),
                conversation.getConversationType(),
                conversation.getSourceLanguage(),
                conversation.getTargetLanguage(),
                conversation.getCreatedAt(),
                messageDtos
        );
    }
}
