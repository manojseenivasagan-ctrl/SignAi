package com.example.SignBridgeAIBackend.security;

import com.example.SignBridgeAIBackend.config.AppProperties;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import java.util.Optional;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

@Component
public class CookieUtils {

    public static final String ACCESS_TOKEN_COOKIE = "sb_access_token";
    public static final String REFRESH_TOKEN_COOKIE = "sb_refresh_token";

    private final AppProperties appProperties;

    public CookieUtils(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    public void addAuthCookies(
            HttpServletResponse response,
            String accessToken,
            String refreshToken,
            long refreshTtlMs
    ) {
        long accessMaxAgeSeconds = Math.max(1L, appProperties.getJwt().getAccessExpirationMs() / 1000L);
        long refreshMaxAgeSeconds = Math.max(1L, refreshTtlMs / 1000L);

        ResponseCookie accessCookie = buildCookie(ACCESS_TOKEN_COOKIE, accessToken, "/", accessMaxAgeSeconds);
        ResponseCookie refreshCookie = buildCookie(REFRESH_TOKEN_COOKIE, refreshToken, "/api/auth", refreshMaxAgeSeconds);

        response.addHeader(HttpHeaders.SET_COOKIE, accessCookie.toString());
        response.addHeader(HttpHeaders.SET_COOKIE, refreshCookie.toString());
    }

    public void clearAuthCookies(HttpServletResponse response) {
        ResponseCookie accessCookie = buildCookie(ACCESS_TOKEN_COOKIE, "", "/", 0);
        ResponseCookie refreshCookie = buildCookie(REFRESH_TOKEN_COOKIE, "", "/api/auth", 0);

        response.addHeader(HttpHeaders.SET_COOKIE, accessCookie.toString());
        response.addHeader(HttpHeaders.SET_COOKIE, refreshCookie.toString());
    }

    public Optional<String> readCookie(HttpServletRequest request, String cookieName) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return Optional.empty();
        }
        for (Cookie cookie : cookies) {
            if (cookieName.equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                return Optional.of(cookie.getValue());
            }
        }
        return Optional.empty();
    }

    private ResponseCookie buildCookie(String name, String value, String path, long maxAgeSeconds) {
        boolean secure = appProperties.getCookie().isSecure();
        return ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(secure)
                .path(path)
                .sameSite(secure ? "None" : "Lax")
                .maxAge(Duration.ofSeconds(maxAgeSeconds))
                .build();
    }
}
