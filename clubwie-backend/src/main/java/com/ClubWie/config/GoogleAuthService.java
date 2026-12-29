package com.ClubWie.config;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.function.Function;

/**
 * Verifies Google Identity Services ID tokens against Google's tokeninfo endpoint.
 * A Google login never grants ADMIN rights; the security filter always assigns ROLE_MEMBER.
 */
@Service
public class GoogleAuthService {

    public record GoogleIdentity(String email, String givenName, String familyName) {}

    private static final String UNCONFIGURED_CLIENT_ID = "YOUR_GOOGLE_WEB_CLIENT_ID";

    private final String clientId;
    private final Function<String, String> tokenInfoFetcher;
    private final ObjectMapper mapper = new ObjectMapper();

    @Autowired
    public GoogleAuthService(
            @Value("${app.google.client-id:}") String clientId,
            @Value("${app.google.tokeninfo-url:https://oauth2.googleapis.com/tokeninfo}") String tokenInfoUrl) {
        this(clientId, token -> fetchFromGoogle(tokenInfoUrl, token));
    }

    static GoogleAuthService withFetcher(String clientId, Function<String, String> tokenInfoFetcher) {
        return new GoogleAuthService(clientId, tokenInfoFetcher);
    }

    private GoogleAuthService(String clientId, Function<String, String> tokenInfoFetcher) {
        this.clientId = clientId == null ? "" : clientId.trim();
        this.tokenInfoFetcher = tokenInfoFetcher;
    }

    private static String fetchFromGoogle(String tokenInfoUrl, String idToken) {
        HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        try {
            URI uri = URI.create(tokenInfoUrl + "?id_token=" + URLEncoder.encode(idToken, StandardCharsets.UTF_8));
            HttpRequest request = HttpRequest.newBuilder(uri)
                    .timeout(Duration.ofSeconds(8))
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Google sign-in token");
            }
            return response.body();
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Could not verify Google sign-in token");
        }
    }

    public GoogleIdentity verify(String idToken) {
        if (clientId.isEmpty() || UNCONFIGURED_CLIENT_ID.equals(clientId)) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Google sign-in is not configured on the server. Set GOOGLE_CLIENT_ID.");
        }
        if (idToken == null || idToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing Google ID token");
        }

        try {
            String body = tokenInfoFetcher.apply(idToken.trim());
            JsonNode claims = mapper.readTree(body);
            String audience = text(claims, "aud");
            if (!clientId.equals(audience)) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google token was issued for another application");
            }

            String issuer = text(claims, "iss");
            if (!"accounts.google.com".equals(issuer) && !"https://accounts.google.com".equals(issuer)) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Google token issuer");
            }

            String email = text(claims, "email");
            if (email == null || email.isBlank() || !"true".equalsIgnoreCase(text(claims, "email_verified"))) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "A verified Google email is required");
            }

            String exp = text(claims, "exp");
            if (exp == null || Long.parseLong(exp) <= Instant.now().getEpochSecond()) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google sign-in token has expired");
            }

            return new GoogleIdentity(email.trim().toLowerCase(), text(claims, "given_name"), text(claims, "family_name"));
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Could not verify Google sign-in token");
        }
    }

    private String text(JsonNode claims, String field) {
        JsonNode value = claims == null ? null : claims.get(field);
        return value == null || value.isNull() ? null : value.asText();
    }
}
