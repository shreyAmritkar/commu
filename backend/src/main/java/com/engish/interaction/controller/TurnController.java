package com.engish.interaction.controller;

import com.engish.auth.security.AuthUser;
import com.engish.interaction.dto.TurnRequest;
import com.engish.interaction.service.ConversationService;
import com.engish.session.dto.SessionDto;

import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/sessions/{id}/turns")
public class TurnController {
    private final ConversationService conversation;

    public TurnController(ConversationService conversation) {
        this.conversation = conversation;
    }

    @PostMapping
    public SessionDto submit(@PathVariable UUID id, @AuthenticationPrincipal AuthUser user,
                             @Valid @RequestBody TurnRequest request) {
        return conversation.takeTurn(id, user.id(), request.message());
    }
}