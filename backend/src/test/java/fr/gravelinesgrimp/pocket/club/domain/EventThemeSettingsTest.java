package fr.gravelinesgrimp.pocket.club.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import fr.gravelinesgrimp.pocket.platform.domain.BusinessException;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.EnumSet;
import java.util.Set;

class EventThemeSettingsTest {

    private static final LocalDate FIRST = LocalDate.parse("2026-12-01");
    private static final LocalDate LAST = LocalDate.parse("2027-01-06");

    @Test
    void aNewThemeIsOffWithEveryEffect() {
        var theme = new EventThemeSettings(EventTheme.CHRISTMAS);

        assertThat(theme.enabled()).isFalse();
        assertThat(theme.activeOn(FIRST)).isFalse();
        assertThat(theme.effects()).containsExactlyElementsOf(EnumSet.allOf(ThemeEffect.class));
    }

    @Test
    void activeFromTheFirstToTheLastDayIncluded() {
        var theme = new EventThemeSettings(EventTheme.CHRISTMAS);
        theme.update(true, FIRST, LAST, Set.of(ThemeEffect.SNOW), null);

        assertThat(theme.activeOn(FIRST.minusDays(1))).isFalse();
        assertThat(theme.activeOn(FIRST)).isTrue();
        assertThat(theme.activeOn(LocalDate.parse("2026-12-25"))).isTrue();
        assertThat(theme.activeOn(LAST)).isTrue();
        assertThat(theme.activeOn(LAST.plusDays(1))).isFalse();
    }

    @Test
    void withoutDatesItFollowsTheSwitch() {
        var theme = new EventThemeSettings(EventTheme.CHRISTMAS);
        theme.update(true, null, null, Set.of(), null);
        assertThat(theme.activeOn(LocalDate.parse("2031-07-14"))).isTrue();

        theme.update(true, null, LAST, Set.of(), null);
        assertThat(theme.activeOn(LocalDate.parse("2001-01-01"))).isTrue();
        assertThat(theme.activeOn(LAST.plusDays(1))).isFalse();

        theme.update(false, FIRST, LAST, Set.of(), null);
        assertThat(theme.activeOn(LocalDate.parse("2026-12-25"))).isFalse();
    }

    @Test
    void keepsOnlyTheEffectsPicked() {
        var theme = new EventThemeSettings(EventTheme.CHRISTMAS);
        theme.update(true, null, null, Set.of(ThemeEffect.HATS, ThemeEffect.BANNER), null);

        assertThat(theme.effects()).containsExactly(ThemeEffect.HATS, ThemeEffect.BANNER);
        assertThat(theme.describe()).isEqualTo("on … / … HATS,BANNER");
    }

    @Test
    void aBlankMessageMeansTheDefaultOne() {
        var theme = new EventThemeSettings(EventTheme.CHRISTMAS);
        theme.update(true, null, null, Set.of(), "   ");
        assertThat(theme.message()).isNull();

        theme.update(true, null, null, Set.of(), "  Ho ho ho !  ");
        assertThat(theme.message()).isEqualTo("Ho ho ho !");
    }

    @Test
    void refusesALastDayBeforeTheFirstOrALongMessage() {
        var theme = new EventThemeSettings(EventTheme.CHRISTMAS);

        assertThatThrownBy(() -> theme.update(true, LAST, FIRST, Set.of(), null))
                .isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> theme.update(true, null, null, Set.of(), "x".repeat(141)))
                .isInstanceOf(BusinessException.class);
        assertThat(theme.enabled()).isFalse();

        theme.update(true, FIRST, FIRST, Set.of(), "x".repeat(140));
        assertThat(theme.activeOn(FIRST)).isTrue();
    }
}
