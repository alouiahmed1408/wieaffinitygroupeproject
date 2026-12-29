package com.ClubWie.Actualities;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/actualities")
public class ActualityController {
    public record CommentRequest(String content) {}

    @Autowired
    private ActualityService service;

    private static String viewer(Authentication auth) {
        if (auth == null || auth instanceof AnonymousAuthenticationToken || !auth.isAuthenticated()) return null;
        return auth.getName().trim().toLowerCase();
    }

    private static boolean isAdmin(Authentication auth) {
        return auth != null && auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }

    @GetMapping
    public List<Actuality> all(Authentication auth) { return service.findAll(viewer(auth)); }

    @GetMapping("/{id}")
    public Actuality one(@PathVariable Long id, Authentication auth) { return service.findById(id, viewer(auth)); }

    @PostMapping
    public Actuality create(@RequestBody Actuality a) { return service.create(a); }

    @PutMapping("/{id}")
    public Actuality update(@PathVariable Long id, @RequestBody Actuality a) { return service.update(id, a); }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    // ----- likes and comments -----

    @PostMapping("/{id}/like")
    public Map<String, Object> toggleLike(@PathVariable Long id, Authentication auth) {
        return service.toggleLike(id, viewer(auth));
    }

    @GetMapping("/{id}/comments")
    public List<ActualityComment> comments(@PathVariable Long id, Authentication auth) {
        return service.comments(id, viewer(auth));
    }

    @PostMapping("/{id}/comments")
    public ActualityComment addComment(@PathVariable Long id, @RequestBody CommentRequest body, Authentication auth) {
        return service.addComment(id, viewer(auth), body.content());
    }

    @DeleteMapping("/{id}/comments/{commentId}")
    public ResponseEntity<Void> deleteComment(@PathVariable Long id, @PathVariable Long commentId, Authentication auth) {
        service.deleteComment(id, commentId, viewer(auth), isAdmin(auth));
        return ResponseEntity.noContent().build();
    }
}
