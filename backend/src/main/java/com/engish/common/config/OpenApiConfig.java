package com.engish.common.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Swagger UI at /swagger-ui.html, raw spec at /v3/api-docs. "Authorize" takes the JWT from /api/auth/login. */
@Configuration
public class OpenApiConfig {
    public static final String BEARER = "bearerAuth";

    @Bean
    OpenAPI engishOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Engish API")
                        .version("v1")
                        .description("Practise difficult conversations with an AI character, then get feedback and alternative replies."))
                .components(new Components().addSecuritySchemes(BEARER, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER));
    }
}