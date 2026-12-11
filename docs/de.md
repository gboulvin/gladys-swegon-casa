# Swegon CASA

Lokale Steuerung einer Swegon CASA Lüftung (Wärmerückgewinnung) per Modbus TCP. Ohne Cloud, ohne Konto.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Swegon CASA** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Das Gerät spricht Modbus RTU an seinen seriellen Klemmen. Machen Sie es über sein Modbus-Gateway oder einen Seriell-Ethernet-Wandler (z. B. USR-W610 an den Modbus-Klemmen) im Netzwerk erreichbar und tragen Sie ein:

- **Adresse des Geräts**: IP-Adresse oder Hostname des Gateways.
- **Modbus-Port**: standardmäßig 502.
- **Modbus-Slave-ID**: 16 bei den meisten CASA-Geräten.
- **Aktualisierungsintervall**: 60 bis 3600 s.

Mit **Verbindung testen** prüfen Sie die Verbindung. Die Registerbelegung folgt der Swegon-CASA-Modbus-Liste (R4-C); ein Register, das Ihr Modell nicht kennt, wird einfach übersprungen.

## Verwendung

Klicken Sie auf **Scannen**, um das Gerät **Swegon CASA** hinzuzufügen. Es liefert die Lufttemperaturen (Außenluft, Zuluft, Abluft, Fortluft), CO2, Feuchte, Ventilatordrehzahlen, Wärmetauscher-Bypass, Abtauung und die Stunden bis zur nächsten Wartung. Sie können den **Lüftungsmodus** (1 abwesend, 2 anwesend, 3 intensiv), die **Solltemperatur** (16 bis 23 °C) und die **Kaminfunktion** ändern.

## Szenen und Dashboards

- **Auslöser**: _Lüftungsmodus geändert_ (Filter auf den neuen Modus), _Abtauung gestartet_, _Wartung fällig_.
- **Aktionen**: _Lüftungsmodus einstellen_, _Solltemperatur einstellen_, _Kaminfunktion_, _Gerät aktualisieren_ (Ausgaben: Modus und Zulufttemperatur).
- **Widget** _Lüftung_: Zuluft, CO2, Gerätestatus, Lüftungsmodus und drei Tasten zum Moduswechsel.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-swegon-casa/issues).
