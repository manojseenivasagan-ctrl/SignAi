package com.example.SignBridgeAIBackend.controller;

import com.example.SignBridgeAIBackend.dto.ApiMessageResponse;
import com.example.SignBridgeAIBackend.dto.ConversationDto;
import com.example.SignBridgeAIBackend.dto.CreateConversationRequest;
import com.example.SignBridgeAIBackend.security.UserPrincipal;
import com.example.SignBridgeAIBackend.service.ConversationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/conversations")
@SecurityRequirement(name = "cookieAuth")
@Tag(name = "Conversations", description = "Authenticated user conversation history management")
public class ConversationController {

    private final ConversationService conversationService;

    public ConversationController(ConversationService conversationService) {
        this.conversationService = conversationService;
    }

    @GetMapping
    @Operation(summary = "List the authenticated user's conversations")
    public ResponseEntity<List<ConversationDto>> listConversations(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(conversationService.listConversations(principal.getId()));
    }

    @PostMapping
    @Operation(summary = "Save a new conversation and its messages")
    public ResponseEntity<ConversationDto> createConversation(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateConversationRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(conversationService.createConversation(principal.getId(), request));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a single conversation owned by the authenticated user")
    public ResponseEntity<ConversationDto> getConversation(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(conversationService.getConversation(principal.getId(), id));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a single conversation owned by the authenticated user")
    public ResponseEntity<ApiMessageResponse> deleteConversation(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id
    ) {
        conversationService.deleteConversation(principal.getId(), id);
        return ResponseEntity.ok(new ApiMessageResponse("Conversation deleted."));
    }

    @DeleteMapping
    @Operation(summary = "Clear all conversation history for the authenticated user")
    public ResponseEntity<ApiMessageResponse> clearConversations(@AuthenticationPrincipal UserPrincipal principal) {
        conversationService.clearConversations(principal.getId());
        return ResponseEntity.ok(new ApiMessageResponse("Conversation history cleared."));
    }
}
