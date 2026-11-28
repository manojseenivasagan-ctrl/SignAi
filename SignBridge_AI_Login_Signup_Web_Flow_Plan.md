# SignBridge AI – Login & Signup Web Flow Plan

## 1. Project Overview

**SignBridge AI** is a voice-first communication platform designed to help deaf and hard-of-hearing people communicate with hearing people through sign language, text, and speech.

The Round 2 prototype will use:

- **Frontend:** React + Vite
- **UI:** Bootstrap, responsive components, Lucide icons
- **Backend:** Java + Spring Boot
- **Authentication:** Spring Security + JWT (or secure cookie-based authentication)
- **Database:** PostgreSQL
- **Persistence:** Spring Data JPA
- **Password security:** BCrypt

The application should prioritize accessibility and the core communication experience rather than looking like a generic admin dashboard.

## 2. Overall Application Flow

1. Welcome / Landing Page
2. Signup or Login
3. User Profile and Preferences
4. SignBridge Dashboard
5. Sign-to-Speech or Speech-to-Sign Conversation
6. Conversation Result / History

Provide a **Try Demo** option without requiring signup so judges can experience the main flow immediately.

## 3. Pages and Screens

### 3.1 Welcome / Landing Page

- SignBridge AI logo and navigation
- Main heading: **Communication without barriers**
- Short explanation of sign-to-speech and speech-to-sign
- Sign Up, Login, and Try Demo buttons
- Hero illustration showing two people communicating
- Brief accessibility-focused feature highlights

### 3.2 Signup Page

Fields:

- Full name
- Email address
- Password
- Confirm password
- Communication preference / user type: Deaf or Hard-of-Hearing / Hearing User
- Preferred language

Include:

- Password visibility toggle
- Form validation and helpful error messages
- Create Account button
- Link to Login
- Privacy notice explaining how user data is handled

### 3.3 Login Page

- Email address
- Password
- Show / hide password
- Remember me, if supported by the authentication design
- Forgot password link
- Login button
- Link to Signup
- Clear invalid-credentials and account-status messages

### 3.4 User Preferences

- Preferred language
- Voice output language
- Text size
- Communication mode
- Captions enabled / disabled
- Save Preferences button

### 3.5 Dashboard

- Welcome message
- Sign to Speech card
- Speech to Sign card
- Start Conversation button
- Recent conversations (for signed-in users)
- Language and accessibility settings
- Try Demo option for visitors

### 3.6 Conversation Page

- Camera preview for sign recognition
- Microphone control for speech input
- Recognized text display
- Sign animation / avatar area
- Voice playback controls
- Confirmation, edit, retry, and replay actions
- Clear camera and microphone status indicators

### 3.7 Additional Screens and States

These can be separate pages, modals, or reusable components:

- Forgot Password / Reset Password
- Email Verification
- Signup Success
- Profile Settings
- Camera Permission Explanation
- Microphone Permission Explanation
- Loading, empty, error, and retry states
- Logout Confirmation

## 4. Core Communication Workflows

### 4.1 Sign-to-Speech

1. User selects **Sign to Speech**.
2. The app explains and requests camera permission.
3. Camera preview opens.
4. User performs a supported Indian Sign Language (ISL) sign.
5. The recognition model predicts the sign.
6. Recognized text is shown to the user.
7. User confirms or edits the text.
8. Text-to-speech reads the confirmed text aloud.
9. User can retry, clear, or continue the conversation.

### 4.2 Speech-to-Sign

1. User selects **Speech to Sign**.
2. The app explains and requests microphone permission.
3. User speaks in a supported language.
4. Speech recognition converts speech to text.
5. Recognized text is displayed for confirmation or correction.
6. The text is mapped to supported ISL signs or phrases.
7. A sign animation or avatar displays the result.
8. User can replay the animation or enter another phrase.

**MVP scope:** Clearly identify the signs and phrases supported by the prototype. Do not claim full ISL sentence recognition unless it is implemented and tested. Show a friendly fallback when a sign or phrase is not recognized.

## 5. UI Design Direction

### Design System

| Element | Recommendation |
|---|---|
| Primary color | Indigo / Violet |
| Background | White or very light lavender |
| Cards | Rounded corners with subtle borders |
| Typography | Inter or Poppins |
| Buttons | Large, clear, touch-friendly |
| Icons | Lucide icons |
| Layout | Responsive and mobile-first |
| Visuals | Use illustrations only where they clarify the product |

### Accessibility Requirements

- Adjustable text size
- High-contrast mode
- Keyboard navigation
- Visible focus indicators
- Screen-reader labels
- Captions and text for spoken output
- Large touch targets
- Do not rely on color alone to convey status
- Clear camera and microphone status
- Helpful feedback for unrecognized signs or speech
- Ensure the app remains usable without audio

## 6. Frontend Structure

```text
src/
├── assets/
│   └── images/
├── components/
│   ├── common/
│   ├── layout/
│   └── accessibility/
├── pages/
│   ├── LandingPage.jsx
│   ├── LoginPage.jsx
│   ├── SignupPage.jsx
│   ├── PreferencesPage.jsx
│   ├── DashboardPage.jsx
│   └── ConversationPage.jsx
├── services/
│   ├── authService.js
│   ├── userService.js
│   └── conversationService.js
├── hooks/
├── context/
├── routes/
└── styles/
```

Frontend implementation should include protected routes, reusable form components, form validation, loading states, API error handling, and responsive layouts.

## 7. Backend Architecture

```text
React + Vite Frontend
        |
        | REST API
        |
Spring Boot Backend
        |
        |-- Authentication
        |-- User Management
        |-- User Preferences
        |-- Conversation History
        |
AI Processing Layer
        |-- Sign Recognition
        |-- Speech Recognition
        |-- Text-to-Speech
        |-- Sign Animation Mapping
        |
PostgreSQL Database
```

### Backend Components

- Spring Boot
- Spring Security
- JWT authentication or secure HttpOnly cookie-based authentication
- Spring Data JPA
- PostgreSQL
- BCrypt password hashing
- Bean Validation
- REST APIs

The authentication and user-management module should be kept separate from the AI recognition and translation components.

## 8. Database Design

The following tables are planned for the first version.

### 8.1 `users`

Stores account and basic profile information.

| Field | Suggested Type | Description |
|---|---|---|
| `id` | UUID / BIGINT | Primary key; user ID |
| `full_name` | VARCHAR | User's full name |
| `email` | VARCHAR, UNIQUE | Login email address |
| `password_hash` | VARCHAR | BCrypt password hash; never store plain-text passwords |
| `user_type` | VARCHAR / ENUM | Deaf / Hard-of-Hearing / Hearing User |
| `preferred_language` | VARCHAR | User's preferred language, e.g. Tamil, English, Hindi, Telugu |
| `email_verified` | BOOLEAN | Whether the email address has been verified |
| `created_at` | TIMESTAMP | Account creation time |
| `updated_at` | TIMESTAMP | Last profile update time |

### 8.2 `user_preferences`

Stores accessibility and communication preferences for each user.

| Field | Suggested Type | Description |
|---|---|---|
| `user_id` | UUID / BIGINT | Primary key and foreign key to `users.id` |
| `voice_output_language` | VARCHAR | Language used for text-to-speech output |
| `text_size` | VARCHAR / INTEGER | Preferred text size or text-size scale |
| `communication_mode` | VARCHAR / ENUM | Preferred mode, e.g. Sign-to-Speech, Speech-to-Sign, or Both |
| `captions_enabled` | BOOLEAN | Whether captions / text captions are enabled |

Relationship: **One user has one preference record** (one-to-one). Create default preferences during signup or on first access.

### 8.3 `conversations`

Stores conversation session metadata.

| Field | Suggested Type | Description |
|---|---|---|
| `id` | UUID / BIGINT | Primary key; conversation ID |
| `user_id` | UUID / BIGINT | Foreign key to `users.id` |
| `conversation_type` | VARCHAR / ENUM | Sign-to-Speech or Speech-to-Sign |
| `source_language` | VARCHAR | Language of the input |
| `target_language` | VARCHAR | Language of the output |
| `created_at` | TIMESTAMP | Conversation creation time |

Relationship: **One user can have many conversations** (one-to-many).

### 8.4 `conversation_messages` (Optional)

Use this table if the prototype needs message-level conversation history.

| Field | Suggested Type | Description |
|---|---|---|
| `id` | UUID / BIGINT | Primary key; message ID |
| `conversation_id` | UUID / BIGINT | Foreign key to `conversations.id` |
| `message_type` | VARCHAR / ENUM | Sign input, speech input, text, or translated output |
| `recognized_text` | TEXT | Text recognized from sign or speech |
| `translated_text` | TEXT | Final translated / output text |
| `created_at` | TIMESTAMP | Message creation time |

Relationship: **One conversation can have many messages** (one-to-many).

### Database Relationship Summary

```text
users
  |-- one-to-one --> user_preferences
  |
  |-- one-to-many --> conversations
                         |
                         |-- one-to-many --> conversation_messages (optional)
```

### Privacy Notes

- Never store plain-text passwords.
- Do not store camera images, video, or microphone recordings by default.
- Store conversation text only when needed and clearly inform the user.
- Provide a way to clear conversation history.
- Use appropriate access controls so users can access only their own profile and conversations.

## 9. API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/signup` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/auth/me` | Get the authenticated user |
| POST | `/api/auth/logout` | Logout / invalidate session where applicable |
| POST | `/api/auth/verify-email` | Verify email, if email verification is implemented |
| POST | `/api/auth/forgot-password` | Request password reset |
| POST | `/api/auth/reset-password` | Reset password |
| GET | `/api/users/profile` | Get profile |
| PUT | `/api/users/profile` | Update profile |
| GET | `/api/users/preferences` | Get preferences |
| PUT | `/api/users/preferences` | Update preferences |
| GET | `/api/conversations` | Get the user's conversation history |
| POST | `/api/conversations` | Create a conversation record |
| GET | `/api/conversations/{id}` | Get a conversation and its messages |
| DELETE | `/api/conversations/{id}` | Delete a user's conversation |

Protect user and conversation endpoints so the authenticated user can access only their own data.

## 10. Security Requirements

- Hash passwords with BCrypt.
- Validate all request fields using Bean Validation.
- Enforce unique email addresses.
- Configure Spring Security route protection.
- Configure CORS for the deployed frontend origin.
- Use HTTPS in deployment.
- Set token expiration and a suitable refresh-token strategy if JWT is used.
- Prefer secure HttpOnly cookies for long-lived authentication tokens when the architecture supports them.
- Avoid storing sensitive long-lived tokens in `localStorage`.
- Add login rate limiting or throttling.
- Handle invalid credentials and account verification states safely.
- Keep secrets and database credentials in environment variables, never in source control.

## 11. AI and Browser Integration

For the MVP, use supported browser APIs and/or a small model or dataset for the limited demonstration:

- Camera access for sign input
- Sign recognition for a defined set of signs
- Speech recognition for supported languages and browsers
- Text-to-speech for spoken output
- Text-to-sign mapping for a limited set of phrases
- Sign avatar or predefined animation playback

Browser speech recognition support and language availability vary by browser. Show a fallback message or provide a manual text input when speech recognition is unavailable.

## 12. Testing Plan

Test the following:

- Signup, login, logout, and protected routes
- Invalid credentials and duplicate email
- Form validation and password visibility
- Preferences saving and loading
- Camera and microphone permission denied / granted states
- Speech recognition unavailable or inaccurate
- Unrecognized sign and unsupported phrase handling
- Text-to-speech playback and replay
- Conversation history access and deletion
- Mobile responsiveness and accessibility
- End-to-end two-way communication flow

## 13. Deployment and Hackathon Deliverables

- Public GitHub repository
- Frontend and Spring Boot backend deployment
- PostgreSQL database configuration
- Docker Compose startup, if feasible
- Environment variable documentation in `.env.example`
- HTTPS for public demo
- Public or unlisted YouTube demo video (maximum 3 minutes, according to the submission brief)
- Pitch deck PDF
- Optional live demo link

Do not commit secret keys, passwords, tokens, or production environment files.

## 14. MVP Scope and Priorities

| Feature | MVP Priority |
|---|---|
| Signup / Login | Working |
| User preferences | Working |
| Sign-to-Speech | Limited set of supported signs |
| Speech-to-Sign | Limited set of supported phrases |
| Tamil and English | Prioritize first |
| Hindi and Telugu | Add if time permits |
| Sign avatar | Predefined or simple animated avatar |
| Conversation history | Basic text history, optional if time is limited |
| Try Demo | Available without login |

A small, reliable two-way communication demo is more valuable than many incomplete features.

## 15. Implementation Phases

1. **Frontend Setup:** React + Vite, Bootstrap, routing, reusable UI components.
2. **Authentication UI:** Landing, Signup, Login, Forgot Password, and Preferences.
3. **Spring Boot Authentication:** User entity, repository, service, security, and auth APIs.
4. **Database Integration:** PostgreSQL tables and relationships described above.
5. **Dashboard:** Sign-to-Speech and Speech-to-Sign entry points.
6. **Core Communication Prototype:** Camera, microphone, recognition, text-to-speech, and sign animation.
7. **Testing:** Accessibility, responsive UI, errors, and end-to-end flow.
8. **Deployment:** Docker configuration, public repository, demo video, and pitch deck.

## Recommended Implementation Order

**Landing Page → Signup / Login → Preferences → Dashboard → Conversation Screen → AI Integration → Testing → Deployment**

Keep the **Try Demo** flow accessible from the landing page so judges can test the product without creating an account.
