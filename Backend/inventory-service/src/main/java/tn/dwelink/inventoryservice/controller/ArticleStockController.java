package tn.dwelink.inventoryservice.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.dwelink.inventoryservice.dto.*;
import tn.dwelink.inventoryservice.service.ArticleStockService;
import tn.dwelink.inventoryservice.service.LotService;
import tn.dwelink.inventoryservice.service.MouvementService;
import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/articles-stock")
@RequiredArgsConstructor
@Tag(name = "Stock", description = "Articles, lots et mouvements d'une pharmacie")
public class ArticleStockController {

    private final ArticleStockService articleService;
    private final LotService lotService;
    private final MouvementService mouvementService;

    @Operation(summary = "Ajouter un médicament au stock")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('PHARMACIEN')")
    public ArticleStockResponse creer(@Valid @RequestBody ArticleStockRequest req) {
        return articleService.creer(req);
    }

    @Operation(summary = "Voir le stock d'une pharmacie")
    @GetMapping
    @PreAuthorize("hasAnyRole('PHARMACIEN','ADMIN')")
    public List<ArticleStockResponse> lister(@RequestParam Long pharmacieId) {
        return articleService.lister(pharmacieId);
    }

    @Operation(summary = "Voir un article avec ses lots")
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('PHARMACIEN','ADMIN')")
    public ArticleStockResponse trouver(@PathVariable String id) {
        return articleService.trouver(id);
    }

    @Operation(summary = "Modifier le prix ou le seuil")
    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('PHARMACIEN')")
    public ArticleStockResponse modifier(@PathVariable String id,
                                         @Valid @RequestBody ArticleStockUpdateRequest req) {
        return articleService.modifier(id, req);
    }

    @Operation(summary = "Retirer un médicament du stock (refusé si des boîtes sont réservées)")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('PHARMACIEN')")
    public void supprimer(@PathVariable String id) {
        articleService.supprimer(id);
    }

    @Operation(summary = "Enregistrer un lot reçu")
    @PostMapping("/{id}/lots")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('PHARMACIEN')")
    public LotResponse ajouterLot(@PathVariable String id, @Valid @RequestBody LotRequest req) {
        return lotService.ajouter(id, req);
    }

    @Operation(summary = "Enregistrer une vente (FEFO) ou un ajustement")
    @PostMapping("/{id}/mouvements")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('PHARMACIEN')")
    public List<MouvementResponse> enregistrerMouvement(@PathVariable String id,
                                                        @Valid @RequestBody MouvementRequest req) {
        return mouvementService.enregistrer(id, req);
    }

    @Operation(summary = "Historique des mouvements, du plus récent au plus ancien")
    @GetMapping("/{id}/mouvements")
    @PreAuthorize("hasAnyRole('PHARMACIEN','ADMIN')")
    public List<MouvementResponse> historique(@PathVariable String id) {
        return mouvementService.historique(id);
    }
}