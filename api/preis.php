<?php
/*
 * 3D-Druck-Kalkulator → Homepage: Preisrechner (unverbindlicher Richtpreis aus einer STL-Datei)
 * Version 2.1 (App 1.3.81): Stützen aus der Form (stuetzen_mm3 aus stlSchichten) statt pauschalem Zuschlag.
 * Version 2.0 (App 1.3.78): Rechnung Schicht für Schicht (Umriss und Querschnitt je Schicht aus der STL), Faktoren aus dem Abgleich mit dem Slicer
 *
 * Hochladen nach:  /api/preis.php   (nutzt /api/kalk-config.php wie filament-bestand.php)
 *
 * POST  (von der App, mit Header X-Kalk-Key)
 *   JSON {"typ":"preisrechner","version":1,…}   → speichert die Rechengrundlagen
 *   ?test=1                                     → prüft nur den Schlüssel
 * GET   (öffentlich, für die Seite)
 *   ?optionen   → Materialnamen und Auswahl (Wände, Boden, Decke, Füllung) – ohne Preise, ohne Sätze
 * POST  (öffentlich, für die Seite)
 *   ?rechnen    JSON {material, waende, boden, decke, fuellung (id der Stufe), menge,
 *                     schichthoehe, L: [Umriss je Schicht in mm], A: [Querschnitt je Schicht in mm²], stuetzen_mm3}   (aus stlSchichten())
 *               → {"ok":true,"preis_stueck":…,"preis_gesamt":…}   (nur der Preis, nichts anderes)
 *
 * Gespeichert wird /api/daten/preisrechner.json (Ordner per .htaccess gesperrt).
 * Kostensätze, Einkaufspreise und Rechenwerte werden nie ausgeliefert.
 */
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, max-age=0');

function out(array $a, int $code = 200): void { http_response_code($code); echo json_encode($a, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function num($v, float $d = 0.0): float { if (is_int($v) || is_float($v)) return is_finite((float)$v) ? (float)$v : $d; $v = str_replace(',', '.', (string)$v); return is_numeric($v) ? (float)$v : $d; }

$CFG = __DIR__ . '/kalk-config.php';
if (!is_file($CFG)) out(['ok' => false, 'error' => 'kalk-config.php fehlt auf dem Server'], 500);
require $CFG; // KALK_KEY_HASHES

$DATA = __DIR__ . '/daten';
$FILE = $DATA . '/preisrechner.json';
$load = function () use ($FILE): ?array { if (!is_file($FILE)) return null; $d = json_decode((string)file_get_contents($FILE), true); return is_array($d) ? $d : null; };

/* ---------- öffentlich: Auswahl ---------- */
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  if (!isset($_GET['optionen'])) out(['ok' => false, 'error' => 'nichts angefragt'], 400);
  $d = $load(); if (!$d) out(['ok' => false, 'error' => 'Der Preisrechner ist noch nicht eingerichtet.'], 503);
  $M = []; foreach (($d['materialien'] ?? []) as $m) $M[] = ['id' => (string)($m['id'] ?? ''), 'name' => (string)($m['name'] ?? '')];
  $a = $d['auswahl'] ?? [];
  out(['ok' => true, 'stand' => (string)($d['stand'] ?? ''), 'materialien' => $M,
    'waende' => $a['waende'] ?? null, 'boden' => $a['boden'] ?? null, 'decke' => $a['decke'] ?? null,
    'fuellung' => ['stufen' => array_map(fn($f) => ['id' => (string)($f['id'] ?? ''), 'name' => (string)($f['name'] ?? ''), 'text' => (string)($f['text'] ?? '')], (array)($a['fuellung']['stufen'] ?? [])), 'std' => (string)($a['fuellung']['std'] ?? '')],
    'menge_max' => 1000, 'schichthoehe' => num($d['rechen']['lh'] ?? 0.2), 'stuetzwinkel' => num($d['rechen']['winkel'] ?? 30)]);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(['ok' => false, 'error' => 'nur GET oder POST'], 405);

/* ---------- öffentlich: Preis rechnen ---------- */
if (isset($_GET['rechnen'])) {
  // einfache Bremse: höchstens 120 Anfragen je Stunde und Adresse
  $RL = $DATA . '/rl'; if (!is_dir($RL)) @mkdir($RL, 0750, true);
  $rf = $RL . '/' . hash('sha256', (string)($_SERVER['REMOTE_ADDR'] ?? '')); $now = time(); $T = [];
  if (is_file($rf)) foreach (explode("\n", (string)file_get_contents($rf)) as $t) if ((int)$t > $now - 3600) $T[] = (int)$t;
  if (count($T) >= 120) out(['ok' => false, 'error' => 'Zu viele Anfragen – bitte später noch einmal versuchen.'], 429);
  $T[] = $now; @file_put_contents($rf, implode("\n", $T), LOCK_EX);

  $d = $load(); if (!$d) out(['ok' => false, 'error' => 'Der Preisrechner ist noch nicht eingerichtet.'], 503);
  $in = json_decode((string)file_get_contents('php://input', false, null, 0, 600000), true);
  if (!is_array($in)) out(['ok' => false, 'error' => 'Ungültige Anfrage.'], 400);
  $r = preis($d, $in);
  if (isset($r['error'])) out(['ok' => false, 'error' => $r['error']], 400);
  out(['ok' => true, 'preis_stueck' => $r['stk'], 'preis_gesamt' => $r['ges']]);
}

/* ---------- App: Schlüssel prüfen, Grundlagen speichern ---------- */
$key = (string)($_SERVER['HTTP_X_KALK_KEY'] ?? '');
$h = hash('sha256', $key); $okKey = false;
foreach ((array)KALK_KEY_HASHES as $x) { if (is_string($x) && strlen($x) === 64 && hash_equals(strtolower($x), $h)) { $okKey = true; break; } }
if ($key === '' || !$okKey) { usleep(400000); out(['ok' => false, 'error' => 'Schlüssel passt nicht – Prüfsumme dieses PCs in kalk-config.php eintragen'], 403); }
if (isset($_GET['test'])) out(['ok' => true, 'info' => 'Verbindung und Schlüssel in Ordnung']);

if (!is_dir($DATA)) @mkdir($DATA, 0750, true);
if (!is_file($DATA . '/.htaccess')) @file_put_contents($DATA . '/.htaccess', "Require all denied\nDeny from all\n");
$raw = file_get_contents('php://input', false, null, 0, 200001);
if ($raw === false || strlen($raw) > 200000) out(['ok' => false, 'error' => 'Daten fehlen oder sind zu groß'], 400);
$d = json_decode($raw, true);
if (!is_array($d) || ($d['typ'] ?? '') !== 'preisrechner' || empty($d['materialien']) || empty($d['saetze'])) out(['ok' => false, 'error' => 'Ungültige Daten'], 400);
$lh0 = num($d['rechen']['lh'] ?? 0.2); $nt = max(1, (int)round(10 / $lh0));
$test = preis($d, ['material' => $d['materialien'][0]['id'] ?? '', 'menge' => 1, 'schichthoehe' => $lh0, 'L' => array_fill(0, $nt, 40), 'A' => array_fill(0, $nt, 100)]);
if (isset($test['error'])) out(['ok' => false, 'error' => 'Probe-Rechnung fehlgeschlagen: ' . $test['error']], 400);
if (@file_put_contents($FILE, json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX) === false) out(['ok' => false, 'error' => 'Konnte nicht gespeichert werden'], 500);
out(['ok' => true, 'info' => count($d['materialien']) . ' Materialien gespeichert']);

/* ---------- Rechnung – gleich wie in der App (preisrechner in preload.js, hpCalc) ---------- */
function opt(array $o, $v, string $k): ?int {
  $x = $o[$k] ?? null; if (!is_array($x)) return null; $mn = (int)($x['min'] ?? 0); $mx = (int)($x['max'] ?? 0); $sd = (int)($x['std'] ?? $mn);
  if ($v === null || $v === '') return $sd; $n = (int)round(num($v, -1)); return ($n >= $mn && $n <= $mx) ? $n : null;
}
/* Roh-Rechnung je Schicht – Spiegel von hpRoh() in der App: Wände, volle Flächen (unten/oben und an Absätzen), Füllung; Zeit aus Weglängen */
function schichten(array $L, array $A, int $w, int $bo, int $de, float $pct, float $lw, float $lh, float $vW, float $vS, float $vI, float $tL): array {
  $n = count($L); $vol = 0.0; $s = 0.0;
  for ($i = 0; $i < $n; $i++) {
    $wa = min($A[$i], $L[$i] * $w * $lw); $inn = $A[$i] - $wa; $up = INF; $dn = INF;
    for ($j = 1; $j <= $de; $j++) $up = min($up, $i + $j < $n ? $A[$i + $j] : 0.0);
    for ($j = 1; $j <= $bo; $j++) $dn = min($dn, $i - $j >= 0 ? $A[$i - $j] : 0.0);
    $sol = min($inn, max(0.0, $A[$i] - $up, $A[$i] - $dn)); $inf = ($inn - $sol) * $pct / 100;
    $vol += ($wa + $sol + $inf) * $lh; $s += $L[$i] * $w / $vW + $sol / $lw / $vS + $inf / $lw / $vI + $tL;
  }
  return ['mm3' => $vol, 's' => $s];
}
function preis(array $d, array $in): array {
  $M = null; foreach (($d['materialien'] ?? []) as $m) if ((string)($m['id'] ?? '') === (string)($in['material'] ?? '')) { $M = $m; break; }
  if (!$M) return ['error' => 'Bitte ein Material wählen.'];
  $a = $d['auswahl'] ?? [];
  $w = opt($a, $in['waende'] ?? null, 'waende'); $bo = opt($a, $in['boden'] ?? null, 'boden'); $de = opt($a, $in['decke'] ?? null, 'decke');
  if ($w === null || $bo === null || $de === null) return ['error' => 'Ungültige Angabe für Wände, Boden oder Decke.'];
  $fid = isset($in['fuellung']) && $in['fuellung'] !== '' ? (string)$in['fuellung'] : (string)($a['fuellung']['std'] ?? ''); $fu = null;
  foreach ((array)($a['fuellung']['stufen'] ?? []) as $f) if ((string)($f['id'] ?? '') === $fid) { $fu = num($f['pct'] ?? 0); break; }
  if ($fu === null || $fu < 0 || $fu > 100) return ['error' => 'Ungültige Füllung.'];
  $q = (int)round(num($in['menge'] ?? 1, 0)); if ($q < 1 || $q > 1000) return ['error' => 'Stückzahl 1 bis 1000.'];
  $R = $d['rechen'] ?? []; $lw = num($R['lw'] ?? 0.42); $lh = num($R['lh'] ?? 0.2); $sf = num($R['sf'] ?? 0); $sup = max(0.0, min(1e8, num($in['stuetzen_mm3'] ?? 0))) * $sf; /* Stützmaterial in mm³ */ $gf = num($R['gf'] ?? 1); $tf = num($R['tf'] ?? 1); $grund = num($R['grund'] ?? 0); $v = $R['v'] ?? [];
  $L = $in['L'] ?? null; $A = $in['A'] ?? null;
  if (!is_array($L) || !is_array($A) || count($L) !== count($A) || count($L) < 1 || count($L) > 5000 || abs(num($in['schichthoehe'] ?? 0) - $lh) > 1e-6) return ['error' => 'Die Datei konnte nicht ausgewertet werden.'];
  $L = array_map(fn($x) => max(0.0, num($x)), array_values($L)); $A = array_map(fn($x) => max(0.0, num($x)), array_values($A));
  if (max($A) <= 0 || max($A) > 250000) return ['error' => 'Die Datei konnte nicht ausgewertet werden.'];
  $raw = schichten($L, $A, $w, $bo, $de, $fu, $lw, $lh, num($v['vW'] ?? 80), num($v['vS'] ?? 120), num($v['vI'] ?? 200), num($v['tL'] ?? 1.5));
  $g = $raw['mm3'] / 1000 * $gf * num($M['dichte'] ?? 1.24) + $sup / 1000 * num($M['dichte'] ?? 1.24);
  $h = (($raw['s'] + $sup / ($lw * $lh) / num($v['vI'] ?? 200)) * $tf + $grund * 60) / 3600; // Stunden je Stück (1 Teil je Platte)
  $S = $d['saetze']; $P = $d['start'] ?? []; $D = $d['drucker'] ?? []; $T = $d['trockner'] ?? [];
  $en = num($S['energy'] ?? 0); $wage = num($S['labor'] ?? 0);
  $mat = $g * $q / 1000 * num($M['preis_kg'] ?? 0);
  $str = num($D['kwh'] ?? 0) * $en * $h * $q;
  $dryH = num($P['dry'] ?? 0) * $q; $dry = $dryH * (num($T['kwh'] ?? 0) * $en + num($T['dep'] ?? 0));
  $abs = num($D['dep'] ?? 0) * $h * $q;
  $vor = (num($P['sl'] ?? 0) + num($P['mc'] ?? 0) + num($P['tr'] ?? 0)) / 60 * $wage * $q;
  $nach = (num($P['jr'] ?? 0) + num($P['sr'] ?? 0) + num($P['aw'] ?? 0)) / 60 * $wage * $q;
  $hk = $mat + $str + $dry + $abs + $vor + $nach;
  $failLab = (num($P['sl'] ?? 0) + num($P['tr'] ?? 0)) / 60 * $wage * $q + (num($P['jr'] ?? 0) + num($P['aw'] ?? 0)) / 60 * $wage * $q;
  $fail = ($mat + $str + $abs + $failLab) * num($P['fail'] ?? 0) / 100;
  $hkf = $hk + $fail; $sk = $hkf * (1 + num($S['vwgk'] ?? 0) / 100);
  $tax = num($S['tax'] ?? 0) / 100; $ziel = $sk * num($S['profit'] ?? 0) / 100; $vk = $sk + ($tax < 1 ? $ziel / (1 - $tax) : 0);
  $rd = num($d['preis']['runden'] ?? 0.5); if (!($rd > 0)) $rd = 0.01;
  $stk = ceil($vk / $q / $rd - 1e-9) * $rd; $ges = $stk * $q;
  $min = num($d['preis']['mindest'] ?? 0); if ($ges < $min) { $ges = $min; $stk = $ges / $q; }
  return ['stk' => round($stk, 2), 'ges' => round($ges, 2), 'g' => $g, 'h' => $h, 'vk' => $vk];
}
