<?php

declare(strict_types=1);

namespace App;

/**
 * Leerzeichen-Altlasten aus Editor-Texten entfernen („Das Web ist nicht aus Papier“).
 *
 * Abstände, Einrückungen und „Spalten“ aus mehreren Leerzeichen (im Editor: &nbsp;) und leere Absätze als Abstandshalter
 * stammen aus der Schreibmaschinen-/Word-Gewohnheit. Im Web bricht der Text je nach Bildschirmbreite anders um:
 * Die Abstände landen mitten in der Zeile, „Spalten“ zerfallen auf dem Handy.
 *
 * Regeln:
 *  - unsichtbare Word-Kommentare (<!-- [if gte mso 9]>…<![endif]-->, <!--StartFragment-->) → entfernt, andere Kommentare bleiben
 *  - leere Absätze (<p>&nbsp;</p>, auch mit <br> oder leerer Formatierung wie <p><strong>&nbsp;</strong></p>) → entfernt
 *  - Leerzeichen/&nbsp; am Anfang oder Ende eines Absatzes, Listenpunkts, einer Zelle oder Zeile (<br>) → entfernt
 *  - mehrere lange Läufe (≥ 4 Zeichen) in einem Absatz = mit Leerzeichen gebaute Spalten → Zeilenumbrüche (Liste untereinander)
 *  - sonst jede Folge aus ≥ 2 Leerzeichen, in der ein &nbsp; steckt → ein normales Leerzeichen
 *  - einzelnes &nbsp; zwischen Wörtern → normales Leerzeichen; es bleibt nur nach einer Zahl („1.&nbsp;Vorstand“, „5&nbsp;km“),
 *    nach kurzen Abkürzungen („Nr.&nbsp;300“, „z.&nbsp;B.“) und nach „§“
 *  - unangetastet bleiben Attribute (Dateinamen in Links, Alt-Texte), <pre> und leere Absätze mit id (Sprungziele)
 *
 * Genutzt von App\EventListener\LeerzeichenListener (beim Speichern im Backend) und var/deploy/leerzeichen_bereinigen.php
 * (einmalige Bereinigung). Ohne Abhängigkeiten, damit das Skript die Datei direkt einbinden kann.
 */
final class Leerzeichen
{
    private const NB = '(?:&nbsp;|&#160;|\x{00A0})';
    private const WS = '(?:&nbsp;|&#160;|\x{00A0}| |\t)';
    private const BLOCK = '(?:p|li|td|th|h[1-6]|div|blockquote|figcaption)';
    private const INLINE_AUF = '(?:<(?:span|strong|em|b|i)(?:\s[^>]*)?>)*';
    private const INLINE_ZU = '(?:</(?:span|strong|em|b|i)>)*';

    /** Reste beim Einfügen aus Word: bedingte Kommentare und Einfügemarken. Für Besucher unsichtbar, oft mehrere hundert Zeilen lang. */
    private const WORD_KOMMENTAR = '~<!--\s*(?:\[if\s.*?|(?:Start|End)Fragment\s*)-->~is';

    /** Vor ein Muster gesetzt: überspringt <pre>-Blöcke und das Innere von Tags, damit Attribute unverändert bleiben. */
    private const SCHUTZ = '(?:<pre\b.*?</pre>|</?[a-z](?:[^"\'>]|"[^"]*"|\'[^\']*\')*+>)(*SKIP)(*FAIL)|';

    /**
     * Leerer Absatz (zweimal Return): <p>&nbsp;</p>, <p><br></p>, auch mit Attributen und mit leerer Formatierung darin,
     * z. B. <p><strong>&nbsp;</strong></p> (nach fettem Text zweimal Return). Ohne Abschluss-Delimiter, Modifikatoren hängt der Aufrufer an.
     */
    private const LEERER_ABSATZ = '~<p(?![^>]*\sid=)(?:\s[^>]*)?>(?:'.self::WS.'|<br\s*/?>|\s|</?(?:span|strong|em|b|i|u)(?:\s[^>]*)?>)*</p>';

    public static function bereinige(string $html): string
    {
        // Ungültiges UTF-8 (Altbestand): die Muster würden null liefern, dann lieber gar nichts ändern
        if (!preg_match('~~u', $html)) {
            return $html;
        }

        $nb = self::NB;
        $ws = self::WS;
        $schutz = self::SCHUTZ;
        $block = self::BLOCK;

        // Zuerst, damit ein Absatz, der nur Word-Kommentare enthielt, danach als leer erkannt wird
        $html = preg_replace(self::WORD_KOMMENTAR, '', $html);

        $html = preg_replace(self::LEERER_ABSATZ.'\s*~iu', '', $html);

        $html = preg_replace('~(<'.$block.'(?:\s[^>]*)?>'.self::INLINE_AUF.'|<br\s*/?>\s*'.self::INLINE_AUF.')'.$ws.'*'.$nb.$ws.'*~iu', '$1', $html);
        $html = preg_replace('~'.$ws.'*'.$nb.$ws.'*('.self::INLINE_ZU.'(?:</'.$block.'>|<br\s*/?>))~iu', '$1', $html);

        $lang = '~'.$schutz.$ws.'{4,}~isu';
        $mitNb = static fn (string $lauf): bool => (bool) preg_match('~'.$nb.'~u', $lauf);
        $html = preg_replace_callback('~(<'.$block.'(?:\s[^>]*)?>)(.*?)(</'.$block.'>)~isu', static function (array $m) use ($lang, $mitNb): string {
            $laeufe = preg_match_all($lang, $m[2], $treffer) ? count(array_filter($treffer[0], $mitNb)) : 0;
            $innen = $laeufe >= 2 ? preg_replace_callback($lang, static fn (array $l): string => $mitNb($l[0]) ? "<br>\n" : $l[0], $m[2]) : $m[2];

            return $m[1].$innen.$m[3];
        }, $html);

        $html = preg_replace_callback('~'.$schutz.$ws.'{2,}~isu', static fn (array $m): string => $mitNb($m[0]) ? ' ' : $m[0], $html);

        // Einzelnes &nbsp; zwischen Wörtern → normales Leerzeichen (sonst bricht der Text dort auf dem Handy nicht um).
        // Bleibt nur, wo es typografisch Sinn hat: nach einer Zahl („1.&nbsp;Vorstand“, „5&nbsp;km“),
        // nach kurzen Abkürzungen bis 3 Buchstaben („Nr.&nbsp;300“, „z.&nbsp;B.“, „St.&nbsp;Georg“) und nach „§“.
        return preg_replace('~'.$schutz.'(?<!\d)(?<!\d\.)(?<!§)(?<!\b\p{L}\.)(?<!\b\p{L}{2}\.)(?<!\b\p{L}{3}\.)'.$nb.'~isu', ' ', $html);
    }

    /** @return array{nbsp_gesamt: int, laeufe: int, leere_absaetze: int, word_kommentare: int} */
    public static function zaehle(string $html): array
    {
        // Leere Absätze am Original zählen: Ein Absatz nur mit Word-Kommentar ist keine leere Zeile der Redaktion (kein Hinweis)
        $leere = (int) preg_match_all(self::LEERER_ABSATZ.'~iu', $html);
        $html = preg_replace(self::WORD_KOMMENTAR, '', $html, -1, $word);

        $laeufe = preg_match_all('~'.self::SCHUTZ.self::WS.'{2,}~isu', $html, $mm)
            ? count(array_filter($mm[0], static fn (string $l): bool => (bool) preg_match('~'.self::NB.'~u', $l)))
            : 0;

        return [
            'nbsp_gesamt' => (int) preg_match_all('~'.self::SCHUTZ.self::NB.'~isu', $html),
            'laeufe' => $laeufe,
            'leere_absaetze' => $leere,
            'word_kommentare' => $word,
        ];
    }

    /** Muster für Fundstellen-Ausgaben im Skript */
    public static function lauf(): string
    {
        return self::WS.'{2,}';
    }

    public static function istNbsp(string $s): bool
    {
        return (bool) preg_match('~'.self::NB.'~u', $s);
    }
}
