package city.redcedar.dispatch.work;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import city.redcedar.dispatch.api.ApiException;
import city.redcedar.dispatch.auth.Actor;
import city.redcedar.dispatch.domain.Crew;
import city.redcedar.dispatch.domain.District;
import city.redcedar.dispatch.domain.Role;
import city.redcedar.dispatch.domain.WorkOrder;
import city.redcedar.dispatch.domain.WorkOrderStatus;
import city.redcedar.dispatch.repo.AuditEventRepository;
import city.redcedar.dispatch.repo.CrewRepository;
import city.redcedar.dispatch.repo.DistrictRepository;
import city.redcedar.dispatch.repo.WorkOrderRepository;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class WorkOrderServiceTest {
  @Mock private WorkOrderRepository workOrders;
  @Mock private CrewRepository crews;
  @Mock private DistrictRepository districts;
  @Mock private AuditEventRepository auditEvents;

  private WorkOrderService service;
  private District north;
  private Crew northWater;

  @BeforeEach
  void setUp() {
    service = new WorkOrderService(workOrders, crews, districts, auditEvents);
    north = new District();
    ReflectionTestUtils.setField(north, "id", UUID.fromString("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1"));
    ReflectionTestUtils.setField(north, "name", "North");
    northWater = new Crew();
    ReflectionTestUtils.setField(northWater, "id", UUID.fromString("cccccccc-cccc-cccc-cccc-ccccccccccc1"));
    ReflectionTestUtils.setField(northWater, "name", "North Water");
    ReflectionTestUtils.setField(northWater, "trade", "water");
    ReflectionTestUtils.setField(northWater, "district", north);
    ReflectionTestUtils.setField(northWater, "status", "available");
  }

  @Test
  void dispatcherCanCreateAWorkOrder() {
    when(districts.findByNameIgnoreCase("North")).thenReturn(Optional.of(north));
    when(workOrders.count()).thenReturn(1L);
    when(workOrders.save(any(WorkOrder.class))).thenAnswer(invocation -> invocation.getArgument(0));

    WorkOrder created =
        service.create(
            new Actor("dispatch", "Dana Ruiz", Role.DISPATCHER),
            Map.of(
                "trade", "water",
                "priority", "urgent",
                "address", "12 Oak St",
                "district", "North",
                "summary", "Hydrant leak"));

    assertEquals("WO-1002", created.getNumber());
    assertEquals(WorkOrderStatus.OPEN, created.getStatus());
    verify(auditEvents).save(any());
  }

  @Test
  void crewLeadCannotCreateAWorkOrder() {
    ApiException exception =
        assertThrows(
            ApiException.class,
            () ->
                service.create(
                    new Actor("crew", "Ellis Grant", Role.CREW_LEAD),
                    Map.of(
                        "trade", "water",
                        "priority", "urgent",
                        "address", "12 Oak St",
                        "district", "North",
                        "summary", "Hydrant leak")));
    assertEquals(HttpStatus.FORBIDDEN, exception.getStatus());
  }

  @Test
  void dispatcherCanAssignAMatchingCrew() {
    UUID workOrderId = UUID.fromString("dddddddd-dddd-dddd-dddd-ddddddddddd1");
    WorkOrder workOrder = openWorkOrder(workOrderId);
    when(workOrders.findById(workOrderId)).thenReturn(Optional.of(workOrder));
    when(crews.findById(northWater.getId())).thenReturn(Optional.of(northWater));
    when(workOrders.save(any(WorkOrder.class))).thenAnswer(invocation -> invocation.getArgument(0));
    when(crews.save(any(Crew.class))).thenAnswer(invocation -> invocation.getArgument(0));

    WorkOrder assigned =
        service.assign(
            new Actor("dispatch", "Dana Ruiz", Role.DISPATCHER), workOrderId, northWater.getId());

    assertEquals(WorkOrderStatus.ASSIGNED, assigned.getStatus());
    assertEquals("North Water", assigned.getAssignment().getCrew().getName());
    verify(auditEvents).save(any());
  }

  @Test
  void crewLeadCanAdvanceAnAssignedJob() {
    UUID workOrderId = UUID.fromString("dddddddd-dddd-dddd-dddd-ddddddddddd1");
    WorkOrder workOrder = openWorkOrder(workOrderId);
    workOrder.setStatus(WorkOrderStatus.ASSIGNED);
    var assignment = new city.redcedar.dispatch.domain.Assignment();
    assignment.setCrew(northWater);
    workOrder.setAssignment(assignment);
    when(workOrders.findById(workOrderId)).thenReturn(Optional.of(workOrder));
    when(workOrders.save(any(WorkOrder.class))).thenAnswer(invocation -> invocation.getArgument(0));

    WorkOrder updated =
        service.updateStatus(
            new Actor("crew", "Ellis Grant", Role.CREW_LEAD),
            workOrderId,
            "IN_PROGRESS",
            "On site");

    assertEquals(WorkOrderStatus.IN_PROGRESS, updated.getStatus());
    assertEquals(1, updated.getStatusEvents().size());
  }

  private WorkOrder openWorkOrder(UUID id) {
    WorkOrder workOrder = new WorkOrder();
    workOrder.setId(id);
    workOrder.setNumber("WO-1042");
    workOrder.setTrade("water");
    workOrder.setPriority("urgent");
    workOrder.setAddress("418 Cedar Ave");
    workOrder.setDistrict(north);
    workOrder.setSummary("Water main leak");
    workOrder.setStatus(WorkOrderStatus.OPEN);
    return workOrder;
  }
}
