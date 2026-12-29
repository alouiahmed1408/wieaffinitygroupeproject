package com.ClubWie;

import com.ClubWie.Actualities.Actuality;
import com.ClubWie.Actualities.ActualityCommentRepo;
import com.ClubWie.Actualities.ActualityLikeRepo;
import com.ClubWie.Actualities.ActualityRepo;
import com.ClubWie.Actualities.ActualityService;
import com.ClubWie.Events.Event;
import com.ClubWie.Events.EventRepo;
import com.ClubWie.Events.EventService;
import com.ClubWie.Members.MemberRepo;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Base64;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiFlowIntegrationTest {

    private static final String ADMIN_EMAIL = "admin@example.com";
    private static final String ADMIN_PASSWORD = "test-admin-password";
    private static final DateTimeFormatter ISO = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    @Autowired MockMvc mvc;
    @Autowired ActualityService actualityService;
    @Autowired EventService eventService;
    @Autowired EventRepo eventRepo;
    @Autowired ActualityRepo actualityRepo;
    @Autowired ActualityCommentRepo commentRepo;
    @Autowired ActualityLikeRepo likeRepo;
    @Autowired MemberRepo memberRepo;
    @Autowired JdbcTemplate jdbc;

    @BeforeEach
    void resetData() {
        commentRepo.deleteAll();
        likeRepo.deleteAll();
        actualityRepo.deleteAll();
        jdbc.execute("DELETE FROM event_registrations");
        eventRepo.deleteAll();
        memberRepo.deleteAll();
    }

    private static String basic(String email, String password) {
        return "Basic " + Base64.getEncoder()
                .encodeToString((email + ":" + password).getBytes(StandardCharsets.UTF_8));
    }

    private long createMember(String email, String password) throws Exception {
        String body = """
                {"nom":"Ben Ali","prenom":"Amina","email":"%s","password":"%s"}
                """.formatted(email, password);
        String json = mvc.perform(post("/member").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.role").value("MEMBER"))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        return Long.parseLong(json.replaceAll(".*\"id\":(\\d+).*", "$1"));
    }

    private long createEvent(String title, LocalDateTime date, String fee) throws Exception {
        String body = """
                {"title":"%s","date":"%s","fee":%s,"location":"FSB"}
                """.formatted(title, date.format(ISO), fee);
        String json = mvc.perform(post("/api/events")
                        .header("Authorization", basic(ADMIN_EMAIL, ADMIN_PASSWORD))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return Long.parseLong(json.replaceAll(".*\"id\":(\\d+).*", "$1"));
    }

    private long createActuality(String title) throws Exception {
        String body = """
                {"title":"%s","content":"Community highlight"}
                """.formatted(title);
        String json = mvc.perform(post("/api/actualities")
                        .header("Authorization", basic(ADMIN_EMAIL, ADMIN_PASSWORD))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return Long.parseLong(json.replaceAll(".*\"id\":(\\d+).*", "$1"));
    }

    @Test
    void publicPagesAreReadableWithoutLogin() throws Exception {
        mvc.perform(get("/api/events")).andExpect(status().isOk());
        mvc.perform(get("/api/actualities")).andExpect(status().isOk());
        mvc.perform(get("/member/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void memberJoinValidationAndBasicLogin() throws Exception {
        mvc.perform(post("/member").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nom":"X","prenom":"Y","email":"short@example.com","password":"123"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", containsString("8 characters")));

        createMember("amina@example.com", "password123");

        mvc.perform(post("/member").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nom":"X","prenom":"Y","email":"amina@example.com","password":"password123"}
                                """))
                .andExpect(status().isConflict());

        mvc.perform(get("/member/me")
                        .header("Authorization", basic("amina@example.com", "password123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("amina@example.com"))
                .andExpect(jsonPath("$.password").doesNotExist());

        mvc.perform(get("/member/me")
                        .header("Authorization", basic("amina@example.com", "wrong-password")))
                .andExpect(status().isUnauthorized());

        mvc.perform(post("/member/google").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"idToken":"anything"}
                                """))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.error", containsString("GOOGLE_CLIENT_ID")));

        mvc.perform(get("/member/me").header("Authorization", "Bearer invalid-token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error", containsString("Google sign-in")));
    }

    @Test
    void rolesAreEnforcedAndAdminCanChangeMemberRoles() throws Exception {
        createMember("role@example.com", "password123");

        mvc.perform(get("/member").header("Authorization", basic("role@example.com", "password123")))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/events").header("Authorization", basic("role@example.com", "password123"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Nope","date":"2030-01-01T10:00:00"}
                                """))
                .andExpect(status().isForbidden());

        mvc.perform(post("/admin/login").header("Authorization", basic(ADMIN_EMAIL, ADMIN_PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(ADMIN_EMAIL));

        mvc.perform(put("/member/role@example.com")
                        .header("Authorization", basic(ADMIN_EMAIL, ADMIN_PASSWORD))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"role":"PRESIDENT"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("PRESIDENT"));

        // Members cannot change their own role through the profile endpoint.
        mvc.perform(put("/member/me").header("Authorization", basic("role@example.com", "password123"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"role":"ADMIN","nom":"Changed"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("PRESIDENT"))
                .andExpect(jsonPath("$.nom").value("Changed"));

        mvc.perform(delete("/admin/" + ADMIN_EMAIL)
                        .header("Authorization", basic(ADMIN_EMAIL, ADMIN_PASSWORD)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error", containsString("own account")));
    }

    @Test
    void eventFeesAndRegistrationRulesAreEnforced() throws Exception {
        createMember("member@example.com", "password123");
        createMember("other@example.com", "password123");

        mvc.perform(post("/api/events").header("Authorization", basic(ADMIN_EMAIL, ADMIN_PASSWORD))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Bad fee","date":"2030-01-01T10:00:00","fee":-5}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", containsString("Fee cannot be negative")));

        mvc.perform(post("/api/events").header("Authorization", basic(ADMIN_EMAIL, ADMIN_PASSWORD))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Bad deadline","date":"2030-01-01T10:00:00","registrationDeadline":"2030-01-02T10:00:00"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", containsString("Registration deadline")));

        long eventId = createEvent("Paid workshop", LocalDateTime.now().plusDays(3), "7.5");
        mvc.perform(get("/api/events")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].fee").value(7.5));

        // A member may only register themselves.
        mvc.perform(post("/api/events/" + eventId + "/register?email=other@example.com")
                        .header("Authorization", basic("member@example.com", "password123")))
                .andExpect(status().isForbidden());

        mvc.perform(post("/api/events/" + eventId + "/register?email=member@example.com")
                        .header("Authorization", basic("member@example.com", "password123")))
                .andExpect(status().isOk());

        mvc.perform(post("/api/events/" + eventId + "/register?email=member@example.com")
                        .header("Authorization", basic("member@example.com", "password123")))
                .andExpect(status().isConflict());

        mvc.perform(get("/member/me/events")
                        .header("Authorization", basic("member@example.com", "password123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(eventId));

        mvc.perform(delete("/api/events/" + eventId + "/register?email=member@example.com")
                        .header("Authorization", basic("member@example.com", "password123")))
                .andExpect(status().isNoContent());

        // Registration after the deadline is rejected.
        long closed = createEvent("Closed registration", LocalDateTime.now().plusDays(3), "0");
        eventService.updateEvent(closed, eventBodyWithDeadline(LocalDateTime.now().minusHours(1)));
        mvc.perform(post("/api/events/" + closed + "/register?email=member@example.com")
                        .header("Authorization", basic("member@example.com", "password123")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error", containsString("Registration is closed")));
    }

    private Event eventBodyWithDeadline(LocalDateTime deadline) {
        Event e = new Event();
        e.setRegistrationDeadline(deadline);
        return e;
    }

    @Test
    void membersCanLikeAndCommentOnActualities() throws Exception {
        createMember("amina@example.com", "password123");
        createMember("sarah@example.com", "password123");
        long actualityId = createActuality("Workshop recap");

        mvc.perform(post("/api/actualities/" + actualityId + "/like"))
                .andExpect(status().isUnauthorized());

        mvc.perform(post("/api/actualities/" + actualityId + "/like")
                        .header("Authorization", basic("amina@example.com", "password123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.liked").value(true))
                .andExpect(jsonPath("$.likeCount").value(1));

        mvc.perform(get("/api/actualities").header("Authorization", basic("amina@example.com", "password123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].likedByMe").value(true))
                .andExpect(jsonPath("$[0].likeCount").value(1))
                .andExpect(jsonPath("$[0].commentCount").value(0));

        mvc.perform(post("/api/actualities/" + actualityId + "/like")
                        .header("Authorization", basic("amina@example.com", "password123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.liked").value(false))
                .andExpect(jsonPath("$.likeCount").value(0));

        mvc.perform(post("/api/actualities/" + actualityId + "/comments")
                        .header("Authorization", basic("amina@example.com", "password123"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"content":"Great session!"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authorName").value("Amina Ben Ali"))
                .andExpect(jsonPath("$.mine").value(true))
                .andExpect(jsonPath("$.authorEmail").doesNotExist());

        String comments = mvc.perform(get("/api/actualities/" + actualityId + "/comments")
                        .header("Authorization", basic("amina@example.com", "password123")))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        long commentId = Long.parseLong(comments.replaceAll(".*\"id\":(\\d+).*", "$1"));

        mvc.perform(delete("/api/actualities/" + actualityId + "/comments/" + commentId)
                        .header("Authorization", basic("sarah@example.com", "password123")))
                .andExpect(status().isForbidden());

        mvc.perform(delete("/api/actualities/" + actualityId + "/comments/" + commentId)
                        .header("Authorization", basic("amina@example.com", "password123")))
                .andExpect(status().isNoContent());

        mvc.perform(post("/api/actualities/" + actualityId + "/comments")
                        .header("Authorization", basic("sarah@example.com", "password123"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"content":"Thanks for organizing"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mine").value(true));

        mvc.perform(get("/api/actualities/" + actualityId + "/comments")
                        .header("Authorization", basic("amina@example.com", "password123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].mine").value(false));
    }

    @Test
    void finishedEventsBecomeActualitiesOnce() {
        Event finished = new Event("Past event", "A great evening", null,
                LocalDateTime.now().minusDays(1), LocalDateTime.now().minusDays(2), "FSB", "Talk");
        finished.setFee(BigDecimal.ZERO);
        Event saved = eventRepo.save(finished);

        actualityService.archiveFinishedEvents();

        Actuality created = actualityRepo.findAll().stream()
                .filter(a -> saved.getId().equals(a.getSourceEventId()))
                .findFirst().orElse(null);
        assertNotNull(created);
        assertEquals("Past event", created.getTitle());
        assertTrue(created.getContent().contains("A great evening"));
        assertTrue(eventRepo.findById(saved.getId()).orElseThrow().getArchived());

        actualityService.archiveFinishedEvents();
        assertEquals(1, actualityRepo.findAll().size());
    }
}
