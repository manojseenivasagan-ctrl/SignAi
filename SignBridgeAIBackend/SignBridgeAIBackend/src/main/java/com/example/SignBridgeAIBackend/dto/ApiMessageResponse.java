package com.example.SignBridgeAIBackend.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiMessageResponse(
        String message,
        String devToken
) {
    public ApiMessageResponse(String message) {
        this(message, null);
    }
}
