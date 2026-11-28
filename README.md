# SignBridge AI

Voice-first, accessible two-way communication platform connecting Indian Sign Language (ISL), text, and speech.

## Architecture
- **Frontend (`SignBridgeAIFrontend/SignAiFrontend`)**: React 19 + Vite, Bootstrap 5, Lucide icons, React Router, accessible Indigo/Violet theme, high-contrast mode, adjustable text size, and Vite `/api` proxy to Spring Boot.
- **Backend (`SignBridgeAIBackend/SignBridgeAIBackend`)**: Spring Boot 4.2 (Java 25), Spring Security, BCrypt password hashing, HMAC-SHA256 JWT access tokens (`HttpOnly` cookie), SHA-256-hashed refresh/verification/reset tokens with rotation & reuse detection, Spring Data JPA, MySQL (default) + optional `postgres` profile, and Swagger OpenAPI UI.

## Local Setup

1. **Environment variables**
   Copy `.env.example` to `.env` and confirm your credentials (`DB_PASSWORD=root` is pre-configured for local MySQL).

2. **Run Backend (Port 8080)**
   ```powershell
   cd SignBridgeAIBackend\SignBridgeAIBackend
   .\mvnw.cmd spring-boot:run
   ```
   Swagger UI is available at: `http://localhost:8080/swagger-ui.html`

3. **Run Frontend (Port 5173)**
   ```powershell
   cd SignBridgeAIFrontend\SignAiFrontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.

## Testing
- **Backend tests (H2 in-memory):** `.\mvnw.cmd test` inside `SignBridgeAIBackend\SignBridgeAIBackend`
- **Frontend lint & build:** `npm run lint && npm run build` inside `SignBridgeAIFrontend\SignAiFrontend`
