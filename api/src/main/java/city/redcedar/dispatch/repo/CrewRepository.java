package city.redcedar.dispatch.repo;

import city.redcedar.dispatch.domain.Crew;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CrewRepository extends JpaRepository<Crew, UUID> {
  List<Crew> findAllByOrderByNameAsc();
}
