package tn.dwelink.inventoryservice.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.dwelink.inventoryservice.document.ArticleStock;
import tn.dwelink.inventoryservice.document.Lot;
import tn.dwelink.inventoryservice.document.MouvementStock;
import tn.dwelink.inventoryservice.dto.ReservationStockRequest;
import tn.dwelink.inventoryservice.dto.ReservationStockResponse;
import tn.dwelink.inventoryservice.enums.OrigineLot;
import tn.dwelink.inventoryservice.enums.TypeMouvement;
import tn.dwelink.inventoryservice.exception.ConflitException;
import tn.dwelink.inventoryservice.producteur.StockProducteur;
import tn.dwelink.inventoryservice.repository.ArticleStockRepository;
import tn.dwelink.inventoryservice.repository.MouvementStockRepository;
import tn.dwelink.inventoryservice.dto.MouvementResponse;
import tn.dwelink.inventoryservice.exception.RessourceIntrouvableException;

@Service
@RequiredArgsConstructor
public class ReservationStockService {

    private final ArticleStockRepository articleRepository;
    private final MouvementStockRepository mouvementRepository;
    private final StockProducteur stockProducteur;

    public ReservationStockResponse reserver(ReservationStockRequest req) {

        // ÉTAPE 0 : une même réservation ne doit pas être comptée 2 fois
        if (mouvementRepository.existsByTypeAndReferenceId(TypeMouvement.RESERVATION, req.reservationId())) {
            throw new ConflitException("La réservation " + req.reservationId() + " a déjà été enregistrée");
        }

        // ÉTAPE 1 : additionner les quantités par médicament
        // (si le patient met 2 fois le médicament 700 : 2 + 1 = 3 boîtes)
        Map<Long, Integer> quantites = new LinkedHashMap<>();
        req.lignes().forEach(l -> quantites.merge(l.medicamentId(), l.quantite(), Integer::sum));

        // ÉTAPE 2 : TOUT vérifier AVANT de modifier quoi que ce soit (tout ou rien)
        List<ArticleStock> articles = new ArrayList<>();
        for (Map.Entry<Long, Integer> e : quantites.entrySet()) {
            ArticleStock article = articleRepository
                    .findByPharmacieIdAndMedicamentId(req.pharmacieId(), e.getKey())
                    .orElseThrow(() -> new ConflitException(
                            "Le médicament " + e.getKey() + " n'est pas vendu par cette pharmacie"));
            if (article.quantiteDisponible() < e.getValue()) {
                throw new ConflitException("Stock insuffisant pour le médicament " + e.getKey()
                        + " : " + article.quantiteDisponible() + " boîte(s) disponible(s)");
            }
            articles.add(article);
        }

        // ÉTAPE 3 : mettre les boîtes de côté, lot par lot, en FEFO
        List<MouvementStock> mouvements = new ArrayList<>();
        List<ReservationStockResponse.Ligne> lignes = new ArrayList<>();
        for (ArticleStock article : articles) {
            boolean etaitFaible = article.estFaible();
            int demande = quantites.get(article.getMedicamentId());
            int reste = demande;
            List<String> lotIds = new ArrayList<>();

            // Même filtre et même tri que la vente : ACHAT, utilisable, pas vide, le plus proche de la péremption d'abord
            List<Lot> lots = article.getLots().stream()
                    .filter(l -> l.getOrigine() == OrigineLot.ACHAT && l.estUtilisable() && l.quantiteLibre() > 0)
                    .sorted(Comparator.comparing(Lot::getDatePeremption))
                    .toList();

            for (Lot lot : lots) {
                if (reste == 0) break;
                int pris = Math.min(reste, lot.quantiteLibre());
                lot.setQuantiteReservee(lot.getQuantiteReservee() + pris);   // on MET DE CÔTÉ, on ne retire pas
                reste -= pris;
                lotIds.add(lot.getId());
                mouvements.add(MouvementStock.builder()
                        .articleStockId(article.getId())
                        .lotId(lot.getId())
                        .numeroLot(lot.getNumeroLot())
                        .type(TypeMouvement.RESERVATION)
                        .quantite(-pris)
                        .referenceId(req.reservationId())
                        .motif("Réservation " + req.reservationId())
                        .dateMouvement(LocalDateTime.now())
                        .build());
            }

            // ÉTAPE 4 : enregistrer l'article (@Version : 409 si quelqu'un l'a modifié entre-temps)
            articleRepository.save(article);
            stockProducteur.alerterSiDevenuFaible(article, etaitFaible, null);   // pas de pharmacien connecté
            lignes.add(new ReservationStockResponse.Ligne(
                    article.getMedicamentId(), demande, article.getPrixVente(), lotIds));
        }

        // ÉTAPE 5 : enregistrer l'historique et répondre
        mouvementRepository.saveAll(mouvements);
        return new ReservationStockResponse(req.reservationId(), req.pharmacieId(), lignes);
    }

    // Réservation refusée, annulée ou expirée : les boîtes redeviennent vendables
    public List<MouvementResponse> liberer(Long reservationId) {
        return cloturer(reservationId, false);
    }

    // Le patient a récupéré ses boîtes : elles sortent du stock
    public List<MouvementResponse> retirer(Long reservationId) {
        return cloturer(reservationId, true);
    }

    private List<MouvementResponse> cloturer(Long reservationId, boolean retrait) {
        // 1. Retrouver ce qui a été mis de côté pour cette réservation
        List<MouvementStock> reserves = mouvementRepository.findByTypeAndReferenceId(TypeMouvement.RESERVATION, reservationId);
        if (reserves.isEmpty()) {
            throw new RessourceIntrouvableException("Aucune boîte réservée pour la réservation " + reservationId);
        }
        // 2. Une seule clôture par réservation
        if (mouvementRepository.existsByTypeAndReferenceId(TypeMouvement.LIBERATION, reservationId)
                || mouvementRepository.existsByTypeAndReferenceId(TypeMouvement.SORTIE, reservationId)) {
            throw new ConflitException("La réservation " + reservationId + " a déjà été libérée ou retirée");
        }

        // 3. Lot par lot, rendre ou retirer les boîtes
        Map<String, ArticleStock> articles = new LinkedHashMap<>();   // chaque article n'est chargé qu'une fois
        List<MouvementStock> nouveaux = new ArrayList<>();
        for (MouvementStock m : reserves) {
            ArticleStock article = articles.computeIfAbsent(m.getArticleStockId(),
                    id -> articleRepository.findById(id)
                            .orElseThrow(() -> new RessourceIntrouvableException("Article " + id + " introuvable")));
            Lot lot = article.getLots().stream()
                    .filter(l -> l.getId().equals(m.getLotId()))
                    .findFirst()
                    .orElseThrow(() -> new RessourceIntrouvableException("Lot " + m.getLotId() + " introuvable"));

            int pris = -m.getQuantite();                                   // la réservation est enregistrée en négatif
            lot.setQuantiteReservee(lot.getQuantiteReservee() - pris);     // les boîtes ne sont plus « de côté »
            if (retrait) {
                lot.setQuantite(lot.getQuantite() - pris);                 // ... et elles quittent la pharmacie
            }

            nouveaux.add(MouvementStock.builder()
                    .articleStockId(article.getId())
                    .lotId(lot.getId())
                    .numeroLot(lot.getNumeroLot())
                    .type(retrait ? TypeMouvement.SORTIE : TypeMouvement.LIBERATION)
                    .quantite(retrait ? -pris : pris)
                    .referenceId(reservationId)
                    .motif((retrait ? "Retrait" : "Libération") + " réservation " + reservationId)
                    .dateMouvement(LocalDateTime.now())
                    .build());
        }

        // 4. Enregistrer les articles puis l'historique
        articleRepository.saveAll(articles.values());
        return mouvementRepository.saveAll(nouveaux).stream().map(MouvementResponse::from).toList();
    }
}