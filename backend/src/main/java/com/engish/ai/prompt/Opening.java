package com.engish.ai.prompt;

import com.engish.interaction.entity.Mood;

public record Opening(String characterMessage, String sceneState, Mood mood) {
}
