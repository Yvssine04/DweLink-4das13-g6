package tn.dwelink.inventoryservice.client;

// Même forme que la réponse de pharmacy-service ; role = TITULAIRE ou ASSISTANT (null si non membre)
public record VerificationMembreResponse(boolean membreActif, String role) {}