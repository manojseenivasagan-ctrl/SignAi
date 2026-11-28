package com.example.SignBridgeAIBackend.controller;

import com.example.SignBridgeAIBackend.dto.UpdateProfileRequest;
import com.example.SignBridgeAIBackend.dto.UserPreferencesDto;
import com.example.SignBridgeAIBackend.dto.UserProfileDto;
import com.example.SignBridgeAIBackend.security.UserPrincipal;
import com.example.SignBridgeAIBackend.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@SecurityRequirement(name = "cookieAuth")
@Tag(name = "Users & Preferences", description = "Authenticated user profile and accessibility preferences")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/profile")
    @Operation(summary = "Get the authenticated user's profile")
    public ResponseEntity<UserProfileDto> getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(userService.getProfile(principal.getId()));
    }

    @PutMapping("/profile")
    @Operation(summary = "Update the authenticated user's profile")
    public ResponseEntity<UserProfileDto> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        return ResponseEntity.ok(userService.updateProfile(principal.getId(), request));
    }

    @GetMapping("/preferences")
    @Operation(summary = "Get the authenticated user's accessibility and communication preferences")
    public ResponseEntity<UserPreferencesDto> getPreferences(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(userService.getPreferences(principal.getId()));
    }

    @PutMapping("/preferences")
    @Operation(summary = "Update the authenticated user's accessibility and communication preferences")
    public ResponseEntity<UserPreferencesDto> updatePreferences(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UserPreferencesDto request
    ) {
        return ResponseEntity.ok(userService.updatePreferences(principal.getId(), request));
    }
}
