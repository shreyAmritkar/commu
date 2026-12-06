package com.engish.ai.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "engish.ollama")
public record OllamaProperties(String baseUrl, String model, int timeoutSeconds, double temperature,
                               int maxOutputTokens, int maxConcurrent, int queueWaitSeconds) {
}