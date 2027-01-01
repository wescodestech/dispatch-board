package city.redcedar.dispatch.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "districts")
public class District {
  @Id
  private UUID id;

  @Column(nullable = false, unique = true)
  private String name;

  public UUID getId() {
    return id;
  }

  public String getName() {
    return name;
  }
}
