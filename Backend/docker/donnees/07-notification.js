// Données de test de notification-service (notification_db), pour mongosh.
// Exécuté par le conteneur mongo à la création de sa base, donc une seule fois.
// Les destinataireId et utilisateurId viennent de 01-user.sql.

db = db.getSiblingDB("notification_db");

db.notifications.deleteMany({});
db.preferences.deleteMany({});

const HEURE = 60 * 60 * 1000;

// _class : type Java attendu par Spring Data
function notification(destinataireId, type, titre, message, lue, statutEnvoi, heures) {
  return {
    destinataireId: NumberLong(destinataireId),
    type: type,
    titre: titre,
    message: message,
    lue: lue,
    statutEnvoi: statutEnvoi,
    dateCreation: new Date(Date.now() - heures * HEURE),
    _class: "tn.dwelink.notificationservice.modele.Notification"
  };
}

function preference(utilisateurId, applicationActivee, emailActive) {
  return {
    utilisateurId: NumberLong(utilisateurId),
    applicationActivee: applicationActivee,
    emailActive: emailActive,
    _class: "tn.dwelink.notificationservice.modele.PreferenceNotification"
  };
}

db.notifications.insertMany([
  // Sami (2), titulaire des pharmacies 1 et 5
  notification("2", "INFORMATION", "Demande d'adhésion", "Nour Gharbi demande à rejoindre la Pharmacie Bourguiba.", false, "ENVOYEE", 5),
  notification("2", "GARDE", "Garde à venir", "La Pharmacie Bourguiba est de garde dans deux jours.", false, "EN_ATTENTE", 1),
  notification("2", "INFORMATION", "Pharmacie suspendue", "La Pharmacie Bab Diwan est suspendue par un administrateur.", true, "ENVOYEE", 120),
  // Leila (3), titulaire des pharmacies 2 et 4
  notification("3", "GARDE", "Garde en cours", "La Pharmacie Ennasr est de garde jusqu'à demain.", false, "ENVOYEE", 2),
  notification("3", "INFORMATION", "Pharmacie en attente", "La Pharmacie Boujaafar attend la validation d'un administrateur.", true, "ENVOYEE", 72),
  // Amira (6), patiente
  notification("6", "INFORMATION", "Bienvenue sur DweLink", "Votre compte est actif. Vous pouvez chercher un médicament et le réserver.", true, "ENVOYEE", 1152),
  notification("6", "RESERVATION", "Réservation confirmée", "La Pharmacie Bourguiba a confirmé votre réservation.", false, "ENVOYEE", 20),
  notification("6", "RESERVATION", "Retrait à faire", "Pensez à retirer votre réservation à la Pharmacie Bourguiba.", false, "EN_ATTENTE", 3),
  // Youssef (7), patient
  notification("7", "INFORMATION", "Bienvenue sur DweLink", "Votre compte est actif. Vous pouvez chercher un médicament et le réserver.", true, "ENVOYEE", 960),
  notification("7", "RESERVATION", "Réservation refusée", "La Pharmacie Ennasr n'a plus ce médicament en stock.", false, "ECHOUEE", 30)
]);

// Les autres utilisateurs ont les préférences par défaut (tout activé)
db.preferences.insertMany([
  preference("2", true, true),
  preference("6", true, false)
]);

print("notification_db : " + db.notifications.countDocuments() + " notifications, " + db.preferences.countDocuments() + " préférences");
