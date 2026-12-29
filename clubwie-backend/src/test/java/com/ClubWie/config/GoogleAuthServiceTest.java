package com.ClubWie.config;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class GoogleAuthServiceTest {

    private static final String CLIENT_ID = "test-client.apps.googleusercontent.com";

    private static String claims(String aud, String emailVerified, long exp) {
        return """
                {
                  "aud": "%s",
                  "iss": "https://accounts.google.com",
                  "email": "Member@Example.COM",
                  "email_verified": "%s",
                  "given_name": "Amina",
                  "family_name": "Ben Ali",
                  "exp": "%d"
                }
                """.formatted(aud, emailVerified, exp);
    }

    @Test
    void acceptsVerifiedTokenForConfiguredClient() {
        long exp = Instant.now().plusSeconds(600).getEpochSecond();
        GoogleAuthService service = GoogleAuthService.withFetcher(CLIENT_ID, token ->
                claims(CLIENT_ID, "true", exp));

        GoogleAuthService.GoogleIdentity identity = service.verify("valid-token");

        assertEquals("member@example.com", identity.email());
        assertEquals("Amina", identity.givenName());
        assertEquals("Ben Ali", identity.familyName());
    }

    @Test
    void rejectsWrongAudience() {
        long exp = Instant.now().plusSeconds(600).getEpochSecond();
        GoogleAuthService service = GoogleAuthService.withFetcher(CLIENT_ID, token ->
                claims("another-client.apps.googleusercontent.com", "true", exp));

        ResponseStatusException error = assertThrows(ResponseStatusException.class, () -> service.verify("token"));
        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatusCode());
    }

    @Test
    void rejectsUnverifiedEmail() {
        long exp = Instant.now().plusSeconds(600).getEpochSecond();
        GoogleAuthService service = GoogleAuthService.withFetcher(CLIENT_ID, token ->
                claims(CLIENT_ID, "false", exp));

        ResponseStatusException error = assertThrows(ResponseStatusException.class, () -> service.verify("token"));
        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatusCode());
    }

    @Test
    void rejectsExpiredToken() {
        long exp = Instant.now().minusSeconds(60).getEpochSecond();
        GoogleAuthService service = GoogleAuthService.withFetcher(CLIENT_ID, token ->
                claims(CLIENT_ID, "true", exp));

        ResponseStatusException error = assertThrows(ResponseStatusException.class, () -> service.verify("token"));
        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatusCode());
    }

    @Test
    void rejectsUnconfiguredServer() {
        GoogleAuthService service = GoogleAuthService.withFetcher("", token -> claims(CLIENT_ID, "true", 9999999999L));

        ResponseStatusException error = assertThrows(ResponseStatusException.class, () -> service.verify("token"));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, error.getStatusCode());
    }
}
