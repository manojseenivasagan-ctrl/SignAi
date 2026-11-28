package com.example.SignBridgeAIBackend.service;

import com.example.SignBridgeAIBackend.dto.ConversationDto;
import com.example.SignBridgeAIBackend.dto.CreateConversationMessageRequest;
import com.example.SignBridgeAIBackend.dto.CreateConversationRequest;
import com.example.SignBridgeAIBackend.entity.Conversation;
import com.example.SignBridgeAIBackend.entity.ConversationMessage;
import com.example.SignBridgeAIBackend.entity.User;
import com.example.SignBridgeAIBackend.exception.ResourceNotFoundException;
import com.example.SignBridgeAIBackend.repository.ConversationRepository;
import com.example.SignBridgeAIBackend.repository.UserRepository;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ConversationService {

    private static final Logger log = LoggerFactory.getLogger(ConversationService.class);

    private final ConversationRepository conversationRepository;
    private final UserRepository userRepository;

    public ConversationService(ConversationRepository conversationRepository, UserRepository userRepository) {
        this.conversationRepository = conversationRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<ConversationDto> listConversations(UUID userId) {
        return conversationRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(conv -> ConversationDto.fromEntity(conv, true))
                .toList();
    }

    @Transactional
    public ConversationDto createConversation(UUID userId, CreateConversationRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User account was not found."));

        Conversation conversation = new Conversation();
        conversation.setUser(user);
        conversation.setConversationType(request.conversationType());
        conversation.setSourceLanguage(request.sourceLanguage().trim());
        conversation.setTargetLanguage(request.targetLanguage().trim());

        for (CreateConversationMessageRequest msgReq : request.messages()) {
            ConversationMessage message = new ConversationMessage();
            message.setMessageType(msgReq.messageType());
            message.setRecognizedText(msgReq.recognizedText().trim());
            message.setTranslatedText(
                    msgReq.translatedText() != null ? msgReq.translatedText().trim() : msgReq.recognizedText().trim()
            );
            conversation.addMessage(message);
        }

        Conversation saved = conversationRepository.save(conversation);
        log.info("Conversation saved: conversationId={}, userId={}, type={}, messageCount={}",
                saved.getId(), userId, saved.getConversationType(), saved.getMessages().size());
        return ConversationDto.fromEntity(saved, true);
    }

    @Transactional(readOnly = true)
    public ConversationDto getConversation(UUID userId, UUID conversationId) {
        Conversation conversation = conversationRepository.findByIdAndUserId(conversationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation was not found."));
        return ConversationDto.fromEntity(conversation, true);
    }

    @Transactional
    public void deleteConversation(UUID userId, UUID conversationId) {
        long deleted = conversationRepository.deleteByIdAndUserId(conversationId, userId);
        if (deleted == 0) {
            throw new ResourceNotFoundException("Conversation was not found.");
        }
        log.info("Conversation deleted: conversationId={}, userId={}", conversationId, userId);
    }

    @Transactional
    public void clearConversations(UUID userId) {
        conversationRepository.deleteAllByUserId(userId);
        log.info("Cleared all conversation history for userId={}", userId);
    }
}
