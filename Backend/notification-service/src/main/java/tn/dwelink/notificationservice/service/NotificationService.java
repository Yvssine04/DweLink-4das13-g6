package tn.dwelink.notificationservice.service;

import feign.FeignException;
import feign.codec.DecodeException;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import tn.dwelink.notificationservice.client.ContactUtilisateurResponse;
import tn.dwelink.notificationservice.client.UtilisateurClient;
import tn.dwelink.notificationservice.dto.NotificationRequest;
import tn.dwelink.notificationservice.dto.NotificationResponse;
import tn.dwelink.notificationservice.enums.StatutEnvoi;
import tn.dwelink.notificationservice.exception.AccesInterditException;
import tn.dwelink.notificationservice.exception.ReponseDistanteInvalideException;
import tn.dwelink.notificationservice.exception.RessourceIntrouvableException;
import tn.dwelink.notificationservice.exception.ServiceIndisponibleException;
import tn.dwelink.notificationservice.modele.Notification;
import tn.dwelink.notificationservice.repository.NotificationRepository;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UtilisateurClient utilisateurClient;

    /** Notification envoyée à la main par un administrateur. */
    public NotificationResponse creer(NotificationRequest req) {
        ContactUtilisateurResponse destinataire = trouverDestinataire(req.destinataireId());
        log.info("Email du destinataire : {}", destinataire.email());
        Notification notification = Notification.builder()
                .destinataireId(req.destinataireId())
                .type(req.type().trim())
                .titre(req.titre().trim())
                .message(req.message().trim())
                .build();
        return NotificationResponse.depuis(notificationRepository.save(notification));
    }

    /** Enregistre la même notification pour chaque destinataire, déjà envoyée (événement reçu de RabbitMQ). */
    public void enregistrerEnvoyees(List<Long> destinatairesIds, String type, String titre, String message) {
        notificationRepository.saveAll(destinatairesIds.stream()
                .map(id -> Notification.builder()
                        .destinataireId(id)
                        .type(type)
                        .titre(titre)
                        .message(message)
                        .statutEnvoi(StatutEnvoi.ENVOYEE)
                        .build())
                .toList());
    }

    public List<NotificationResponse> mesNotifications(Long utilisateurId, Boolean lue) {
        List<Notification> notifications = lue == null
                ? notificationRepository.findByDestinataireIdOrderByDateCreationDesc(utilisateurId)
                : notificationRepository.findByDestinataireIdAndLueOrderByDateCreationDesc(utilisateurId, lue);
        return notifications.stream().map(NotificationResponse::depuis).toList();
    }

    public long nombreNonLues(Long utilisateurId) {
        return notificationRepository.countByDestinataireIdAndLueFalse(utilisateurId);
    }

    public NotificationResponse marquerCommeLue(String id, Long utilisateurId) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new RessourceIntrouvableException("Notification introuvable : " + id));
        if (!notification.getDestinataireId().equals(utilisateurId)) {
            throw new AccesInterditException("Cette notification ne vous appartient pas");
        }
        if (!notification.isLue()) {
            notification.marquerCommeLue();
            notification = notificationRepository.save(notification);
        }
        return NotificationResponse.depuis(notification);
    }

    public void toutMarquerCommeLu(Long utilisateurId) {
        List<Notification> nonLues = notificationRepository.findByDestinataireIdAndLueFalse(utilisateurId);
        nonLues.forEach(Notification::marquerCommeLue);
        notificationRepository.saveAll(nonLues);
    }

    /**
     * Appelle user-service (GET /api/utilisateurs/{id}/contact).
     * Destinataire inconnu → 404 ; réponse illisible ou vide → 502 ;
     * injoignable, trop lent, erreur 5xx ou circuit ouvert → 503.
     */
    private ContactUtilisateurResponse trouverDestinataire(Long destinataireId) {
        ContactUtilisateurResponse destinataire;
        try {
            destinataire = utilisateurClient.trouverContact(destinataireId);
        } catch (RuntimeException e) {
            if (causeDeType(e, FeignException.NotFound.class)) {
                throw new RessourceIntrouvableException("Destinataire introuvable");
            }
            if (causeDeType(e, DecodeException.class)) {
                log.error("Réponse illisible de user-service pour le destinataire {} : {}", destinataireId, causeRacine(e));
                throw new ReponseDistanteInvalideException("Réponse invalide du service Utilisateurs", e);
            }
            // Injoignable, trop lent, erreur 5xx ou circuit ouvert.
            log.warn("Appel à user-service impossible pour le destinataire {} : {}", destinataireId, causeRacine(e));
            throw new ServiceIndisponibleException("Service Utilisateurs indisponible, réessayez plus tard", e);
        }
        if (destinataire == null) {
            throw new ReponseDistanteInvalideException("Réponse invalide du service Utilisateurs", null);
        }
        return destinataire;
    }

    private static boolean causeDeType(Throwable e, Class<? extends Throwable> type) {
        for (Throwable t = e; t != null; t = t.getCause()) {
            if (type.isInstance(t)) {
                return true;
            }
        }
        return false;
    }

    private static String causeRacine(Throwable e) {
        Throwable t = e;
        while (t.getCause() != null && t.getCause() != t) {
            t = t.getCause();
        }
        return t.getClass().getSimpleName() + (t.getMessage() != null ? " (" + t.getMessage() + ")" : "");
    }
}
