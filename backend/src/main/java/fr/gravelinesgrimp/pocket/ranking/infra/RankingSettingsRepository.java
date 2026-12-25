package fr.gravelinesgrimp.pocket.ranking.infra;

import fr.gravelinesgrimp.pocket.ranking.domain.RankingSettings;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.UUID;

public interface RankingSettingsRepository extends JpaRepository<RankingSettings, UUID> {

    /** The only row, created by the migration. */
    @Query("select s from RankingSettings s")
    RankingSettings current();
}
