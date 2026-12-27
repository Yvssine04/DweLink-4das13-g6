package com.dwelink.user.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public class DemandePharmacienRequest {
    @NotBlank(message = "Le diplôme est obligatoire")
    private String diplome;

    @NotBlank(message = "L'université est obligatoire")
    private String universite;

    @NotNull(message = "L'année d'obtention est obligatoire")
    @Min(value = 1960, message = "L'année d'obtention doit être supérieure ou égale à 1960")
    private Integer anneeObtention;

    @NotBlank(message = "Le numéro CIN est obligatoire")
    @Pattern(regexp = "^\\d{8}$", message = "Le numéro CIN doit contenir exactement 8 chiffres")
    private String numeroCin;

    @Min(value = 0, message = "Les années d'expérience doivent être positives")
    @Max(value = 60, message = "Les années d'expérience ne peuvent pas dépasser 60")
    private Integer anneesExperience;

    public DemandePharmacienRequest() {}

    public String getDiplome() { return diplome; }
    public void setDiplome(String diplome) { this.diplome = diplome; }

    public String getUniversite() { return universite; }
    public void setUniversite(String universite) { this.universite = universite; }

    public Integer getAnneeObtention() { return anneeObtention; }
    public void setAnneeObtention(Integer anneeObtention) { this.anneeObtention = anneeObtention; }

    public String getNumeroCin() { return numeroCin; }
    public void setNumeroCin(String numeroCin) { this.numeroCin = numeroCin; }

    public Integer getAnneesExperience() { return anneesExperience; }
    public void setAnneesExperience(Integer anneesExperience) { this.anneesExperience = anneesExperience; }
}
