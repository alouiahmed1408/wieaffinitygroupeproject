package com.ClubWie.Actualities;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ActualityLikeRepo extends JpaRepository<ActualityLike, Long> {
    long countByActualityId(Long actualityId);

    boolean existsByActualityIdAndUserEmail(Long actualityId, String userEmail);

    Optional<ActualityLike> findByActualityIdAndUserEmail(Long actualityId, String userEmail);

    void deleteByActualityId(Long actualityId);

    List<ActualityLike> findByUserEmailIgnoreCase(String userEmail);
}
