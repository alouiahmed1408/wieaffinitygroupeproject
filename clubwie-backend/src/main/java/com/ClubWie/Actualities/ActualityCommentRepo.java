package com.ClubWie.Actualities;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ActualityCommentRepo extends JpaRepository<ActualityComment, Long> {
    List<ActualityComment> findByActualityIdOrderByCreatedAtAsc(Long actualityId);

    long countByActualityId(Long actualityId);

    void deleteByActualityId(Long actualityId);

    List<ActualityComment> findByAuthorEmailIgnoreCase(String authorEmail);
}
