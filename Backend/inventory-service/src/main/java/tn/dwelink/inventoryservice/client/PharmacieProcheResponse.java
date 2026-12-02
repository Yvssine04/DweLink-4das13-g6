package tn.dwelink.inventoryservice.client;

// pharmacy-service renvoie plus de champs : ceux qu'on ne déclare pas sont simplement ignorés
public record PharmacieProcheResponse(Long id, String nom, String adresse, String ville,
                                      String telephone, double distanceKm) {}