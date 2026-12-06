package com.engish.scenario.controller;

import com.engish.common.dto.PageResponse;
import com.engish.scenario.dto.ScenarioDto;
import com.engish.scenario.dto.ScenarioRequest;
import com.engish.scenario.service.AdminScenarioService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/scenarios")
@PreAuthorize("hasRole('ADMIN')")   // also enforced by the URL rule in SecurityConfig
@Tag(name = "Admin: scenarios", description = "Create, edit and delete practice scenarios (ADMIN role)")
public class AdminScenarioController {
    private final AdminScenarioService service;

    public AdminScenarioController(AdminScenarioService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "List scenarios (paged, optional title search)")
    public PageResponse<ScenarioDto> list(@RequestParam(required = false) String q,
                                          @RequestParam(defaultValue = "0") int page,
                                          @RequestParam(defaultValue = "10") int size) {
        return service.list(q, page, size);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get one scenario")
    public ScenarioDto get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a scenario")
    public ScenarioDto create(@Valid @RequestBody ScenarioRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Replace a scenario")
    public ScenarioDto update(@PathVariable Long id, @Valid @RequestBody ScenarioRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a scenario", description = "409 SCENARIO_IN_USE if anyone has practised it.")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}