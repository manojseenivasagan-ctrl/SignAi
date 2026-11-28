package com.example.SignBridgeAIBackend.dto;

import com.example.SignBridgeAIBackend.entity.User;
import com.example.SignBridgeAIBackend.enums.UserType;
import java.time.Instant;
import java.util.UUID;

public record UserProfileDto(
        UUID id,
        String fullName,
        String email,
        UserType userType,
        String preferredLanguage,
        boolean emailVerified,
        Instant createdAt,
        UserPreferencesDto preferences
) {
    public static UserProfileDto fromEntity(User user) {
        return new UserProfileDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getUserType(),
                user.getPreferredLanguage(),
                user.isEmailVerified(),
                user.getCreatedAt(),
                user.getPreferences() != null ? UserPreferencesDto.fromEntity(user.getPreferences()) : null
        );
    }
}
