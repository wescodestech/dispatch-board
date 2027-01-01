package city.redcedar.dispatch.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "audit_events")
public class AuditEvent {
  @Id
  private UUID id;

  @Column(name = "actor_name", nullable = false)
  private String actorName;

  @Column(nullable = false)
  private String action;

  @Column(nullable = false)
  private String detail;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt;

  public void setId(UUID id) {
    this.id = id;
  }

  public void setActorName(String actorName) {
    this.actorName = actorName;
  }

  public void setAction(String action) {
    this.action = action;
  }

  public void setDetail(String detail) {
    this.detail = detail;
  }

  public void setCreatedAt(Instant createdAt) {
    this.createdAt = createdAt;
  }
}
