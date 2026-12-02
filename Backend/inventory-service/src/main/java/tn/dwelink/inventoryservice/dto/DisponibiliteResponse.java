package tn.dwelink.inventoryservice.dto;

import java.math.BigDecimal;

public record DisponibiliteResponse(Long pharmacieId, String nomPharmacie, String adresse, String ville,
                                    String telephone, double distanceKm, int quantiteDisponible,
                                    BigDecimal prixVente) {}