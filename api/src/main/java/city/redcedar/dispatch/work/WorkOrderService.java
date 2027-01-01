package city.redcedar.dispatch.work;

import city.redcedar.dispatch.api.ApiException;
import city.redcedar.dispatch.auth.Actor;
import city.redcedar.dispatch.domain.Assignment;
import city.redcedar.dispatch.domain.AuditEvent;
import city.redcedar.dispatch.domain.Crew;
import city.redcedar.dispatch.domain.District;
import city.redcedar.dispatch.domain.Role;
import city.redcedar.dispatch.domain.StatusEvent;
import city.redcedar.dispatch.domain.WorkOrder;
import city.redcedar.dispatch.domain.WorkOrderStatus;
import city.redcedar.dispatch.repo.AuditEventRepository;
import city.redcedar.dispatch.repo.CrewRepository;
import city.redcedar.dispatch.repo.DistrictRepository;
import city.redcedar.dispatch.repo.WorkOrderRepository;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkOrderService {
  private final WorkOrderRepository workOrders;
  private final CrewRepository crews;
  private final DistrictRepository districts;
  private final AuditEventRepository auditEvents;

  public WorkOrderService(
      WorkOrderRepository workOrders,
      CrewRepository crews,
      DistrictRepository districts,
      AuditEventRepository auditEvents) {
    this.workOrders = workOrders;
    this.crews = crews;
    this.districts = districts;
    this.auditEvents = auditEvents;
  }

  public List<WorkOrder> listWorkOrders() {
    return workOrders.findAllByOrderByCreatedAtDesc();
  }

  public List<Crew> listCrews() {
    return crews.findAllByOrderByNameAsc();
  }

  public List<District> listDistricts() {
    return districts.findAll();
  }

  @Transactional
  public WorkOrder create(Actor actor, Map<String, String> body) {
    requireRole(actor, Role.DISPATCHER, Role.SUPERVISOR);
    District district = resolveDistrict(body.get("district"));
    WorkOrder workOrder = new WorkOrder();
    workOrder.setId(UUID.randomUUID());
    workOrder.setNumber("WO-" + (1000 + workOrders.count() + 1));
    workOrder.setTrade(required(body.get("trade"), "trade"));
    workOrder.setPriority(required(body.get("priority"), "priority"));
    workOrder.setAddress(required(body.get("address"), "address"));
    workOrder.setSummary(required(body.get("summary"), "summary"));
    workOrder.setDistrict(district);
    workOrder.setStatus(WorkOrderStatus.OPEN);
    workOrder.setCreatedAt(Instant.now());
    WorkOrder saved = workOrders.save(workOrder);
    audit(actor.displayName(), "work_order.create", saved.getNumber());
    return saved;
  }

  @Transactional
  public WorkOrder assign(Actor actor, UUID workOrderId, UUID crewId) {
    requireRole(actor, Role.DISPATCHER, Role.SUPERVISOR);
    WorkOrder workOrder = getWorkOrder(workOrderId);
    if (workOrder.getStatus() != WorkOrderStatus.OPEN) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Only open work orders can be assigned");
    }
    Crew crew =
        crews
            .findById(crewId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Crew not found"));
    if (!crew.getTrade().equalsIgnoreCase(workOrder.getTrade())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Crew trade must match the work order");
    }
    if (!crew.getDistrict().getId().equals(workOrder.getDistrict().getId())) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Crew district must match the work order");
    }
    Assignment assignment = new Assignment();
    assignment.setId(UUID.randomUUID());
    assignment.setWorkOrder(workOrder);
    assignment.setCrew(crew);
    assignment.setDispatcherName(actor.displayName());
    assignment.setAssignedAt(Instant.now());
    workOrder.setAssignment(assignment);
    workOrder.setStatus(WorkOrderStatus.ASSIGNED);
    crew.setStatus("assigned");
    crews.save(crew);
    WorkOrder saved = workOrders.save(workOrder);
    audit(actor.displayName(), "work_order.assign", saved.getNumber() + ":" + crew.getName());
    return saved;
  }

  @Transactional
  public WorkOrder updateStatus(Actor actor, UUID workOrderId, String statusValue, String note) {
    requireRole(actor, Role.CREW_LEAD, Role.SUPERVISOR);
    WorkOrder workOrder = getWorkOrder(workOrderId);
    if (workOrder.getAssignment() == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Only assigned work orders can change status");
    }
    WorkOrderStatus next = parseStatus(statusValue);
    if (workOrder.getStatus() == WorkOrderStatus.ASSIGNED && next != WorkOrderStatus.IN_PROGRESS) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Assigned jobs move to IN_PROGRESS first");
    }
    if (workOrder.getStatus() == WorkOrderStatus.IN_PROGRESS && next != WorkOrderStatus.COMPLETE) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "In-progress jobs move to COMPLETE");
    }
    if (workOrder.getStatus() != WorkOrderStatus.ASSIGNED
        && workOrder.getStatus() != WorkOrderStatus.IN_PROGRESS) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "This work order cannot change status");
    }
    workOrder.setStatus(next);
    StatusEvent event = new StatusEvent();
    event.setId(UUID.randomUUID());
    event.setWorkOrder(workOrder);
    event.setStatus(next);
    event.setActorName(actor.displayName());
    event.setNote(note == null ? "" : note.trim());
    event.setCreatedAt(Instant.now());
    workOrder.getStatusEvents().add(event);
    if (next == WorkOrderStatus.COMPLETE) {
      Crew crew = workOrder.getAssignment().getCrew();
      crew.setStatus("available");
      crews.save(crew);
    }
    WorkOrder saved = workOrders.save(workOrder);
    audit(actor.displayName(), "work_order.status", saved.getNumber() + ":" + next.name());
    return saved;
  }

  private WorkOrder getWorkOrder(UUID id) {
    return workOrders
        .findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Work order not found"));
  }

  private District resolveDistrict(String value) {
    String district = required(value, "district");
    try {
      return districts
          .findById(UUID.fromString(district))
          .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "District not found"));
    } catch (IllegalArgumentException ignored) {
      return districts
          .findByNameIgnoreCase(district)
          .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "District not found"));
    }
  }

  private WorkOrderStatus parseStatus(String value) {
    try {
      return WorkOrderStatus.valueOf(required(value, "status"));
    } catch (IllegalArgumentException exception) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Unknown status");
    }
  }

  private void requireRole(Actor actor, Role... roles) {
    for (Role role : roles) {
      if (actor.role() == role) {
        return;
      }
    }
    throw new ApiException(HttpStatus.FORBIDDEN, "Role cannot perform this action");
  }

  private String required(String value, String field) {
    if (value == null || value.isBlank()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, field + " is required");
    }
    return value.trim();
  }

  private void audit(String actorName, String action, String detail) {
    AuditEvent event = new AuditEvent();
    event.setId(UUID.randomUUID());
    event.setActorName(actorName);
    event.setAction(action);
    event.setDetail(detail);
    event.setCreatedAt(Instant.now());
    auditEvents.save(event);
  }
}
