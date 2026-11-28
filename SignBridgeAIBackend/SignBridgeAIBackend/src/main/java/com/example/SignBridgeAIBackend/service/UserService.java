package com.example.SignBridgeAIBackend.service;

import com.example.SignBridgeAIBackend.dto.UpdateProfileRequest;
import com.example.SignBridgeAIBackend.dto.UserPreferencesDto;
import com.example.SignBridgeAIBackend.dto.UserProfileDto;
import com.example.SignBridgeAIBackend.entity.User;
import com.example.SignBridgeAIBackend.entity.UserPreferences;
import com.example.SignBridgeAIBackend.exception.ResourceNotFoundException;
import com.example.SignBridgeAIBackend.repository.UserPreferencesRepository;
import com.example.SignBridgeAIBackend.repository.UserRepository;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private static final Logger log = LoggerFactory.getLogger(UserService.class);

    private final UserRepository userRepository;
    private final UserPreferencesRepository preferencesRepository;

    public UserService(UserRepository userRepository, UserPreferencesRepository preferencesRepository) {
        this.userRepository = userRepository;
        this.preferencesRepository = preferencesRepository;
    }

    @Transactional(readOnly = true)
    public UserProfileDto getProfile(UUID userId) {
        User user = findUserOrThrow(userId);
        return UserProfileDto.fromEntity(user);
    }

    @Transactional
    public UserProfileDto updateProfile(UUID userId, UpdateProfileRequest request) {
        User user = findUserOrThrow(userId);
        user.setFullName(request.fullName().trim());
        user.setUserType(request.userType());
        user.setPreferredLanguage(request.preferredLanguage().trim());

        User saved = userRepository.save(user);
        log.info("User profile updated: userId={}, userType={}, preferredLanguage={}",
                userId, saved.getUserType(), saved.getPreferredLanguage());
        return UserProfileDto.fromEntity(saved);
    }

    @Transactional
    public UserPreferencesDto getPreferences(UUID userId) {
        UserPreferences preferences = findOrCreatePreferences(userId);
        return UserPreferencesDto.fromEntity(preferences);
    }

    @Transactional
    public UserPreferencesDto updatePreferences(UUID userId, UserPreferencesDto request) {
        UserPreferences preferences = findOrCreatePreferences(userId);
        preferences.setVoiceOutputLanguage(request.voiceOutputLanguage().trim());
        preferences.setTextSize(request.textSize());
        preferences.setCommunicationMode(request.communicationMode());
        preferences.setCaptionsEnabled(request.captionsEnabled());
        preferences.setHighContrastEnabled(request.highContrastEnabled());

        UserPreferences saved = preferencesRepository.save(preferences);
        log.info("User preferences updated: userId={}, mode={}, textSize={}, highContrast={}",
                userId, saved.getCommunicationMode(), saved.getTextSize(), saved.isHighContrastEnabled());
        return UserPreferencesDto.fromEntity(saved);
    }

    private User findUserOrThrow(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User account was not found."));
    }

    private UserPreferences findOrCreatePreferences(UUID userId) {
        return preferencesRepository.findByUserId(userId)
                .orElseGet(() -> {
                    User user = findUserOrThrow(userId);
                    UserPreferences created = UserPreferences.defaultFor(user);
                    user.assignPreferences(created);
                    return preferencesRepository.save(created);
                });
    }
}
