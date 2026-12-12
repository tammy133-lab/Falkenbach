STALL FALKENBACH – PROTOTYP 0.2

Eigenständige Vorführversion auf Basis der bereitgestellten Version 0.1. Die ursprüngliche App und die ursprüngliche ZIP-Datei bleiben unverändert. Nur Beispieldaten verwenden.

VERÖFFENTLICHEN
1. ZIP auf dem iPhone in Dateien entpacken (antippen).
2. Auf GitHub im Repository tammy133-lab/Falkenbach den vorhandenen Ordner test/ öffnen. Die neue index.html dort hochladen und die bisherige test/index.html ersetzen; apple-touch-icon.png kann unverändert bleiben. Die index.html im Hauptordner NICHT ersetzen.
3. Sobald GitHub Pages die Änderung bereitgestellt hat, in Safari öffnen: https://tammy133-lab.github.io/Falkenbach/test/
4. Testlink erst nach erfolgreichem eigenen Aufruf teilen. Falls ein separater Prototyp gewünscht ist, die Dateien stattdessen in einen neuen Ordner prototyp/ hochladen und /prototyp/ öffnen.

NEU
- Monat und Woche, KW antippen, zwei Dienstfelder pro Tag, dezente persönliche Farben, Offen in kräftigem Rot mit weißer Schrift. Beispieldienstplan mit erfundenen Anzeigenamen. Sehr lange Anzeigenamen werden verkleinert bzw. bei Bedarf im Feld horizontal scrollbar.
- Feiertage Rheinland-Pfalz berechnet; Advent, Nikolaus, Heiligabend und Silvester getrennt. Schulferien Rheinland-Pfalz 2026 bis April 2030 gemäß https://bm.rlp.de/service/ferientermine/seite (keine beweglichen Ferientage). In der Monatsansicht kompakte Ferienbeschriftung.
- Urlaub/Abwesenheit selbst eintragen und löschen; Warnung bei Dienstkonflikten, keine automatische Dienstlöschung.
- Persönliche Farbe und Kalendername im Profil, farbliche Kennzeichnung im Kalender und bei Nachrichten sowie ausgewählten Historieneinträgen.
- Schnellvorlagen: Verwaltung kann hinzufügen, ändern, anheften, deaktivieren, löschen; persönliche Sortierung nach Nutzung; Vorlagen vor Versand frei ergänzen. Abendmeldung an alle als Schnellzugriff.
- Bestehende Funktionen von 0.1 bleiben im Code erhalten, insbesondere Wasser, Futter, Wetter, Gruppen, Pferde, Termine und Nachrichten.

GRENZEN UND TESTS
Nur lokale Speicherung je Browser/Gerät; keine gemeinsame Datenbank, echte Anmeldung oder echte Rechteprüfung, kein Push-Versand, keine Sensoranbindung. Separater Speicherschlüssel für 0.2 (keine Übernahme lokaler 0.1-Testdaten). Nicht produktiv für Versorgung oder Sicherheit verwenden. Keine echten personenbezogenen Daten eingeben; bei öffentlichem GitHub Pages ist der Link für alle zugänglich.
Kalender, Wochenwechsel, Urlaub, Vorlagenversand, Vorlagenanlage, Profilfarbe und Schreibvorgang in simuliertem localStorage in Chromium (390 px) getestet. Direkte Navigation und echter iPhone-/GitHub-Pages-Test waren in der Testumgebung nicht möglich. Wetter-Liveabruf und übrige Bestandsfunktionen wurden nicht erneut vollständig geprüft.
