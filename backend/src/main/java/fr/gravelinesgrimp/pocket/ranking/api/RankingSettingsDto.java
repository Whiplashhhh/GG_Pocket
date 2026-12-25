package fr.gravelinesgrimp.pocket.ranking.api;

import fr.gravelinesgrimp.pocket.ranking.domain.ClimbScore;

import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.media.Schema.RequiredMode;

import jakarta.validation.constraints.NotNull;

@Schema(name = "RankingSettings")
public record RankingSettingsDto(
        @Schema(
                        requiredMode = RequiredMode.REQUIRED,
                        description = "What the podium counts next to the climbing days")
                @NotNull
                ClimbScore climbScore) {}
