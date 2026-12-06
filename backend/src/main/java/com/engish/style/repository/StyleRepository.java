package com.engish.style.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.engish.style.entity.StyleProfile;

import java.util.List;

public interface StyleRepository extends JpaRepository<StyleProfile, Long> {
    List<StyleProfile> findAllByOrderByIdAsc();
}
