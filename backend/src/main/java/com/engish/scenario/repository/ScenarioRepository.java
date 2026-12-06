package com.engish.scenario.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.engish.scenario.entity.Scenario;

import java.util.List;

public interface ScenarioRepository extends JpaRepository<Scenario, Long> {
    List<Scenario> findAllByOrderByIdAsc();

    Page<Scenario> findByTitleContainingIgnoreCase(String title, Pageable pageable);

    boolean existsBySlug(String slug);
}