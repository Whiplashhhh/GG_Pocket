package fr.gravelinesgrimp.pocket.ranking.application;

import fr.gravelinesgrimp.pocket.admin.application.AuditLog;
import fr.gravelinesgrimp.pocket.admin.domain.AuditAction;
import fr.gravelinesgrimp.pocket.admin.domain.AuditTargetType;
import fr.gravelinesgrimp.pocket.member.infra.MemberRepository;
import fr.gravelinesgrimp.pocket.platform.domain.BusinessException;
import fr.gravelinesgrimp.pocket.platform.domain.ErrorCode;
import fr.gravelinesgrimp.pocket.ranking.domain.ClimbScore;
import fr.gravelinesgrimp.pocket.ranking.infra.RankingSettingsRepository;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/** The board chooses whether the podium counts routes or metres, for the whole club (D-134). */
@Service
public class RankingSettingsService {

    private final RankingSettingsRepository settings;
    private final MemberRepository members;
    private final AuditLog auditLog;

    RankingSettingsService(
            RankingSettingsRepository settings, MemberRepository members, AuditLog auditLog) {
        this.settings = settings;
        this.members = members;
        this.auditLog = auditLog;
    }

    @PreAuthorize("hasRole('BOARD')")
    @Transactional(readOnly = true)
    public ClimbScore climbScore() {
        return settings.current().climbScore();
    }

    /** Choosing what is already shown changes nothing, and is not in the audit log. */
    @PreAuthorize("hasRole('BOARD')")
    @Transactional
    public ClimbScore show(UUID actorId, ClimbScore climbScore) {
        var current = settings.current();
        var before = current.climbScore();
        if (before != climbScore) {
            var actor =
                    members.findById(actorId)
                            .orElseThrow(
                                    () -> new BusinessException(ErrorCode.NOT_FOUND, "No member"));
            current.show(climbScore);
            auditLog.record(
                    actor,
                    AuditAction.CLUB_RANKING_UPDATED,
                    AuditTargetType.RANKING,
                    current.id(),
                    "Podium",
                    before.name(),
                    climbScore.name());
        }
        return climbScore;
    }
}
