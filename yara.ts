import type { YaraRule } from '../types'

export const YARA_RULES: Record<string, YaraRule> = {
  SUSP_PE_Header: {
    id: 'SUSP_PE_Header',
    severity: 'high',
    desc: 'Cabecera PE anómala: secciones empaquetadas, imports de inyección de procesos o ejecutable con extensión falsa. Típico de droppers y loaders.',
    snippet: `rule SUSP_PE_Header {
  meta: severity = "high"
  strings:
    $mz  = { 4D 5A }
    $inj1 = "WriteProcessMemory"
    $inj2 = "VirtualAlloc"
  condition:
    $mz at 0 and 1 of ($inj*)
}`,
  },
  Ransomware_Behavior: {
    id: 'Ransomware_Behavior',
    severity: 'critical',
    desc: 'Cadenas asociadas a comportamiento de ransomware: borrado de shadow copies, deshabilitar recuperación de arranque, extensiones de cifrado y notas de rescate.',
    snippet: `rule Ransomware_Behavior {
  meta: severity = "critical"
  strings:
    $s1 = "vssadmin delete shadows" nocase
    $s2 = "recoveryenabled no" nocase
    $s3 = ".encrypted"
  condition:
    any of them
}`,
  },
  PowerShell_Obfuscated: {
    id: 'PowerShell_Obfuscated',
    severity: 'high',
    desc: 'PowerShell ofuscado: comandos codificados en Base64 (-enc), concatenación de [char], IEX / Invoke-Expression y ventana oculta. Usado para ejecución fileless.',
    snippet: `rule PowerShell_Obfuscated {
  meta: severity = "high"
  strings:
    $enc = /-enc(odedcommand)?\\s+[A-Za-z0-9+\\/=]{20,}/ nocase
    $b64 = "FromBase64String" nocase
    $iex = "Invoke-Expression" nocase
  condition:
    any of them
}`,
  },
  Suspicious_Script_Dropper: {
    id: 'Suspicious_Script_Dropper',
    severity: 'high',
    desc: 'Script que descarga y ejecuta cargas externas (DownloadString, certutil -urlcache, bitsadmin, WScript.Shell, mshta).',
    snippet: `rule Suspicious_Script_Dropper {
  meta: severity = "high"
  strings:
    $d1 = "DownloadString" nocase
    $d2 = "certutil -urlcache" nocase
    $d3 = "WScript.Shell" nocase
  condition:
    any of them
}`,
  },
  Office_Macro_AutoOpen: {
    id: 'Office_Macro_AutoOpen',
    severity: 'high',
    desc: 'Macro VBA con auto-ejecución (AutoOpen / Document_Open / Workbook_Open) que invoca Shell o CreateObject. Vector clásico de phishing con adjuntos.',
    snippet: `rule Office_Macro_AutoOpen {
  meta: severity = "high"
  strings:
    $a = /(Auto_?Open|Document_Open|Workbook_Open)/
    $b = /(Shell|CreateObject|URLDownloadToFile)/ nocase
  condition:
    $a and $b
}`,
  },
  PDF_Embedded_JS: {
    id: 'PDF_Embedded_JS',
    severity: 'medium',
    desc: 'PDF con JavaScript embebido y acción automática (OpenAction / Launch). Puede explotar el lector o lanzar descargas.',
    snippet: `rule PDF_Embedded_JS {
  meta: severity = "medium"
  strings:
    $js = /\\/(JavaScript|JS)/
    $oa = /\\/(OpenAction|AA|Launch)/
  condition:
    uint32(0) == 0x46445025 and $js and $oa
}`,
  },
  Packed_UPX_Section: {
    id: 'Packed_UPX_Section',
    severity: 'medium',
    desc: 'Secciones UPX0/UPX1 detectadas: binario empaquetado, técnica habitual para evadir firmas estáticas.',
    snippet: `rule Packed_UPX_Section {
  meta: severity = "medium"
  strings:
    $u0 = "UPX0"
    $u1 = "UPX1"
    $u2 = "UPX!"
  condition:
    2 of them
}`,
  },
  EICAR_Test_File: {
    id: 'EICAR_Test_File',
    severity: 'medium',
    desc: 'Archivo de prueba estándar EICAR. Inofensivo: lo detectan todos los antivirus por convención para validar que el motor funciona.',
    snippet: `rule EICAR_Test_File {
  meta: severity = "medium"
  strings:
    $e = "EICAR-STANDARD-ANTIVIRUS-TEST-FILE!"
  condition:
    $e
}`,
  },
}
