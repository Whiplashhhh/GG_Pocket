package fr.gravelinesgrimp.pocket.club.api;

import fr.gravelinesgrimp.pocket.club.application.EventThemeService.ActiveThemeView;
import fr.gravelinesgrimp.pocket.club.domain.EventTheme;
import fr.gravelinesgrimp.pocket.club.domain.ThemeEffect;

import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.media.Schema.RequiredMode;

import java.util.List;

@Schema(name = "ActiveTheme", description = "The seasonal theme of the day (D-132)")
public record ActiveThemeResponse(
        @Schema(description = "Absent when there is no theme today") EventTheme theme,
        @Schema(requiredMode = RequiredMode.REQUIRED) List<ThemeEffect> effects,
        @Schema(
                        description = "Banner text set by the board; absent for the default one",
                        example = "Joyeuses fêtes, la salle rouvre le 2 janvier !")
                String message) {

    static ActiveThemeResponse from(ActiveThemeView view) {
        return new ActiveThemeResponse(view.theme(), List.copyOf(view.effects()), view.message());
    }
}
