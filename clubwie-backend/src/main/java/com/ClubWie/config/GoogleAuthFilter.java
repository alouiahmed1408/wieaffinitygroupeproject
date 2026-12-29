package com.ClubWie.config;

import com.ClubWie.Members.Membere;
import com.ClubWie.Members.MemberRepo;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Accepts a verified Google ID token as a Bearer credential for member endpoints.
 * Classic email/password Basic authentication keeps working unchanged.
 */
public class GoogleAuthFilter extends OncePerRequestFilter {

    private final GoogleAuthService googleAuthService;
    private final MemberRepo memberRepo;

    public GoogleAuthFilter(GoogleAuthService googleAuthService, MemberRepo memberRepo) {
        this.googleAuthService = googleAuthService;
        this.memberRepo = memberRepo;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header == null || !header.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        try {
            GoogleAuthService.GoogleIdentity identity = googleAuthService.verify(header.substring(7));
            Membere member = memberRepo.findByEmail(identity.email());
            if (member == null) {
                writeUnauthorized(response, "This Google account is not registered yet. Join us first.");
                return;
            }
            var auth = new UsernamePasswordAuthenticationToken(
                    member.getEmail(), null, List.of(new SimpleGrantedAuthority("ROLE_MEMBER")));
            SecurityContextHolder.getContext().setAuthentication(auth);
        } catch (Exception e) {
            SecurityContextHolder.clearContext();
            writeUnauthorized(response, "Google sign-in expired or invalid. Please sign in with Google again.");
            return;
        }
        filterChain.doFilter(request, response);
    }

    private void writeUnauthorized(HttpServletResponse response, String message) throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"error\":\"" + message.replace("\"", "") + "\"}");
    }
}
