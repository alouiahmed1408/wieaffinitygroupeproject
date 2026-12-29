package com.ClubWie.Events;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface EventRepo extends JpaRepository<Event, Long> {
    List<Event> findByTitleContainingIgnoreCaseOrderByDateAsc(String title);

    List<Event> findByDateGreaterThanEqualAndDateLessThanOrderByDateAsc(LocalDateTime from, LocalDateTime to);

    @Query("select e from Event e where e.date < :now and (e.archived is null or e.archived = false) order by e.date asc")
    List<Event> findFinishedNotArchived(@Param("now") LocalDateTime now);
}
