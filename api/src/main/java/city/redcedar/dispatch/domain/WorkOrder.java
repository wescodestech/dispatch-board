package city.redcedar.dispatch.domain;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "work_orders")
public class WorkOrder {
  @Id
  private UUID id;

  @Column(nullable = false, unique = true)
  private String number;

  @Column(nullable = false)
  private String trade;

  @Column(nullable = false)
  private String priority;

  @Column(nullable = false)
  private String address;

  @ManyToOne(fetch = FetchType.EAGER, optional = false)
  @JoinColumn(name = "district_id")
  private District district;

  @Column(nullable = false)
  private String summary;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  private WorkOrderStatus status;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt;

  @OneToOne(mappedBy = "workOrder", cascade = CascadeType.ALL, fetch = FetchType.EAGER)
  private Assignment assignment;

  @OneToMany(mappedBy = "workOrder", cascade = CascadeType.ALL, fetch = FetchType.EAGER)
  @OrderBy("createdAt ASC")
  private List<StatusEvent> statusEvents = new ArrayList<>();

  public UUID getId() {
    return id;
  }

  public void setId(UUID id) {
    this.id = id;
  }

  public String getNumber() {
    return number;
  }

  public void setNumber(String number) {
    this.number = number;
  }

  public String getTrade() {
    return trade;
  }

  public void setTrade(String trade) {
    this.trade = trade;
  }

  public String getPriority() {
    return priority;
  }

  public void setPriority(String priority) {
    this.priority = priority;
  }

  public String getAddress() {
    return address;
  }

  public void setAddress(String address) {
    this.address = address;
  }

  public District getDistrict() {
    return district;
  }

  public void setDistrict(District district) {
    this.district = district;
  }

  public String getSummary() {
    return summary;
  }

  public void setSummary(String summary) {
    this.summary = summary;
  }

  public WorkOrderStatus getStatus() {
    return status;
  }

  public void setStatus(WorkOrderStatus status) {
    this.status = status;
  }

  public Instant getCreatedAt() {
    return createdAt;
  }

  public void setCreatedAt(Instant createdAt) {
    this.createdAt = createdAt;
  }

  public Assignment getAssignment() {
    return assignment;
  }

  public void setAssignment(Assignment assignment) {
    this.assignment = assignment;
  }

  public List<StatusEvent> getStatusEvents() {
    return statusEvents;
  }
}
