package com.engish.session.service;

import com.engish.ai.prompt.Opening;
import com.engish.ai.service.AiService;
import com.engish.character.dto.CharacterDto;
import com.engish.character.entity.AiCharacter;
import com.engish.character.repository.CharacterRepository;
import com.engish.common.dto.JobStatus;
import com.engish.common.exception.ApiException;
import com.engish.common.service.QuotaService;
import com.engish.evaluation.entity.Evaluation;
import com.engish.evaluation.repository.EvaluationRepository;
import com.engish.interaction.dto.TurnDto;
import com.engish.interaction.entity.GoalProgress;
import com.engish.interaction.entity.SessionTurn;
import com.engish.interaction.repository.TurnRepository;
import com.engish.scenario.dto.ScenarioDto;
import com.engish.scenario.entity.Scenario;
import com.engish.scenario.repository.ScenarioRepository;
import com.engish.session.dto.CreateSessionRequest;
import com.engish.session.dto.SessionDto;
import com.engish.session.dto.SessionSummaryDto;
import com.engish.session.entity.Session;
import com.engish.session.entity.SessionStatus;
import com.engish.session.repository.SessionRepository;
import com.engish.style.dto.StyleDto;
import com.engish.style.entity.StyleProfile;
import com.engish.style.repository.StyleRepository;

import com.engish.common.dto.PageResponse;
import com.engish.common.service.Paging;
import com.engish.feedback.repository.AlternativeReplyRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class SessionService {
        private final SessionRepository sessions;
        private final ScenarioRepository scenarios;
        private final StyleRepository styles;
        private final CharacterRepository characters;
        private final TurnRepository turns;
        private final EvaluationRepository evaluations;
        private final AiService ai;
        private final TransactionTemplate tx;
        private final QuotaService quota;
        private final AlternativeReplyRepository alternatives;

        public SessionService(SessionRepository sessions, ScenarioRepository scenarios, StyleRepository styles,
                        CharacterRepository characters, TurnRepository turns, EvaluationRepository evaluations,
                        AiService ai, TransactionTemplate tx, QuotaService quota, AlternativeReplyRepository alternatives) {
                this.sessions = sessions;
                this.scenarios = scenarios;
                this.styles = styles;
                this.characters = characters;
                this.turns = turns;
                this.evaluations = evaluations;
                this.ai = ai;
                this.tx = tx;
                this.quota = quota;
                this.alternatives = alternatives;
        }

        /**
         * Generates the opening line first; the session is only stored if the AI call
         * succeeds.
         */
        public SessionDto create(CreateSessionRequest req, UUID userId) {
                quota.checkSession(userId);
                Scenario scenario = scenarios.findById(req.scenarioId())
                                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SCENARIO_NOT_FOUND",
                                                "Scenario not found."));
                StyleProfile style = styles.findById(req.styleId())
                                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "STYLE_NOT_FOUND",
                                                "Communication style not found."));
                AiCharacter character = characters.findByScenarioId(scenario.getId()).stream().findFirst()
                                .orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "NO_CHARACTER",
                                                "This scenario has no character configured."));

                Opening opening = ai.generateOpening(scenario, character);

                UUID id = tx.execute(status -> {
                        Session s = new Session();
                        s.setUserId(userId);
                        s.setScenario(scenario);
                        s.setCharacter(character);
                        s.setStyle(style);
                        s.setStatus(SessionStatus.ACTIVE);
                        s.setMood(opening.mood());
                        s.setSceneState(opening.sceneState());
                        s.setGoalProgress(GoalProgress.NONE);
                        Session saved = sessions.save(s);
                        turns.save(SessionTurn.character(saved.getId(), 0, opening.characterMessage(),
                                        opening.sceneState(),
                                        opening.mood(), GoalProgress.NONE));
                        return saved.getId();
                });
                return get(id, userId);
        }

        public SessionDto get(UUID id, UUID userId) {
                return toDto(getOwned(id, userId));
        }

        /**
         * Sessions are scoped to their owner; anyone else gets a 404 rather than a 403.
         */
        public Session getOwned(UUID id, UUID userId) {
                return sessions.findById(id)
                                .filter(s -> s.getUserId() != null && s.getUserId().equals(userId))
                                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SESSION_NOT_FOUND",
                                                "Session not found."));
        }

                /** Newest first. Optional status filter (ACTIVE, FINISHED, COMPLETED). */
        public PageResponse<SessionSummaryDto> history(UUID userId, SessionStatus status, int page, int size) {
                Pageable pageable = Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
                Page<Session> result = status == null
                                ? sessions.findByUserId(userId, pageable)
                                : sessions.findByUserIdAndStatus(userId, status, pageable);
                Map<UUID, Evaluation> evals = result.isEmpty() ? Map.of()
                                : evaluations.findBySessionIdIn(result.getContent().stream().map(Session::getId).toList())
                                                .stream()
                                                .collect(Collectors.toMap(Evaluation::getSessionId, e -> e));
                return PageResponse.of(result, s -> {
                        Evaluation e = evals.get(s.getId());
                        boolean done = e != null && e.getStatus() == JobStatus.DONE;
                        return new SessionSummaryDto(s.getId(), s.getScenario().getTitle(),
                                        s.getScenario().getCategory(),
                                        s.getCharacter().getName(), s.getStyle().getName(), s.getStatus(),
                                        s.getUserTurnCount(),
                                        s.getScenario().getMaxTurns(), done ? e.getOverallScore() : null,
                                        e == null ? null : e.getStatus(), s.getCreatedAt());
                });
        }

        /**
         * Deletes a session the user owns. Refused while feedback or an alternative reply is still being generated,
         * so a background job never writes into a session that has just disappeared.
         */
        public void delete(UUID id, UUID userId) {
                getOwned(id, userId);   // 404 for missing or someone else's session
                boolean evaluating = evaluations.findBySessionId(id).map(e -> e.getStatus().isActive()).orElse(false);
                boolean generating = alternatives.existsBySessionIdAndStatusIn(id, List.of(JobStatus.PENDING, JobStatus.RUNNING));
                if (evaluating || generating) {
                        throw new ApiException(HttpStatus.CONFLICT, "JOB_IN_PROGRESS",
                                        "Feedback for this session is still being prepared. Try again once it is ready.");
                }
                tx.executeWithoutResult(status -> sessions.deleteOwned(id, userId));
        }

        public SessionDto toDto(Session s) {
                List<TurnDto> turnDtos = turns.findBySessionIdOrderBySeqAsc(s.getId()).stream().map(TurnDto::from)
                                .toList();
                return new SessionDto(s.getId(), s.getStatus(), ScenarioDto.from(s.getScenario(), s.getCharacter()),
                                CharacterDto.from(s.getCharacter()), StyleDto.from(s.getStyle()), s.getUserTurnCount(),
                                s.getScenario().getMaxTurns(), s.getMood().name(), s.getSceneState(),
                                s.getGoalProgress().name(),
                                s.getCreatedAt(), s.getCompletedAt(), turnDtos);
        }
}
