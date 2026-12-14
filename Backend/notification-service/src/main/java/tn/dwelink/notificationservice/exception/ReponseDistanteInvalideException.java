package tn.dwelink.notificationservice.exception;

/** Un service distant a répondu, mais sa réponse est illisible (JSON invalide ou inattendu) → 502. */
public class ReponseDistanteInvalideException extends RuntimeException {

    public ReponseDistanteInvalideException(String message, Throwable cause) {
        super(message, cause);
    }
}
