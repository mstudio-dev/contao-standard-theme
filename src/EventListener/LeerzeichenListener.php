<?php

declare(strict_types=1);

namespace App\EventListener;

use App\Leerzeichen;
use Contao\CoreBundle\DependencyInjection\Attribute\AsCallback;
use Contao\DataContainer;
use Contao\Message;

/**
 * Beim Speichern im Backend: mehrfache Leerzeichen (&nbsp;), überflüssige einzelne &nbsp; und leere Absätze aus Editor-Texten entfernen
 * und die Redaktion mit einem Hinweis darauf aufmerksam machen, warum (Regeln: App\Leerzeichen).
 *
 * Gilt für Textelemente, Nachrichten- und Termin-Teaser. Gedichte (CSS-Klasse oder Template mit „gedicht“ im Namen)
 * bleiben unangetastet, dort sind Einrückungen gewollt.
 *
 * ANPASSEN: weitere Editor-Felder als zusätzliches #[AsCallback]; dieselben Felder in var/deploy/leerzeichen_bereinigen.php eintragen.
 */
final class LeerzeichenListener
{
    // ANPASSEN: Der letzte Satz verweist auf die Redaktionsanleitung. Gibt es keine, den Satz streichen.
    private const HINWEIS = 'Hinweis zum Text: Mehrere Leerzeichen hintereinander bzw. leere Zeilen wurden entfernt. '
        .'Im Internet bricht der Text je nach Bildschirm (Handy, Tablet, Computer) an anderer Stelle um – '
        .'mit Leerzeichen gebaute Abstände oder Spalten landen dann mitten in der Zeile. '
        .'Für einen Abstand einfach einen neuen Absatz beginnen (Eingabetaste), für Aufzählungen die Liste im Editor verwenden. '
        .'Mehr dazu in der Anleitung unter „Keine Abstände mit Leerzeichen“.';

    #[AsCallback(table: 'tl_content', target: 'fields.text.save')]
    #[AsCallback(table: 'tl_news', target: 'fields.teaser.save')]
    #[AsCallback(table: 'tl_calendar_events', target: 'fields.teaser.save')]
    public function __invoke(mixed $wert, DataContainer $dc): mixed
    {
        if (!\is_string($wert) || '' === $wert) {
            return $wert;
        }

        $datensatz = $dc->getCurrentRecord() ?? [];
        $klassen = (string) ($datensatz['cssID'] ?? '').' '.(string) ($datensatz['customTpl'] ?? '');
        if (false !== stripos($klassen, 'gedicht')) {
            return $wert;
        }

        $neu = Leerzeichen::bereinige($wert);

        // Hinweis nur beim eigentlichen „Papier-Fehler“ (mehrere Leerzeichen, leere Zeilen). Einzelne &nbsp; setzt der Editor
        // oft selbst (Leerzeichen am Zeilenende) – die werden still entfernt, sonst käme der Hinweis bei fast jedem Speichern.
        $vorher = Leerzeichen::zaehle($wert);
        if ($neu !== $wert && ($vorher['laeufe'] > 0 || $vorher['leere_absaetze'] > 0)) {
            Message::addInfo(self::HINWEIS);
        }

        return $neu;
    }
}
