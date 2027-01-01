package city.redcedar.dispatch.repo;

import city.redcedar.dispatch.domain.WorkOrder;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkOrderRepository extends JpaRepository<WorkOrder, UUID> {
  List<WorkOrder> findAllByOrderByCreatedAtDesc();

  long count();
}
