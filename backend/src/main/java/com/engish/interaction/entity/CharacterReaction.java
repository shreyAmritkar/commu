package com.engish.interaction.entity;

/** Validated reaction produced from the LLM's structured JSON. */
public record CharacterReaction(String characterMessage, String sceneState, Mood mood,
                                GoalProgress goalProgress, NextAction nextAction) {
}
