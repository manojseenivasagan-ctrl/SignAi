package com.example.SignBridgeAIBackend.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record SessionResponse(
        boolean authenticated,
        UserProfileDto user
) {
}
