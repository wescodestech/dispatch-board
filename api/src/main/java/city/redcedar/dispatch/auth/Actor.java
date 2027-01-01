package city.redcedar.dispatch.auth;

import city.redcedar.dispatch.domain.Role;

public record Actor(String username, String displayName, Role role) {}
