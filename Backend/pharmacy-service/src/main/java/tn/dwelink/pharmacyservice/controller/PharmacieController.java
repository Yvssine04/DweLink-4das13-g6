package tn.dwelink.pharmacyservice.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tn.dwelink.pharmacyservice.dto.DecisionMembreRequest;
import tn.dwelink.pharmacyservice.dto.GardeRequest;
import tn.dwelink.pharmacyservice.dto.GardeResponse;
import tn.dwelink.pharmacyservice.dto.HoraireRequest;
import tn.dwelink.pharmacyservice.dto.HoraireResponse;
import tn.dwelink.pharmacyservice.dto.MembreResponse;
import tn.dwelink.pharmacyservice.dto.PharmacieMembreResponse;
import tn.dwelink.pharmacyservice.dto.PharmacieProcheResponse;
import tn.dwelink.pharmacyservice.dto.PharmacieRequest;
import tn.dwelink.pharmacyservice.dto.PharmacieResponse;
import tn.dwelink.pharmacyservice.dto.StatistiquesPharmaciesResponse;
import tn.dwelink.pharmacyservice.dto.StatutRequest;
import tn.dwelink.pharmacyservice.dto.VerificationMembreResponse;
import tn.dwelink.pharmacyservice.enums.StatutPharmacie;
import tn.dwelink.pharmacyservice.securite.UtilisateurCourant;
import tn.dwelink.pharmacyservice.service.GardeService;
import tn.dwelink.pharmacyservice.service.HoraireService;
import tn.dwelink.pharmacyservice.service.MembreService;
import tn.dwelink.pharmacyservice.service.PharmacieService;
import tn.dwelink.pharmacyservice.service.StatistiqueService;

@RestController
@RequestMapping("/api/pharmacies")
@Tag(name = "Pharmacies", description = "Gestion des pharmacies, horaires, gardes et membres. "
        + "L'utilisateur est lu dans le token (claim utilisateurId).")
@RequiredArgsConstructor
public class PharmacieController {

    private final PharmacieService pharmacieService;
    private final HoraireService horaireService;
    private final GardeService gardeService;
    private final MembreService membreService;
    private final StatistiqueService statistiqueService;
    private final UtilisateurCourant utilisateurCourant;

    @Operation(summary = "Creer une pharmacie (le createur devient titulaire)")
    @ApiResponse(responseCode = "201", description = "Pharmacie creee (statut EN_ATTENTE)")
    @ApiResponse(responseCode = "400", description = "Donnees invalides")
    @ApiResponse(responseCode = "403", description = "L'utilisateur n'est pas un pharmacien actif")
    @ApiResponse(responseCode = "404", description = "Utilisateur introuvable")
    @ApiResponse(responseCode = "409", description = "Numero d'autorisation deja utilise")
    @ApiResponse(responseCode = "503", description = "Service Utilisateurs indisponible")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('PHARMACIEN')")
    public PharmacieResponse creer(@Valid @RequestBody PharmacieRequest req) {
        return pharmacieService.creer(req, utilisateurCourant.id());
    }

    @Operation(summary = "Rechercher les pharmacies validees (par ville, ou de garde)")
    @ApiResponse(responseCode = "200", description = "Liste des pharmacies")
    @GetMapping
    public List<PharmacieResponse> rechercher(@RequestParam(required = false) String ville,
                                              @RequestParam(defaultValue = "false") boolean deGarde) {
        return pharmacieService.rechercher(ville, deGarde);
    }

    @Operation(summary = "Rechercher les pharmacies proches d'une position")
    @ApiResponse(responseCode = "200", description = "Pharmacies triees par distance")
    @ApiResponse(responseCode = "400", description = "Parametre lat ou lng manquant ou invalide")
    @GetMapping("/proches")
    public List<PharmacieProcheResponse> proches(
            @RequestParam
            @DecimalMin(value = "-90", message = "La latitude doit être entre -90 et 90")
            @DecimalMax(value = "90", message = "La latitude doit être entre -90 et 90") double lat,
            @RequestParam
            @DecimalMin(value = "-180", message = "La longitude doit être entre -180 et 180")
            @DecimalMax(value = "180", message = "La longitude doit être entre -180 et 180") double lng,
            @RequestParam(defaultValue = "5")
            @Positive(message = "Le rayon doit être supérieur à 0") double rayonKm) {
        return pharmacieService.proches(lat, lng, rayonKm);
    }

    @Operation(summary = "Lister les pharmacies en attente de validation (administrateur uniquement)")
    @ApiResponse(responseCode = "200", description = "Liste des pharmacies EN_ATTENTE")
    @ApiResponse(responseCode = "403", description = "Role ADMIN requis")
    @GetMapping("/en-attente")
    @PreAuthorize("hasRole('ADMIN')")
    public List<PharmacieResponse> enAttente() {
        return pharmacieService.enAttente();
    }

    @Operation(summary = "Lister mes pharmacies (titulaire ou membre actif, et demandes en attente si inclureEnAttente=true), tous statuts confondus")
    @ApiResponse(responseCode = "200", description = "Mes pharmacies, avec mon role dans chacune")
    @ApiResponse(responseCode = "403", description = "Token sans claim utilisateurId, ou en-tete X-Utilisateur-Id different du token")
    @GetMapping("/mes-pharmacies")
    public List<PharmacieMembreResponse> mesPharmacies(
            @RequestParam(defaultValue = "false") boolean inclureEnAttente) {
        return pharmacieService.mesPharmacies(utilisateurCourant.id(), inclureEnAttente);
    }

    @Operation(summary = "Lister toutes les pharmacies, filtrables par statut (administrateur uniquement)")
    @ApiResponse(responseCode = "200", description = "Liste des pharmacies, sans parametre : tous les statuts")
    @ApiResponse(responseCode = "400", description = "Statut inconnu")
    @ApiResponse(responseCode = "403", description = "Role ADMIN requis")
    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public List<PharmacieResponse> listerPourAdmin(@RequestParam(required = false) StatutPharmacie statut) {
        return pharmacieService.listerPourAdmin(statut);
    }

    @Operation(summary = "Statistiques des pharmacies (administrateur uniquement)")
    @ApiResponse(responseCode = "200", description = "Total, par statut, par ville, gardes en cours, membres en attente")
    @ApiResponse(responseCode = "403", description = "Role ADMIN requis")
    @GetMapping("/statistiques")
    @PreAuthorize("hasRole('ADMIN')")
    public StatistiquesPharmaciesResponse statistiques() {
        return statistiqueService.calculer();
    }

    @Operation(summary = "Consulter une pharmacie")
    @ApiResponse(responseCode = "200", description = "Pharmacie trouvee")
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable")
    @GetMapping("/{id}")
    public PharmacieResponse trouver(@PathVariable Long id) {
        return pharmacieService.trouver(id);
    }

    @Operation(summary = "Modifier une pharmacie (titulaire uniquement)")
    @ApiResponse(responseCode = "200", description = "Pharmacie modifiee")
    @ApiResponse(responseCode = "400", description = "Donnees invalides")
    @ApiResponse(responseCode = "403", description = "L'utilisateur n'est pas le titulaire actif")
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable")
    @ApiResponse(responseCode = "409", description = "Numero d'autorisation deja utilise")
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('PHARMACIEN')")
    public PharmacieResponse modifier(@PathVariable Long id,
                                      @Valid @RequestBody PharmacieRequest req) {
        return pharmacieService.modifier(id, req, utilisateurCourant.id());
    }

    @Operation(summary = "Changer le statut d'une pharmacie (administrateur uniquement)")
    @ApiResponse(responseCode = "200", description = "Statut modifie")
    @ApiResponse(responseCode = "400", description = "Statut manquant ou inconnu")
    @ApiResponse(responseCode = "403", description = "L'utilisateur n'est pas un administrateur actif")
    @ApiResponse(responseCode = "404", description = "Pharmacie ou utilisateur introuvable")
    @ApiResponse(responseCode = "409", description = "Transition de statut interdite")
    @ApiResponse(responseCode = "503", description = "Service Utilisateurs indisponible")
    @PatchMapping("/{id}/statut")
    @PreAuthorize("hasRole('ADMIN')")
    public PharmacieResponse changerStatut(@PathVariable Long id,
                                           @Valid @RequestBody StatutRequest req) {
        return pharmacieService.changerStatut(id, req.statut(), utilisateurCourant.id());
    }

    @Operation(summary = "Consulter les horaires d'ouverture d'une pharmacie")
    @ApiResponse(responseCode = "200", description = "Horaires, du lundi au dimanche")
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable")
    @GetMapping("/{id}/horaires")
    public List<HoraireResponse> listerHoraires(@PathVariable Long id) {
        return horaireService.lister(id);
    }

    @Operation(summary = "Remplacer les horaires d'ouverture (titulaire uniquement)")
    @ApiResponse(responseCode = "200", description = "Horaires enregistres")
    @ApiResponse(responseCode = "400", description = "Donnees invalides, fermeture avant ouverture ou creneaux qui se chevauchent")
    @ApiResponse(responseCode = "403", description = "L'utilisateur n'est pas le titulaire actif")
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable")
    @PutMapping("/{id}/horaires")
    @PreAuthorize("hasRole('PHARMACIEN')")
    public List<HoraireResponse> remplacerHoraires(@PathVariable Long id,
                                                   @RequestBody List<@NotNull(message = "Un horaire est vide") @Valid HoraireRequest> horaires) {
        return horaireService.remplacer(id, horaires, utilisateurCourant.id());
    }

    @Operation(summary = "Consulter les gardes d'une pharmacie")
    @ApiResponse(responseCode = "200", description = "Gardes passees et a venir, triees par date de debut")
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable")
    @GetMapping("/{id}/gardes")
    public List<GardeResponse> listerGardes(@PathVariable Long id) {
        return gardeService.lister(id);
    }

    @Operation(summary = "Ajouter une periode de garde (titulaire uniquement)")
    @ApiResponse(responseCode = "201", description = "Garde ajoutee")
    @ApiResponse(responseCode = "400", description = "Donnees invalides, debut dans le passe ou fin avant debut")
    @ApiResponse(responseCode = "403", description = "L'utilisateur n'est pas le titulaire actif")
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable")
    @ApiResponse(responseCode = "409", description = "La garde chevauche une garde existante")
    @PostMapping("/{id}/gardes")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('PHARMACIEN')")
    public GardeResponse ajouterGarde(@PathVariable Long id,
                                      @Valid @RequestBody GardeRequest req) {
        return gardeService.ajouter(id, req, utilisateurCourant.id());
    }

    @Operation(summary = "Demander a rejoindre une pharmacie (pharmacien uniquement)")
    @ApiResponse(responseCode = "201", description = "Demande enregistree (statut EN_ATTENTE)")
    @ApiResponse(responseCode = "403", description = "Role PHARMACIEN requis")
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable")
    @ApiResponse(responseCode = "409", description = "Deja membre, demande deja en cours ou pharmacie non validee")
    @PostMapping("/{id}/membres")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('PHARMACIEN')")
    public MembreResponse demanderAdhesion(@PathVariable Long id) {
        return membreService.demander(id, utilisateurCourant.id());
    }

    @Operation(summary = "Lister les membres d'une pharmacie (titulaire uniquement)")
    @ApiResponse(responseCode = "200", description = "Liste des membres")
    @ApiResponse(responseCode = "403", description = "L'utilisateur n'est pas le titulaire actif")
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable")
    @GetMapping("/{id}/membres")
    @PreAuthorize("hasRole('PHARMACIEN')")
    public List<MembreResponse> listerMembres(@PathVariable Long id) {
        return membreService.lister(id, utilisateurCourant.id());
    }

    @Operation(summary = "Verifier si un utilisateur est membre actif d'une pharmacie")
    @ApiResponse(responseCode = "200", description = "Resultat de la verification (membre oui/non et role)")
    @ApiResponse(responseCode = "400", description = "Parametre utilisateurId manquant")
    @ApiResponse(responseCode = "404", description = "Pharmacie introuvable")
    @GetMapping("/{id}/membres/verifier")
    public VerificationMembreResponse verifierMembre(@PathVariable Long id, @RequestParam Long utilisateurId) {
        return membreService.verifier(id, utilisateurId);
    }

    @Operation(summary = "Accepter ou refuser une demande d'adhesion (titulaire uniquement)")
    @ApiResponse(responseCode = "200", description = "Decision enregistree")
    @ApiResponse(responseCode = "400", description = "Decision differente de ACTIF ou REFUSE")
    @ApiResponse(responseCode = "403", description = "L'utilisateur n'est pas le titulaire actif")
    @ApiResponse(responseCode = "404", description = "Pharmacie ou membre introuvable")
    @ApiResponse(responseCode = "409", description = "Demande deja traitee")
    @PatchMapping("/{id}/membres/{membreId}")
    @PreAuthorize("hasRole('PHARMACIEN')")
    public MembreResponse deciderMembre(@PathVariable Long id,
                                        @PathVariable Long membreId,
                                        @Valid @RequestBody DecisionMembreRequest req) {
        return membreService.decider(id, membreId, req.statut(), utilisateurCourant.id());
    }

    @Operation(summary = "Retirer un membre de la pharmacie (titulaire uniquement)")
    @ApiResponse(responseCode = "204", description = "Membre retire")
    @ApiResponse(responseCode = "403", description = "L'utilisateur n'est pas le titulaire actif")
    @ApiResponse(responseCode = "404", description = "Pharmacie ou membre introuvable")
    @ApiResponse(responseCode = "409", description = "Impossible de retirer le titulaire")
    @DeleteMapping("/{id}/membres/{membreId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('PHARMACIEN')")
    public void retirerMembre(@PathVariable Long id,
                              @PathVariable Long membreId) {
        membreService.retirer(id, membreId, utilisateurCourant.id());
    }
}
