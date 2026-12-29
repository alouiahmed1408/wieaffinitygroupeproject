package com.ClubWie.Actualities;

import com.ClubWie.Admin.AdminRepo;
import com.ClubWie.Events.Event;
import com.ClubWie.Events.EventRepo;
import com.ClubWie.Members.MemberRepo;
import com.ClubWie.Members.Membere;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@Service
public class ActualityService {
    private static final int MAX_COMMENT_LENGTH = 1000;

    @Autowired
    private ActualityRepo repo;
    @Autowired
    private ActualityCommentRepo commentRepo;
    @Autowired
    private ActualityLikeRepo likeRepo;
    @Autowired
    private EventRepo eventRepo;
    @Autowired
    private MemberRepo memberRepo;
    @Autowired
    private AdminRepo adminRepo;

    // ---------- reading ----------

    public List<Actuality> findAll(String viewerEmail) {
        List<Actuality> list = repo.findAllByOrderByPublishedAtDesc();
        list.forEach(a -> decorate(a, viewerEmail));
        return list;
    }

    public Actuality findById(Long id) {
        return repo.findById(id).orElseThrow(() -> new NoSuchElementException("Actuality not found"));
    }

    public Actuality findById(Long id, String viewerEmail) {
        return decorate(findById(id), viewerEmail);
    }

    private Actuality decorate(Actuality a, String viewerEmail) {
        a.setLikeCount(likeRepo.countByActualityId(a.getId()));
        a.setCommentCount(commentRepo.countByActualityId(a.getId()));
        a.setLikedByMe(viewerEmail != null && likeRepo.existsByActualityIdAndUserEmail(a.getId(), viewerEmail));
        return a;
    }

    // ---------- admin writes ----------

    public Actuality create(Actuality input) {
        if (input.getTitle() == null || input.getTitle().isBlank()) {
            throw new IllegalArgumentException("Title is required");
        }
        if (input.getPublishedAt() == null) {
            input.setPublishedAt(LocalDateTime.now());
        }
        return repo.save(new Actuality(input.getTitle().trim(), input.getContent(), input.getImage(), input.getPublishedAt(), input.getCategory()));
    }

    public Actuality update(Long id, Actuality input) {
        Actuality a = findById(id);
        if (input.getTitle() != null && !input.getTitle().isBlank()) a.setTitle(input.getTitle().trim());
        if (input.getContent() != null) a.setContent(input.getContent());
        if (input.getImage() != null) a.setImage(input.getImage());
        if (input.getPublishedAt() != null) a.setPublishedAt(input.getPublishedAt());
        if (input.getCategory() != null) a.setCategory(input.getCategory());
        return repo.save(a);
    }

    @Transactional
    public void delete(Long id) {
        Actuality a = findById(id);
        commentRepo.deleteByActualityId(id);
        likeRepo.deleteByActualityId(id);
        repo.delete(a);
    }

    // ---------- closed events become actualities ----------

    /**
     * Every minute, turns each event whose date has passed into an actuality (once).
     * The event is flagged as archived, so deleting the actuality later does not bring it back.
     */
    @Scheduled(fixedDelay = 60_000)
    @Transactional
    public void archiveFinishedEvents() {
        for (Event e : eventRepo.findFinishedNotArchived(LocalDateTime.now())) {
            Actuality a = new Actuality(e.getTitle(), recapText(e), e.getPosterImage(), e.getDate(), "Event");
            a.setSourceEventId(e.getId());
            repo.save(a);
            e.setArchived(true);
            eventRepo.save(e);
        }
    }

    private String recapText(Event e) {
        StringBuilder sb = new StringBuilder();
        if (e.getDescription() != null && !e.getDescription().isBlank()) {
            sb.append(e.getDescription().trim());
        }
        if (e.getLocation() != null && !e.getLocation().isBlank()) {
            if (sb.length() > 0) sb.append("\n\n");
            sb.append("Location: ").append(e.getLocation().trim());
        }
        int attendees = e.getAttendeeCount();
        if (attendees > 0) {
            if (sb.length() > 0) sb.append("\n\n");
            sb.append(attendees).append(attendees == 1 ? " member took part." : " members took part.");
        }
        return sb.toString();
    }

    // ---------- likes ----------

    @Transactional
    public Map<String, Object> toggleLike(Long actualityId, String email) {
        findById(actualityId);
        var existing = likeRepo.findByActualityIdAndUserEmail(actualityId, email);
        boolean liked;
        if (existing.isPresent()) {
            likeRepo.delete(existing.get());
            liked = false;
        } else {
            likeRepo.save(new ActualityLike(actualityId, email));
            liked = true;
        }
        likeRepo.flush();
        return Map.of("liked", liked, "likeCount", likeRepo.countByActualityId(actualityId));
    }

    // ---------- comments ----------

    public List<ActualityComment> comments(Long actualityId, String viewerEmail) {
        findById(actualityId);
        List<ActualityComment> list = commentRepo.findByActualityIdOrderByCreatedAtAsc(actualityId);
        list.forEach(c -> c.setMine(viewerEmail != null && viewerEmail.equalsIgnoreCase(c.getAuthorEmail())));
        return list;
    }

    public ActualityComment addComment(Long actualityId, String email, String content) {
        findById(actualityId);
        if (content == null || content.isBlank()) {
            throw new IllegalArgumentException("Comment cannot be empty");
        }
        String text = content.trim();
        if (text.length() > MAX_COMMENT_LENGTH) {
            throw new IllegalArgumentException("Comment is too long (max " + MAX_COMMENT_LENGTH + " characters)");
        }
        ActualityComment saved = commentRepo.save(new ActualityComment(actualityId, email, displayName(email), text));
        saved.setMine(true);
        return saved;
    }

    public void deleteComment(Long actualityId, Long commentId, String email, boolean admin) {
        ActualityComment c = commentRepo.findById(commentId)
                .orElseThrow(() -> new NoSuchElementException("Comment not found"));
        if (!c.getActualityId().equals(actualityId)) {
            throw new NoSuchElementException("Comment not found");
        }
        if (!admin && (email == null || !email.equalsIgnoreCase(c.getAuthorEmail()))) {
            throw new org.springframework.security.access.AccessDeniedException("You can only delete your own comments");
        }
        commentRepo.delete(c);
    }

    private String displayName(String email) {
        Membere m = memberRepo.findByEmail(email);
        if (m != null) {
            return ((m.getPrenom() == null ? "" : m.getPrenom()) + " " + (m.getNom() == null ? "" : m.getNom())).trim();
        }
        return adminRepo.findByEmail(email) != null ? "IEEE WIE team" : "Member";
    }

    /** Keeps a member's likes and comments attached to them when they change their email or name. */
    @Transactional
    public void syncUserIdentity(String oldEmail, String newEmail, String displayName) {
        List<ActualityComment> comments = commentRepo.findByAuthorEmailIgnoreCase(oldEmail);
        comments.forEach(c -> { c.setAuthorEmail(newEmail); c.setAuthorName(displayName); });
        commentRepo.saveAll(comments);
        if (!oldEmail.equalsIgnoreCase(newEmail)) {
            List<ActualityLike> likes = likeRepo.findByUserEmailIgnoreCase(oldEmail);
            likes.forEach(l -> l.setUserEmail(newEmail));
            likeRepo.saveAll(likes);
        }
    }
}
