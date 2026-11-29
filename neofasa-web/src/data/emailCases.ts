import type { EmailFields } from '../lib/phishing'

export interface EmailCase {
  id: string
  title: string
  tag: string
  fields: EmailFields
}

export const EMAIL_CASES: EmailCase[] = [
  {
    id: 'ceo',
    title: 'CEO Fraud / Spearphishing',
    tag: 'BEC',
    fields: {
      subject: 'Transferencia urgente - confidencial',
      from: '"Carlos Mendoza (CEO)" <c.mendoza@acmecorp.pe>',
      returnPath: '<srv882@vps-hosting.xyz>',
      receivedIp: '198.51.100.77',
      replyTo: 'carlos.mendoza.ceo@gmail.com',
      authResults: 'spf=fail; dkim=none; dmarc=fail',
      body: `Hola,

Soy el CEO y necesito que realices una transferencia urgente de USD 48,500 a la cuenta bancaria que te indico abajo. Es para cerrar una adquisición confidencial y no lo comentes con nadie del equipo.

Estoy en reunión y no puedo atender llamadas, así que responde inmediatamente a este correo con la confirmación de la operación.

Número de cuenta: 0011-0234-5589-1120
Banco: First Offshore Ltd. (SWIFT FOLBPAXX)

Gracias,
Carlos`,
    },
  },
  {
    id: 'ms365',
    title: 'Falso Reset de Contraseña Microsoft 365',
    tag: 'CRED-HARVEST',
    fields: {
      subject: 'Acción requerida: su contraseña de Microsoft 365 expira hoy',
      from: '"Microsoft 365 Security" <no-reply@micr0soft-security-verify.com>',
      returnPath: '<no-reply@micr0soft-security-verify.com>',
      receivedIp: '203.0.113.15',
      replyTo: '',
      authResults: 'spf=pass; dkim=none; dmarc=none',
      body: `Estimado usuario,

Su contraseña de Microsoft 365 expira en las próximas 2 horas. Para evitar que su cuenta sea suspendida debe verificar su cuenta e iniciar sesión de inmediato:

https://micr0soft-security-verify.com/auth/reset?token=a91f3c

Si no completa la verificación, perderá el acceso a su correo y archivos.

Equipo de seguridad de Microsoft 365
Política de privacidad: https://privacy.microsoft.com`,
    },
  },
  {
    id: 'it-alert',
    title: 'Alerta Crítica de TI (acortador + dominio nuevo)',
    tag: 'MALWARE-LURE',
    fields: {
      subject: 'ALERTA CRÍTICA: actualización de VPN obligatoria',
      from: '"Soporte TI" <it-alert@helpdesk-corp-notice.top>',
      returnPath: '<it-alert@helpdesk-corp-notice.top>',
      receivedIp: '203.0.113.9',
      replyTo: 'it-alert@helpdesk-corp-notice.top',
      authResults: 'spf=fail; dkim=fail; dmarc=none',
      body: `Departamento de TI - Acción requerida

Se detectó actividad anómala en su equipo. Su acceso será suspendido en las próximas 3 horas si no instala la actualización de VPN.

Descargue el instalador aquí: https://bit.ly/3VpnUpd8
O ingrese al portal corporativo: https://corp-vpn-update.top/portal/login

Último aviso. No responda a este mensaje.`,
    },
  },
  {
    id: 'github',
    title: 'Correo Legítimo de GitHub',
    tag: 'LEGIT',
    fields: {
      subject: '[GitHub] Se agregó una nueva clave SSH a tu cuenta',
      from: 'GitHub <noreply@github.com>',
      returnPath: '<noreply@github.com>',
      receivedIp: '192.30.252.201',
      replyTo: '',
      authResults: 'spf=pass; dkim=pass; dmarc=pass',
      body: `Hola,

Se agregó una nueva clave SSH pública a tu cuenta de GitHub.

Si fuiste tú, no necesitas hacer nada. Puedes revisar tus claves en cualquier momento:
https://github.com/settings/keys

Documentación sobre claves SSH: https://docs.github.com/authentication

Gracias,
El equipo de GitHub`,
    },
  },
]
