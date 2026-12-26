package com.dwelink.user.dto.request;

import jakarta.validation.constraints.Size;

public class UpdateProfilRequest {
    private String prenom;
    private String nom;
    private String telephone;
    @Size(max = 200, message = "L'adresse ne doit pas dépasser 200 caractères")
    private String adresse;
    private String langue;
    private Integer rayonRechercheKm;

    public UpdateProfilRequest() {}

    public String getPrenom() { return prenom; }
    public void setPrenom(String prenom) { this.prenom = prenom; }

    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }

    public String getTelephone() { return telephone; }
    public void setTelephone(String telephone) { this.telephone = telephone; }

    public String getAdresse() { return adresse; }
    public void setAdresse(String adresse) { this.adresse = adresse; }

    public String getLangue() { return langue; }
    public void setLangue(String langue) { this.langue = langue; }

    public Integer getRayonRechercheKm() { return rayonRechercheKm; }
    public void setRayonRechercheKm(Integer rayonRechercheKm) { this.rayonRechercheKm = rayonRechercheKm; }
}
