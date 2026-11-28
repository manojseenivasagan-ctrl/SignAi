package com.example.SignBridgeAIBackend.repository;

import com.example.SignBridgeAIBackend.entity.AuthToken;
import com.example.SignBridgeAIBackend.enums.AuthTokenType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuthTokenRepository extends JpaRepository<AuthToken, UUID> {

    Optional<AuthToken> findByTokenHashAndTokenType(String tokenHash, AuthTokenType tokenType);

    void deleteByUserIdAndTokenType(UUID userId, AuthTokenType tokenType);
}
