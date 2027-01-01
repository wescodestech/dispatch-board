package city.redcedar.dispatch.repo;

import city.redcedar.dispatch.domain.District;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DistrictRepository extends JpaRepository<District, UUID> {
  Optional<District> findByNameIgnoreCase(String name);
}
