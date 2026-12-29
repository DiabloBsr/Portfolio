/* Démo publique de Collecte : enquête fictive, gardée dans le navigateur du visiteur.
   Aucun compte, aucun serveur : l'application est construite sans Supabase. */
(() => {
  // La démo ne demande jamais la position du visiteur.
  try {
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: { watchPosition: () => 0, getCurrentPosition: () => {}, clearWatch: () => {} } });
  } catch { /* navigateur qui refuse : l'application gère elle-même le refus */ }

  if (!location.hash) history.replaceState(null, "", "#/donnees");

  try {
    if (localStorage.getItem("collecte.questionnaires.v1")) return; // le visiteur a déjà commencé
    const enquete = "demo-eau", jour = 86400000, maintenant = Date.now();
    const q = (id, label, type, section, options = []) => ({ id, label, type, section, options, required: false, createdAt: maintenant - 20 * jour, questionnaireId: enquete });
    const questions = [
      q("age", "Âge", "number", "identity"),
      q("commune", "Commune", "radio", "identity", ["Commune A", "Commune B", "Commune C"]),
      q("source", "D'où vient l'eau que vous buvez ?", "radio", "survey", ["Borne-fontaine", "Puits", "Rivière", "Robinet"]),
      q("trajet", "Combien de minutes pour aller chercher l'eau ?", "number", "survey"),
      q("traitement", "Comment traitez-vous l'eau ?", "checkbox", "survey", ["Ébullition", "Chlore", "Filtre", "Aucun"]),
      q("coupures", "Y a-t-il des coupures ?", "radio", "survey", ["Souvent", "Parfois", "Jamais"]),
      q("besoin", "Quel est votre premier besoin ?", "text", "survey"),
    ];
    const besoins = ["Une borne plus proche", "Une pompe réparée", "Une eau plus claire", "Moins d'attente à la borne", "Un prix stable"];
    const parJour = [3, 4, 3, 0, 6, 9, 2, 7, 6, 2]; // du plus ancien à hier
    const reponses = [];
    parJour.forEach((nombre, j) => {
      for (let i = 0; i < nombre; i++) {
        const n = reponses.length, choix = (options, graine) => { const x = Math.sin((n + 1) * 12.9898 + graine * 78.233) * 43758.5453; return options[Math.floor((x - Math.floor(x)) * options.length)]; };
        reponses.push({
          id: "demo-" + n, questionnaireId: enquete,
          submittedAt: new Date(maintenant - (parJour.length - j) * jour).setHours(8 + i, (n * 17) % 60, 0, 0),
          answers: {
            age: String(19 + (n * 13) % 52), commune: choix(questions[1].options, 1), source: choix(questions[2].options, 2),
            trajet: String(5 + (n * 7) % 40), traitement: [choix(questions[4].options, 3)], coupures: choix(questions[5].options, 4), besoin: choix(besoins, 5),
          },
        });
      }
    });
    const ecrire = (cle, valeur) => localStorage.setItem("collecte." + cle + ".v1", JSON.stringify(valeur));
    ecrire("questions", questions);
    ecrire("submissions", reponses);
    ecrire("currentQuestionnaire", enquete);
    ecrire("questionnaires", [{ id: enquete, name: "Accès à l'eau (enquête fictive)", goal: 60, createdAt: maintenant - 20 * jour }]);
  } catch { /* stockage indisponible : la démo s'ouvre vide */ }
})();
