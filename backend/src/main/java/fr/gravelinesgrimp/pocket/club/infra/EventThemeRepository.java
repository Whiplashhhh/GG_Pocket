package fr.gravelinesgrimp.pocket.club.infra;

import fr.gravelinesgrimp.pocket.club.domain.EventTheme;
import fr.gravelinesgrimp.pocket.club.domain.EventThemeSettings;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface EventThemeRepository extends JpaRepository<EventThemeSettings, UUID> {

    Optional<EventThemeSettings> findByCode(EventTheme code);
}
