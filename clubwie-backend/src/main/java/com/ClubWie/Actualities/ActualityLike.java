package com.ClubWie.Actualities;

import jakarta.persistence.*;

@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"actualityId", "userEmail"}))
public class ActualityLike {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    @Column(nullable = false)
    private Long actualityId;

    @Column(nullable = false)
    private String userEmail;

    public ActualityLike() {}

    public ActualityLike(Long actualityId, String userEmail) {
        this.actualityId = actualityId;
        this.userEmail = userEmail;
    }

    public Long getId() { return id; }
    public Long getActualityId() { return actualityId; }
    public String getUserEmail() { return userEmail; }
    public void setUserEmail(String userEmail) { this.userEmail = userEmail; }
}
