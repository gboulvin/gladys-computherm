# Computherm

Steuern Sie Ihre Computherm B-Serie WLAN-Thermostate (B300, B300RF, B400RF) über die Computherm-Cloud in Gladys.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Computherm** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Reiter **Konfiguration**, geben Sie E-Mail und Passwort Ihres Kontos der Computherm-B-Serie-App ein und speichern Sie. Mit **Konto testen** prüfen Sie die Verbindung. Die Integration nutzt nur die Cloud: Die Thermostate müssen in der Computherm-App online sein. Das Passwort wird als Geheimnis gespeichert und nie protokolliert.

## Verwendung

Starten Sie eine Suche: Jedes Thermostat des Kontos erscheint mit Temperatur, Solltemperatur (änderbar) und einem schreibgeschützten Heizstatus. Die Werte werden einmal pro Minute aktualisiert. Eine neue Solltemperatur schaltet das Thermostat in den manuellen Modus.

## Szenen und Dashboards

- **Auslöser**: _Heizung umgeschaltet_ (das Thermostat hat die Heizung ein- oder ausgeschaltet) und _Thermostat offline_.
- **Aktionen**: _Solltemperatur einstellen_, _Thermostat-Modus ändern_ (aus, manuell, Zeitplan) und _Thermostate aktualisieren_.
- **Widget**: _Thermostate_ zeigt Temperatur, Sollwert und Heizung jedes Thermostats mit einer Aktualisieren-Schaltfläche.

Hinweis: Die Werte stammen aus der REST-API der Cloud und werden nicht in Echtzeit gepusht.
