package com.engish.scenario.service;

import com.engish.character.entity.AiCharacter;
import com.engish.character.repository.CharacterRepository;
import com.engish.common.exception.ApiException;
import com.engish.common.dto.PageResponse;
import com.engish.common.service.Paging;
import com.engish.scenario.dto.*;
import com.engish.scenario.entity.Scenario;
import com.engish.scenario.repository.ScenarioRepository;
import com.engish.session.repository.SessionRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.Instant;
import java.util.Locale;
import java.util.stream.Collectors;

@Service
public class AdminScenarioService {
    private final ScenarioRepository scenarios;
    private final CharacterRepository characters;
    private final SessionRepository sessions;

    public AdminScenarioService(ScenarioRepository scenarios, CharacterRepository characters, SessionRepository sessions) {
        this.scenarios = scenarios;
        this.characters = characters;
        this.sessions = sessions;
    }

    @Transactional(readOnly = true)
    public PageResponse<ScenarioDto> list(String query, int page, int size) {
        Pageable pageable = Paging.of(page, size, Sort.by("id"));
        Page<Scenario> result = query == null || query.isBlank()
                ? scenarios.findAll(pageable)
                : scenarios.findByTitleContainingIgnoreCase(query.strip(), pageable);
        return PageResponse.of(result, AdminScenarioService::toDto);
    }

    @Transactional(readOnly = true)
    public ScenarioDto get(Long id) {
        return toDto(find(id));
    }

    @Transactional
    public ScenarioDto create(ScenarioRequest req) {
        Scenario s = new Scenario();
        s.setSlug(uniqueSlug(req.title()));
        s.setCreatedAt(Instant.now());   // the column is NOT NULL and JPA would otherwise insert null over the DB default
        apply(s, req);
        return toDto(scenarios.save(s));
    }

    @Transactional
    public ScenarioDto update(Long id, ScenarioRequest req) {
        Scenario s = find(id);
        apply(s, req);   // slug stays the same so existing links keep working
        return toDto(s);
    }

    /** Past sessions point at their scenario, so a scenario that has been practised cannot be deleted. */
    @Transactional
    public void delete(Long id) {
        Scenario s = find(id);
        if (sessions.existsByScenario_Id(id)) {
            throw new ApiException(HttpStatus.CONFLICT, "SCENARIO_IN_USE",
                    "People have already practised this scenario, so it cannot be deleted. Edit it instead.");
        }
        scenarios.delete(s);
    }

    private void apply(Scenario s, ScenarioRequest req) {
        AiCharacter character = characters.findById(req.characterId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "CHARACTER_NOT_FOUND", "That character does not exist."));
        s.setTitle(req.title().strip());
        s.setDescription(req.description().strip());
        s.setCategory(req.category());
        s.setUserRole(req.userRole().strip());
        s.setAiRole(req.aiRole().strip());
        s.setEmotionalContext(req.emotionalContext().strip());
        s.setObjective(req.objective().strip());
        // stored newline-separated, so a criterion itself may not contain a newline
        s.setSuccessCriteria(req.successCriteria().stream()
                .map(c -> c.replaceAll("\\s+", " ").strip())
                .filter(c -> !c.isEmpty())
                .collect(Collectors.joining("\n")));
        s.setDifficulty(req.difficulty());
        s.setMaxTurns(req.maxTurns());
        s.getCharacters().clear();
        s.getCharacters().add(character);
    }

    private Scenario find(Long id) {
        return scenarios.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SCENARIO_NOT_FOUND", "Scenario not found."));
    }

    private String uniqueSlug(String title) {
        String base = Normalizer.normalize(title, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        if (base.isEmpty()) base = "scenario";
        if (base.length() > 70) base = base.substring(0, 70).replaceAll("-$", "");
        String slug = base;
        for (int n = 2; scenarios.existsBySlug(slug); n++) slug = base + "-" + n;
        return slug;
    }

    private static ScenarioDto toDto(Scenario s) {
        return ScenarioDto.from(s, s.getCharacters().isEmpty() ? null : s.getCharacters().get(0));
    }
}