package fr.gravelinesgrimp.pocket.ranking.domain;

import fr.gravelinesgrimp.pocket.platform.domain.TimestampedEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;

/**
 * How the board set the podium (D-134): a single row, created by the migration. It only chooses
 * what is shown: every ranking is counted and frozen whatever the setting, so switching loses
 * nothing.
 */
@Entity
@Table(name = "ranking_settings")
public class RankingSettings extends TimestampedEntity {

    @Enumerated(EnumType.STRING)
    @Column(name = "climb_score", nullable = false, length = 16)
    private ClimbScore climbScore;

    protected RankingSettings() {
        // for JPA
    }

    public ClimbScore climbScore() {
        return climbScore;
    }

    public void show(ClimbScore climbScore) {
        this.climbScore = climbScore;
    }
}
