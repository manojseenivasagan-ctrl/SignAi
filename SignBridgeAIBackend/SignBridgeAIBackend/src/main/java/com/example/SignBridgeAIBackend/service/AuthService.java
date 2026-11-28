package com.example.SignBridgeAIBackend.service;

import com.example.SignBridgeAIBackend.config.AppProperties;
import com.example.SignBridgeAIBackend.dto.ApiMessageResponse;
import com.example.SignBridgeAIBackend.dto.AuthResponse;
import com.example.SignBridgeAIBackend.dto.ForgotPasswordRequest;
import com.example.SignBridgeAIBackend.dto.LoginRequest;
import com.example.SignBridgeAIBackend.dto.ResetPasswordRequest;
import com.example.SignBridgeAIBackend.dto.SessionResponse;
import com.example.SignBridgeAIBackend.dto.SignupRequest;
import com.example.SignBridgeAIBackend.dto.UserProfileDto;
import com.example.SignBridgeAIBackend.dto.VerifyEmailRequest;
import com.example.SignBridgeAIBackend.entity.AuthToken;
import com.example.SignBridgeAIBackend.entity.RefreshToken;
import com.example.SignBridgeAIBackend.entity.User;
import com.example.SignBridgeAIBackend.entity.UserPreferences;
import com.example.SignBridgeAIBackend.enums.AuthTokenType;
import com.example.SignBridgeAIBackend.exception.BadRequestException;
import com.example.SignBridgeAIBackend.exception.ConflictException;
import com.example.SignBridgeAIBackend.exception.UnauthorizedException;
import com.example.SignBridgeAIBackend.repository.AuthTokenRepository;
import com.example.SignBridgeAIBackend.repository.RefreshTokenRepository;
import com.example.SignBridgeAIBackend.repository.UserRepository;
import com.example.SignBridgeAIBackend.security.CookieUtils;
import com.example.SignBridgeAIBackend.security.JwtService;
import com.example.SignBridgeAIBackend.security.LoginRateLimiter;
import com.example.SignBridgeAIBackend.security.TokenCryptoUtils;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private static final Duration EMAIL_VERIFICATION_TTL = Duration.ofHours(24);
    private static final Duration PASSWORD_RESET_TTL = Duration.ofMinutes(15);

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final AuthTokenRepository authTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CookieUtils cookieUtils;
    private final AppProperties appProperties;
    private final LoginRateLimiter loginRateLimiter;

    public AuthService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            AuthTokenRepository authTokenRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            CookieUtils cookieUtils,
            AppProperties appProperties,
            LoginRateLimiter loginRateLimiter
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.authTokenRepository = authTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.cookieUtils = cookieUtils;
        this.appProperties = appProperties;
        this.loginRateLimiter = loginRateLimiter;
    }

    @Transactional
    public AuthResponse signup(SignupRequest request, HttpServletResponse response) {
        String normalizedEmail = normalizeEmail(request.email());

        if (!request.password().equals(request.confirmPassword())) {
            throw new BadRequestException("Password and confirm password do not match.");
        }
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            log.warn("Signup rejected for duplicate email={}", normalizedEmail);
            throw new ConflictException("An account with this email address already exists.");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setUserType(request.userType());
        user.setPreferredLanguage(request.preferredLanguage().trim());
        user.setEmailVerified(false);
        user.assignPreferences(UserPreferences.defaultFor(user));

        User savedUser = userRepository.save(user);
        String verificationToken = createActionToken(savedUser, AuthTokenType.EMAIL_VERIFICATION, EMAIL_VERIFICATION_TTL);
        issueSessionCookies(savedUser, false, response);

        log.info("User signed up successfully: userId={}, email={}, userType={}",
                savedUser.getId(), savedUser.getEmail(), savedUser.getUserType());

        return new AuthResponse(
                "Account created successfully.",
                UserProfileDto.fromEntity(savedUser),
                verificationToken
        );
    }

    @Transactional
    public AuthResponse login(LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse response) {
        String normalizedEmail = normalizeEmail(request.email());
        String rateKey = resolveRateKey(httpRequest, normalizedEmail);
        loginRateLimiter.checkAllowed(rateKey);

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail).orElse(null);
        if (user == null || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            log.warn("Failed login attempt for email={} from ip={}", normalizedEmail, resolveClientIp(httpRequest));
            throw new UnauthorizedException("Invalid email address or password.");
        }

        loginRateLimiter.reset(rateKey);
        issueSessionCookies(user, request.rememberMe(), response);

        log.info("User signed in successfully: userId={}, email={}, rememberMe={}",
                user.getId(), user.getEmail(), request.rememberMe());

        return new AuthResponse("Signed in successfully.", UserProfileDto.fromEntity(user));
    }

    @Transactional(noRollbackFor = UnauthorizedException.class)
    public AuthResponse refresh(HttpServletRequest request, HttpServletResponse response) {
        String rawRefreshToken = cookieUtils.readCookie(request, CookieUtils.REFRESH_TOKEN_COOKIE)
                .orElseThrow(() -> new UnauthorizedException("Refresh token is missing. Please sign in again."));

        String tokenHash = TokenCryptoUtils.sha256Hex(rawRefreshToken);
        RefreshToken existingToken = refreshTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> {
                    log.warn("Refresh rejected: unknown refresh token presented");
                    return new UnauthorizedException("Invalid refresh session. Please sign in again.");
                });

        User user = existingToken.getUser();
        Instant now = Instant.now();

        if (existingToken.isRevoked()) {
            log.warn("Revoked refresh token reuse detected for userId={}; revoking all active sessions", user.getId());
            refreshTokenRepository.revokeAllActiveByUserId(user.getId());
            cookieUtils.clearAuthCookies(response);
            throw new UnauthorizedException("Session was revoked. Please sign in again.");
        }

        if (existingToken.isExpired(now)) {
            existingToken.setRevoked(true);
            refreshTokenRepository.save(existingToken);
            cookieUtils.clearAuthCookies(response);
            log.info("Expired refresh token rejected for userId={}", user.getId());
            throw new UnauthorizedException("Your session has expired. Please sign in again.");
        }

        String nextRawRefresh = issueSessionCookies(user, existingToken.isRememberMe(), response);
        existingToken.setRevoked(true);
        existingToken.setReplacedByTokenHash(TokenCryptoUtils.sha256Hex(nextRawRefresh));
        refreshTokenRepository.save(existingToken);

        log.info("Refresh token rotated successfully for userId={}", user.getId());
        return new AuthResponse("Session refreshed.", UserProfileDto.fromEntity(user));
    }

    @Transactional
    public ApiMessageResponse logout(HttpServletRequest request, HttpServletResponse response) {
        cookieUtils.readCookie(request, CookieUtils.REFRESH_TOKEN_COOKIE).ifPresent(rawToken -> {
            String hash = TokenCryptoUtils.sha256Hex(rawToken);
            refreshTokenRepository.findByTokenHash(hash).ifPresent(token -> {
                token.setRevoked(true);
                refreshTokenRepository.save(token);
                log.info("User signed out and refresh token revoked: userId={}", token.getUser().getId());
            });
        });
        cookieUtils.clearAuthCookies(response);
        return new ApiMessageResponse("Logged out successfully.");
    }

    @Transactional
    public ApiMessageResponse logoutAll(UUID userId, HttpServletResponse response) {
        int revokedCount = refreshTokenRepository.revokeAllActiveByUserId(userId);
        cookieUtils.clearAuthCookies(response);
        log.info("Revoked all active sessions for userId={}, count={}", userId, revokedCount);
        return new ApiMessageResponse("All active sessions have been signed out.");
    }

    @Transactional(readOnly = true)
    public UserProfileDto getCurrentUser(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UnauthorizedException("Authenticated user no longer exists."));
        return UserProfileDto.fromEntity(user);
    }

    @Transactional(noRollbackFor = UnauthorizedException.class)
    public SessionResponse getSession(UUID authenticatedUserId, HttpServletRequest request, HttpServletResponse response) {
        if (authenticatedUserId != null) {
            return userRepository.findById(authenticatedUserId)
                    .map(user -> new SessionResponse(true, UserProfileDto.fromEntity(user)))
                    .orElseGet(() -> new SessionResponse(false, null));
        }

        if (cookieUtils.readCookie(request, CookieUtils.REFRESH_TOKEN_COOKIE).isEmpty()) {
            return new SessionResponse(false, null);
        }

        try {
            AuthResponse refreshed = refresh(request, response);
            return new SessionResponse(true, refreshed.user());
        } catch (UnauthorizedException ex) {
            cookieUtils.clearAuthCookies(response);
            return new SessionResponse(false, null);
        }
    }

    @Transactional
    public ApiMessageResponse verifyEmail(VerifyEmailRequest request) {
        String tokenHash = TokenCryptoUtils.sha256Hex(request.token().trim());
        AuthToken token = authTokenRepository
                .findByTokenHashAndTokenType(tokenHash, AuthTokenType.EMAIL_VERIFICATION)
                .orElseThrow(() -> new BadRequestException("Invalid email verification token."));

        Instant now = Instant.now();
        if (!token.isUsable(now)) {
            throw new BadRequestException("This verification token has expired or has already been used.");
        }

        User user = token.getUser();
        user.setEmailVerified(true);
        token.setUsedAt(now);
        userRepository.save(user);
        authTokenRepository.save(token);

        log.info("Email verified successfully for userId={}, email={}", user.getId(), user.getEmail());
        return new ApiMessageResponse("Email address verified successfully.");
    }

    @Transactional
    public ApiMessageResponse forgotPassword(ForgotPasswordRequest request, HttpServletRequest httpRequest) {
        String normalizedEmail = normalizeEmail(request.email());
        loginRateLimiter.checkAllowed("reset:" + resolveClientIp(httpRequest));

        String devResetToken = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .map(user -> {
                    String rawToken = createActionToken(user, AuthTokenType.PASSWORD_RESET, PASSWORD_RESET_TTL);
                    log.info("Password reset token generated for userId={}, email={}", user.getId(), user.getEmail());
                    return rawToken;
                })
                .orElse(null);

        return new ApiMessageResponse(
                "If an account exists with that email, password reset instructions have been generated.",
                devResetToken
        );
    }

    @Transactional
    public ApiMessageResponse resetPassword(ResetPasswordRequest request, HttpServletResponse response) {
        if (!request.newPassword().equals(request.confirmPassword())) {
            throw new BadRequestException("New password and confirm password do not match.");
        }

        String tokenHash = TokenCryptoUtils.sha256Hex(request.token().trim());
        AuthToken token = authTokenRepository
                .findByTokenHashAndTokenType(tokenHash, AuthTokenType.PASSWORD_RESET)
                .orElseThrow(() -> new BadRequestException("Invalid password reset token."));

        Instant now = Instant.now();
        if (!token.isUsable(now)) {
            throw new BadRequestException("This password reset token has expired or has already been used.");
        }

        User user = token.getUser();
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        token.setUsedAt(now);
        userRepository.save(user);
        authTokenRepository.save(token);

        int revokedSessions = refreshTokenRepository.revokeAllActiveByUserId(user.getId());
        cookieUtils.clearAuthCookies(response);

        log.info("Password reset completed for userId={}; revokedSessions={}", user.getId(), revokedSessions);
        return new ApiMessageResponse("Password has been reset successfully. Please sign in with your new password.");
    }

    private String issueSessionCookies(User user, boolean rememberMe, HttpServletResponse response) {
        String accessToken = jwtService.generateAccessToken(user);
        String rawRefreshToken = TokenCryptoUtils.generateOpaqueToken();
        long refreshTtlMs = rememberMe
                ? appProperties.getJwt().getRememberMeExpirationMs()
                : appProperties.getJwt().getRefreshExpirationMs();

        RefreshToken refreshEntity = new RefreshToken();
        refreshEntity.setUser(user);
        refreshEntity.setTokenHash(TokenCryptoUtils.sha256Hex(rawRefreshToken));
        refreshEntity.setExpiresAt(Instant.now().plusMillis(refreshTtlMs));
        refreshEntity.setRememberMe(rememberMe);
        refreshTokenRepository.save(refreshEntity);

        cookieUtils.addAuthCookies(response, accessToken, rawRefreshToken, refreshTtlMs);
        return rawRefreshToken;
    }

    private String createActionToken(User user, AuthTokenType tokenType, Duration ttl) {
        authTokenRepository.deleteByUserIdAndTokenType(user.getId(), tokenType);

        String rawToken = TokenCryptoUtils.generateOpaqueToken();
        AuthToken token = new AuthToken();
        token.setUser(user);
        token.setTokenType(tokenType);
        token.setTokenHash(TokenCryptoUtils.sha256Hex(rawToken));
        token.setExpiresAt(Instant.now().plus(ttl));
        authTokenRepository.save(token);
        return rawToken;
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String resolveRateKey(HttpServletRequest request, String email) {
        return resolveClientIp(request) + ":" + email;
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
