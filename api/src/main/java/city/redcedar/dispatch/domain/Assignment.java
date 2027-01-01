package city.redcedar.dispatch.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "assignments")
public class Assignment {
  @Id
  private UUID id;

  @JsonIgnore
  @OneToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "work_order_id")
  private WorkOrder workOrder;

  @ManyToOne(fetch = FetchType.EAGER, optional = false)
  @JoinColumn(name = "crew_id")
  private Crew crew;

  @Column(name = "dispatcher_name", nullable = false)
  private String dispatcherName;

  @Column(name = "assigned_at", nullable = false)
  private Instant assignedAt;

  public UUID getId() {
    return id;
  }

  public void setId(UUID id) {
    this.id = id;
  }

  public WorkOrder getWorkOrder() {
    return workOrder;
  }

  public void setWorkOrder(WorkOrder workOrder) {
    this.workOrder = workOrder;
  }

  public Crew getCrew() {
    return crew;
  }

  public void setCrew(Crew crew) {
    this.crew = crew;
  }

  public String getDispatcherName() {
    return dispatcherName;
  }

  public void setDispatcherName(String dispatcherName) {
    this.dispatcherName = dispatcherName;
  }

  public Instant getAssignedAt() {
    return assignedAt;
  }

  public void setAssignedAt(Instant assignedAt) {
    this.assignedAt = assignedAt;
  }
}
