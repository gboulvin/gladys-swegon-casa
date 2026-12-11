# Swegon CASA

Pilotage local d'une ventilation Swegon CASA (VMC double flux) en Modbus TCP. Sans cloud, sans compte.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Swegon CASA** et cliquez sur **Installer**.
3. Attendez que le conteneur démarre : l'intégration apparaît dans la liste.

## Configuration

L'unité parle Modbus RTU sur ses bornes série. Exposez-la sur votre réseau avec sa passerelle Modbus ou un convertisseur série-Ethernet (par exemple un USR-W610 relié aux bornes Modbus), puis renseignez :

- **Adresse de l'unité** : adresse IP ou nom d'hôte de la passerelle.
- **Port Modbus** : 502 par défaut.
- **Identifiant esclave Modbus** : 16 sur la plupart des unités CASA.
- **Intervalle de rafraîchissement** : de 60 s à 3600 s.

Le bouton **Tester la connexion** vérifie la liaison. La table des registres suit la liste Modbus Swegon CASA (R4-C) : un registre que votre modèle n'implémente pas est simplement ignoré.

## Utilisation

Cliquez sur **Scanner** pour ajouter l'appareil **Swegon CASA**. Il expose les températures d'air (neuf, soufflé, repris, rejeté), le CO2, l'humidité, les vitesses des ventilateurs, le bypass de l'échangeur, le dégivrage et les heures avant le prochain entretien. Vous pouvez changer le **mode de ventilation** (1 absence, 2 présence, 3 intensif), la **consigne de température** (16 à 23 °C) et la **fonction cheminée**.

## Scènes et tableaux de bord

- **Déclencheurs** : _Mode de ventilation modifié_ (filtre sur le nouveau mode), _Dégivrage démarré_, _Entretien à effectuer_.
- **Actions** : _Régler le mode de ventilation_, _Régler la consigne de température_, _Fonction cheminée_, _Rafraîchir l'unité_ (sorties : mode et température de soufflage).
- **Widget** _Ventilation_ : air soufflé, CO2, état de l'unité, mode de ventilation et trois boutons pour changer de mode.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-swegon-casa/issues).
