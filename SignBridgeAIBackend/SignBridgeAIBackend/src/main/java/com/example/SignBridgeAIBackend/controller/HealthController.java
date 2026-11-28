package com.example.SignBridgeAIBackend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Instant;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Health", description = "Public backend status and API entry point")
public class HealthController {

    @GetMapping({"/", "/api/health"})
    @Operation(summary = "Check SignBridge AI backend status and API documentation links")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "service", "SignBridge AI Backend",
                "status", "UP",
                "timestamp", Instant.now().toString(),
                "swaggerUi", "/swagger-ui.html",
                "apiDocs", "/v3/api-docs"
        ));
    }
}
