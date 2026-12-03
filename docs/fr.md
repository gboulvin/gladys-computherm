# Computherm

Pilotez vos thermostats Wi-Fi Computherm série B (B300, B300RF, B400RF) depuis Gladys, via le cloud Computherm.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Computherm** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration**, saisissez l'e-mail et le mot de passe du compte de l'application Computherm série B, puis enregistrez. **Tester le compte** vérifie la connexion. L'intégration n'utilise que le cloud : les thermostats doivent être en ligne dans l'application Computherm. Le mot de passe est stocké comme un secret et jamais journalisé.

## Utilisation

Lancez une recherche : chaque thermostat du compte apparaît avec sa température, sa consigne (modifiable) et un état de chauffe en lecture seule. Les valeurs sont rafraîchies une fois par minute. Modifier la consigne passe le thermostat en mode manuel.

## Scènes et tableaux de bord

- **Déclencheurs** : _Chauffe modifiée_ (le thermostat a démarré ou arrêté la chauffe) et _Thermostat hors ligne_.
- **Actions** : _Régler la température de consigne_, _Changer le mode du thermostat_ (éteint, manuel, programme) et _Rafraîchir les thermostats_.
- **Widget** : _Thermostats_ affiche température, consigne et chauffe de chaque thermostat, avec un bouton de rafraîchissement.

Remarque : les valeurs viennent de l'API REST du cloud et ne sont pas poussées en temps réel.
