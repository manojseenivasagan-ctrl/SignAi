package com.example.SignBridgeAIBackend.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AuthResponse(
        String message,
        UserProfileDto user,
        String devVerificationToken
) {
    public AuthResponse(String message, UserProfileDto user) {
        this(message, user, null);
    }
}
