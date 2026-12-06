package com.engish.session.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.engish.session.entity.Session;
import com.engish.session.entity.SessionStatus;

import java.time.Instant;
import java.util.UUID;

public interface SessionRepository extends JpaRepository<Session, UUID> {
    Page<Session> findByUserId(UUID userId, Pageable pageable);

    Page<Session> findByUserIdAndStatus(UUID userId, SessionStatus status, Pageable pageable);

    long countByUserIdAndCreatedAtAfter(UUID userId, Instant since);

    boolean existsByScenario_Id(Long scenarioId);

    /** Bulk delete scoped to the owner. Turns, evaluation, alternatives and notifications go with it (ON DELETE CASCADE). */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from Session s where s.id = :id and s.userId = :userId")
    int deleteOwned(@Param("id") UUID id, @Param("userId") UUID userId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from Session s where s.userId = :userId")
    int deleteAllOwnedBy(@Param("userId") UUID userId);
}