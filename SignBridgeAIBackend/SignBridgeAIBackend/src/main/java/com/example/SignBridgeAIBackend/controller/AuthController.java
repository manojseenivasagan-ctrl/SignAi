package com.example.SignBridgeAIBackend.controller;

import com.example.SignBridgeAIBackend.dto.ApiMessageResponse;
import com.example.SignBridgeAIBackend.dto.AuthResponse;
import com.example.SignBridgeAIBackend.dto.ForgotPasswordRequest;
import com.example.SignBridgeAIBackend.dto.LoginRequest;
import com.example.SignBridgeAIBackend.dto.ResetPasswordRequest;
import com.example.SignBridgeAIBackend.dto.SessionResponse;
import com.example.SignBridgeAIBackend.dto.SignupRequest;
import com.example.SignBridgeAIBackend.dto.UserProfileDto;
import com.example.SignBridgeAIBackend.dto.VerifyEmailRequest;
import com.example.SignBridgeAIBackend.security.UserPrincipal;
import com.example.SignBridgeAIBackend.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication", description = "Signup, login, JWT/refresh token rotation, logout, verification, and password reset")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/signup")
    @Operation(summary = "Register a new user and start an authenticated session")
    public ResponseEntity<AuthResponse> signup(
            @Valid @RequestBody SignupRequest request,
            HttpServletResponse response
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.signup(request, response));
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate with email and password, issuing HttpOnly access and refresh cookies")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse response
    ) {
        return ResponseEntity.ok(authService.login(request, httpRequest, response));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Rotate refresh token cookie and issue a fresh JWT access token cookie")
    public ResponseEntity<AuthResponse> refresh(
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        return ResponseEntity.ok(authService.refresh(request, response));
    }

    @GetMapping("/me")
    @SecurityRequirement(name = "cookieAuth")
    @Operation(summary = "Get the currently authenticated user profile and preferences")
    public ResponseEntity<UserProfileDto> me(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(authService.getCurrentUser(principal.getId()));
    }

    @GetMapping("/session")
    @Operation(summary = "Check current browser session without returning 401 for unauthenticated visitors")
    public ResponseEntity<SessionResponse> session(
            @AuthenticationPrincipal UserPrincipal principal,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        return ResponseEntity.ok(
                authService.getSession(principal != null ? principal.getId() : null, request, response)
        );
    }

    @PostMapping("/logout")
    @Operation(summary = "Revoke the active refresh token and clear authentication cookies")
    public ResponseEntity<ApiMessageResponse> logout(
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        return ResponseEntity.ok(authService.logout(request, response));
    }

    @PostMapping("/logout-all")
    @SecurityRequirement(name = "cookieAuth")
    @Operation(summary = "Revoke all active refresh sessions for the authenticated user")
    public ResponseEntity<ApiMessageResponse> logoutAll(
            @AuthenticationPrincipal UserPrincipal principal,
            HttpServletResponse response
    ) {
        return ResponseEntity.ok(authService.logoutAll(principal.getId(), response));
    }

    @PostMapping("/verify-email")
    @Operation(summary = "Verify email address using a SHA-256-backed verification token")
    public ResponseEntity<ApiMessageResponse> verifyEmail(@Valid @RequestBody VerifyEmailRequest request) {
        return ResponseEntity.ok(authService.verifyEmail(request));
    }

    @PostMapping("/forgot-password")
    @Operation(summary = "Request a password reset token")
    public ResponseEntity<ApiMessageResponse> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(authService.forgotPassword(request, httpRequest));
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Reset password using a valid reset token and revoke active sessions")
    public ResponseEntity<ApiMessageResponse> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request,
            HttpServletResponse response
    ) {
        return ResponseEntity.ok(authService.resetPassword(request, response));
    }
}
