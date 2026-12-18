package tn.dwelink.catalogservice.dto;

import jakarta.validation.constraints.NotNull;

public record RetraitRequest(@NotNull Long administrateurId) {}
