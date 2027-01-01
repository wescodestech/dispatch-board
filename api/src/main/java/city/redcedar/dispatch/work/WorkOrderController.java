package city.redcedar.dispatch.work;

import city.redcedar.dispatch.auth.Actor;
import city.redcedar.dispatch.domain.Crew;
import city.redcedar.dispatch.domain.District;
import city.redcedar.dispatch.domain.WorkOrder;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class WorkOrderController {
  private final WorkOrderService workOrders;

  public WorkOrderController(WorkOrderService workOrders) {
    this.workOrders = workOrders;
  }

  @GetMapping("/work-orders")
  public List<WorkOrder> list() {
    return workOrders.listWorkOrders();
  }

  @PostMapping("/work-orders")
  public WorkOrder create(
      @AuthenticationPrincipal Actor actor, @RequestBody Map<String, String> body) {
    return workOrders.create(actor, body);
  }

  @PostMapping("/work-orders/{id}/assign")
  public WorkOrder assign(
      @AuthenticationPrincipal Actor actor,
      @PathVariable UUID id,
      @RequestBody Map<String, String> body) {
    return workOrders.assign(actor, id, UUID.fromString(body.get("crewId")));
  }

  @PostMapping("/work-orders/{id}/status")
  public WorkOrder status(
      @AuthenticationPrincipal Actor actor,
      @PathVariable UUID id,
      @RequestBody Map<String, String> body) {
    return workOrders.updateStatus(actor, id, body.get("status"), body.get("note"));
  }

  @GetMapping("/crews")
  public List<Crew> crews() {
    return workOrders.listCrews();
  }

  @GetMapping("/districts")
  public List<District> districts() {
    return workOrders.listDistricts();
  }
}
