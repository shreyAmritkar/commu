package com.engish.character.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.engish.character.dto.CharacterDto;
import com.engish.character.repository.CharacterRepository;

import java.util.List;

@RestController
@RequestMapping("/api/admin/characters")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin: scenarios")
public class AdminCharacterController {
    private final CharacterRepository repo;

    public AdminCharacterController(CharacterRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    @Operation(summary = "List characters a scenario can use")
    public List<CharacterDto> list() {
        return repo.findAll(Sort.by("name")).stream().map(CharacterDto::from).toList();
    }
}