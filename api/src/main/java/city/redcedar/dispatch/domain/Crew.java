package city.redcedar.dispatch.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "crews")
public class Crew {
  @Id
  private UUID id;

  @Column(nullable = false, unique = true)
  private String name;

  @Column(nullable = false)
  private String trade;

  @ManyToOne(fetch = FetchType.EAGER, optional = false)
  @JoinColumn(name = "district_id")
  private District district;

  @Column(nullable = false)
  private String status;

  public UUID getId() {
    return id;
  }

  public String getName() {
    return name;
  }

  public String getTrade() {
    return trade;
  }

  public District getDistrict() {
    return district;
  }

  public String getStatus() {
    return status;
  }

  public void setStatus(String status) {
    this.status = status;
  }
}
