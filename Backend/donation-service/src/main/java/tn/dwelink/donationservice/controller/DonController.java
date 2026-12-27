package tn.dwelink.donationservice.controller;

import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.core.Authentication;
import tn.dwelink.donationservice.securite.JwtUtils;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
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
import tn.dwelink.donationservice.dto.DecisionDonRequest;
import tn.dwelink.donationservice.dto.CreationDonRequest;
import tn.dwelink.donationservice.dto.CreationControleDonRequest;
import tn.dwelink.donationservice.dto.CreationRemiseSolidaireRequest;
import tn.dwelink.donationservice.entity.ControleDon;
import tn.dwelink.donationservice.entity.Don;
import tn.dwelink.donationservice.entity.RemiseSolidaire;
import tn.dwelink.donationservice.enums.StatutDon;
import tn.dwelink.donationservice.service.IControleDonService;
import tn.dwelink.donationservice.service.IDonService;
import tn.dwelink.donationservice.service.DonValidationService;
import tn.dwelink.donationservice.service.IRemiseSolidaireService;

import java.util.List;

@RestController
@RequestMapping("/api/dons")
public class DonController {

    private final IDonService donService;
    private final DonValidationService donValidationService;
    private final IControleDonService controleDonService;
    private final IRemiseSolidaireService remiseSolidaireService;

    public DonController(IDonService donService, IControleDonService controleDonService,
                         IRemiseSolidaireService remiseSolidaireService, DonValidationService donValidationService) {
        this.donService = donService;
        this.donValidationService = donValidationService;
        this.controleDonService = controleDonService;
        this.remiseSolidaireService = remiseSolidaireService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('DONATEUR')")
    public Don addDon(@AuthenticationPrincipal Jwt jwt,
                      @Valid @RequestBody CreationDonRequest request) {

        Don don = new Don();
        don.setDonateurId(JwtUtils.utilisateurId(jwt));
        don.setPharmacieId(request.pharmacieId());
        don.setMedicamentId(request.medicamentId());
        don.setNomMedicament(request.nomMedicament());
        don.setQuantite(request.quantite());
        don.setDatePeremption(request.datePeremption());
        don.setStatut(StatutDon.EN_ATTENTE);

        return donService.addDon(don);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Don updateDon(@PathVariable Long id, @Valid @RequestBody Don don) {
        return donService.updateDon(id, don);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteDon(@PathVariable Long id) {
        donService.deleteDon(id);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('DONATEUR','PHARMACIEN','ADMIN')")
    public Don retrieveDon(@PathVariable Long id,
                           @AuthenticationPrincipal Jwt jwt,
                           Authentication authentication) {

        Don don = donService.retrieveDon(id);

        boolean admin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));

        if (admin) {
            return don;
        }

        boolean donateur = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_DONATEUR"));

        if (donateur && JwtUtils.utilisateurId(jwt).equals(don.getDonateurId())) {
            return don;
        }

        boolean pharmacien = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_PHARMACIEN"));

        if (pharmacien) {
            donValidationService.verifierMembreActif(
                    don.getPharmacieId(),
                    JwtUtils.utilisateurId(jwt));
            return don;
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Acces a ce don non autorise");
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('PHARMACIEN','ADMIN')")
    public Object retrieveDons(@RequestParam(required = false) Long pharmacieId,
                               @RequestParam(required = false) StatutDon statut,
                               @RequestParam(required = false) Integer page,
                               @AuthenticationPrincipal Jwt jwt,
                               Authentication authentication) {

        boolean admin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));

        if (!admin) {
            donValidationService.verifierMembreActif(
                    pharmacieId,
                    JwtUtils.utilisateurId(jwt));
        }

        if (pharmacieId == null && statut == null && page == null) {
            return donService.retrieveAllDons();
        }
        return donService.retrieveDons(pharmacieId, statut, page == null ? 0 : page);
    }

    @GetMapping("/mes-dons")
    @PreAuthorize("hasRole('DONATEUR')")
    public List<Don> retrieveMesDons(@AuthenticationPrincipal Jwt jwt) {
        return donService.retrieveMesDons(JwtUtils.utilisateurId(jwt));
    }

    @PatchMapping("/{id}/annuler")
    @PreAuthorize("hasRole('DONATEUR')")
    public Don annulerDon(@PathVariable Long id,
                          @AuthenticationPrincipal Jwt jwt) {
        return donService.annulerDon(id, JwtUtils.utilisateurId(jwt));
    }

    @PatchMapping("/{id}/decision")
    @PreAuthorize("hasRole('PHARMACIEN')")
    public Don prendreDecision(@PathVariable Long id,
                               @AuthenticationPrincipal Jwt jwt,
                               @Valid @RequestBody DecisionDonRequest decision) {
        return donService.prendreDecision(id, decision.getStatut(), JwtUtils.utilisateurId(jwt));
    }

    @PatchMapping("/{id}/reception")
    @PreAuthorize("hasRole('PHARMACIEN')")
    public Don marquerRecu(@PathVariable Long id,
                          @AuthenticationPrincipal Jwt jwt) {
        return donService.marquerRecu(id, JwtUtils.utilisateurId(jwt));
    }

    @PostMapping("/{id}/controle")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('PHARMACIEN')")
    public ControleDon addControleDon(@PathVariable Long id,
                                      @AuthenticationPrincipal Jwt jwt,
                                      @Valid @RequestBody CreationControleDonRequest request) {

        Don donExistant = donService.retrieveDon(id);
        donValidationService.verifierMembreActif(
                donExistant.getPharmacieId(),
                JwtUtils.utilisateurId(jwt));

        ControleDon controleDon = new ControleDon();
        controleDon.setPharmacienId(JwtUtils.utilisateurId(jwt));
        controleDon.setEmballageIntact(request.emballageIntact());
        controleDon.setDateValide(request.dateValide());
        controleDon.setAccepte(request.accepte());
        controleDon.setMotifRefus(request.motifRefus());

        Don don = new Don();
        don.setId(id);
        controleDon.setDon(don);
        return controleDonService.addControleDon(controleDon);
    }

    @PostMapping("/{id}/remises")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('PHARMACIEN')")
    public RemiseSolidaire addRemiseSolidaire(@PathVariable Long id,
                                             @AuthenticationPrincipal Jwt jwt,
                                             @Valid @RequestBody CreationRemiseSolidaireRequest request) {

        Don donExistant = donService.retrieveDon(id);
        donValidationService.verifierMembreActif(
                donExistant.getPharmacieId(),
                JwtUtils.utilisateurId(jwt));

        RemiseSolidaire remiseSolidaire = new RemiseSolidaire();
        remiseSolidaire.setPharmacienId(JwtUtils.utilisateurId(jwt));
        remiseSolidaire.setBeneficiaireRef(request.beneficiaireRef());
        remiseSolidaire.setQuantite(request.quantite());
        remiseSolidaire.setDateRemise(request.dateRemise());

        Don don = new Don();
        don.setId(id);
        remiseSolidaire.setDon(don);
        return remiseSolidaireService.addRemiseSolidaire(remiseSolidaire);
    }

}
