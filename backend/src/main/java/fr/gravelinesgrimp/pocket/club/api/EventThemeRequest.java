package fr.gravelinesgrimp.pocket.club.api;

import fr.gravelinesgrimp.pocket.club.domain.ThemeEffect;
import fr.gravelinesgrimp.pocket.platform.api.validation.PlainText;

import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.media.Schema.RequiredMode;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.Set;

@Schema(name = "EventThemeSettings")
public record EventThemeRequest(
        @Schema(requiredMode = RequiredMode.REQUIRED) @NotNull Boolean enabled,
        @Schema(description = "First day shown; absent: from now on", example = "2026-12-01")
                LocalDate startsOn,
        @Schema(
                        description = "Last day shown, included; absent: until switched off",
                        example = "2027-01-06")
                LocalDate endsOn,
        @Schema(requiredMode = RequiredMode.REQUIRED) @NotNull Set<@NotNull ThemeEffect> effects,
        @Schema(example = "Joyeuses fêtes, la salle rouvre le 2 janvier !")
                @PlainText
                @Size(max = 140)
                String message) {}
