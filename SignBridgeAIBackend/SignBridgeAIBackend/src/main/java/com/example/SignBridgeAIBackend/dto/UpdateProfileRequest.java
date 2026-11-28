package com.example.SignBridgeAIBackend.dto;

import com.example.SignBridgeAIBackend.enums.UserType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 120, message = "Full name must be between 2 and 120 characters")
        String fullName,

        @NotNull(message = "User type is required")
        UserType userType,

        @NotBlank(message = "Preferred language is required")
        @Size(max = 40, message = "Preferred language must be 40 characters or fewer")
        String preferredLanguage
) {
}
