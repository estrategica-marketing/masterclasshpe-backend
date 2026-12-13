import nodemailer from "nodemailer";

let transporter = null;
// En tests se guardan los correos en memoria para leer los links de activación/recuperación.
export const bandejaTest = [];

const getTransporter = () => {
   if (!process.env.SMTP_HOST) return null;
   transporter ??= nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
   });
   return transporter;
};

// Nunca lanza: un correo que falla se loguea y no revierte la operación que lo originó.
export const enviarCorreo = async ({ to, subject, html, text }) => {
   if (process.env.NODE_ENV === "test") {
      bandejaTest.push({ to, subject, html, text });
      return;
   }
   const t = getTransporter();
   if (!t) {
      console.log("\x1b[33m", `[correo sin SMTP] Para: ${to} | ${subject}\n${text}`, "\x1b[0m");
      return;
   }
   try {
      await t.sendMail({ from: process.env.MAIL_FROM, replyTo: process.env.MAIL_REPLY_TO || undefined, to, subject, html, text });
   } catch (err) {
      console.error("\x1b[31m", "Error enviando correo a", to, err.message, "\x1b[0m");
   }
};

const COPY = {
   ACTIVACION: {
      es: {
         subject: "Activa tu cuenta – MasterClass HPE",
         titulo: "Tu registro fue recibido",
         cuerpo: "Para activar tu cuenta y crear tu contraseña, usa el siguiente enlace. Vence en 48 horas.",
         boton: "Crear contraseña",
      },
      en: {
         subject: "Activate your account – MasterClass HPE",
         titulo: "Your registration was received",
         cuerpo: "To activate your account and create your password, use the link below. It expires in 48 hours.",
         boton: "Create password",
      },
   },
   RECUPERACION: {
      es: {
         subject: "Recupera tu contraseña – MasterClass HPE",
         titulo: "Solicitud de nueva contraseña",
         cuerpo: "Usa el siguiente enlace para crear una nueva contraseña. Vence en 1 hora. Si no lo solicitaste, ignora este correo.",
         boton: "Cambiar contraseña",
      },
      en: {
         subject: "Reset your password – MasterClass HPE",
         titulo: "New password request",
         cuerpo: "Use the link below to create a new password. It expires in 1 hour. If you didn't request it, ignore this email.",
         boton: "Change password",
      },
   },
};

const BIENVENIDA = {
   es: {
      subject: "Bienvenido a la MasterClass HPE",
      titulo: "Tu cuenta está activa",
      saludo: "te damos la bienvenida a la MasterClass HPE.",
      cuerpo: "Tu cuenta quedó activada y tu registro está confirmado. Ya puedes iniciar sesión con tu correo y la contraseña que creaste.",
      boton: "Iniciar sesión",
   },
   en: {
      subject: "Welcome to the HPE MasterClass",
      titulo: "Your account is active",
      saludo: "welcome to the HPE MasterClass.",
      cuerpo: "Your account has been activated and your registration is confirmed. You can now sign in with your email and the password you created.",
      boton: "Sign in",
   },
};

const CUENTA_EXISTENTE = {
   es: {
      subject: "Ya tienes una cuenta – MasterClass HPE",
      titulo: "Ya tienes una cuenta",
      cuerpo: "Recibimos un registro con este correo, pero ya cuenta con acceso a la MasterClass HPE. No necesitas registrarte de nuevo: inicia sesión con tu contraseña. Si no la recuerdas, puedes recuperarla desde la misma página.",
      nota: "Si no fuiste tú, ignora este correo. Tu cuenta no tuvo cambios.",
      boton: "Iniciar sesión",
   },
   en: {
      subject: "You already have an account – HPE MasterClass",
      titulo: "You already have an account",
      cuerpo: "We received a registration with this email, but it already has access to the HPE MasterClass. You don't need to register again: sign in with your password. If you don't remember it, you can reset it from the same page.",
      nota: "If this wasn't you, ignore this email. Your account was not changed.",
      boton: "Sign in",
   },
};

// Texto entregado por el cliente (2026-12-11). Invita a responder: MAIL_FROM o MAIL_REPLY_TO debe ser un buzón atendido.
const CONFIRMACION = {
   es: {
      subject: "¡Gracias por registrarte a nuestra Master Class!",
      titulo: "¡Gracias por tu registro!",
      parrafos: [
         "Nos da mucho gusto que formes parte de esta Master Class. Tu registro ha quedado confirmado.",
         "En los próximos días recibirás más información sobre la sesión, incluyendo los detalles de acceso y cualquier indicación importante para que puedas aprovechar al máximo esta experiencia.",
         "Si tienes alguna duda o necesitas ayuda, puedes escribirnos a este mismo correo. Con gusto te atenderemos.",
         "¡Nos vemos pronto!",
      ],
      firma: "El equipo de HPE",
   },
   en: {
      subject: "Thank you for registering for our Master Class!",
      titulo: "Thank you for registering!",
      parrafos: [
         "We are delighted to have you in this Master Class. Your registration is confirmed.",
         "In the coming days you will receive more information about the session, including access details and any important instructions so you can make the most of this experience.",
         "If you have any questions or need help, just reply to this email. We will be happy to assist you.",
         "See you soon!",
      ],
      firma: "The HPE team",
   },
};

// Mismo formato que la confirmación, para quien repite el registro sin haber activado su cuenta.
const YA_REGISTRADO = {
   es: {
      subject: "Ya estabas registrado – Master Class HPE",
      titulo: "Ya estabas registrado",
      parrafos: [
         "Recibimos de nuevo un registro con este correo. Tu lugar en la Master Class sigue confirmado y tus datos no cambiaron.",
         "Si necesitas corregir algún dato, responde a este correo. Con gusto te atenderemos.",
         "¡Nos vemos pronto!",
      ],
      firma: "El equipo de HPE",
   },
   en: {
      subject: "You were already registered – HPE Master Class",
      titulo: "You were already registered",
      parrafos: [
         "We received another registration with this email. Your place in the Master Class is still confirmed and your details were not changed.",
         "If you need to correct any details, just reply to this email. We will be happy to assist you.",
         "See you soon!",
      ],
      firma: "The HPE team",
   },
};

const escapar = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const correoToken = ({ tipo, idioma = "es", nombre, token }) => {
   const c = COPY[tipo][idioma === "en" ? "en" : "es"];
   const url = `${process.env.FRONTEND_URL}/${idioma === "en" ? "en" : "es"}/restablecer?token=${encodeURIComponent(token)}`;
   const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#292d3a">
      <div style="height:6px;background:#01a982"></div>
      <h2 style="margin:24px 0 8px">${c.titulo}</h2>
      <p>${nombre ? `${escapar(nombre)}, ` : ""}${c.cuerpo}</p>
      <p style="margin:28px 0"><a href="${url}" style="background:#01a982;color:#fff;padding:12px 22px;border-radius:24px;text-decoration:none;font-weight:bold">${c.boton}</a></p>
      <p style="font-size:12px;color:#666">${url}</p></div>`;
   return { subject: c.subject, html, text: `${c.titulo}\n${c.cuerpo}\n${url}`, url };
};

// Se envía una sola vez, cuando el participante activa su cuenta (crea su contraseña).
export const correoBienvenida = ({ idioma = "es", nombre }) => {
   const lang = idioma === "en" ? "en" : "es";
   const c = BIENVENIDA[lang];
   const url = `${process.env.FRONTEND_URL}/${lang}/login`;
   const saludo = nombre ? `${nombre}, ${c.saludo}` : c.saludo.charAt(0).toUpperCase() + c.saludo.slice(1);
   const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#292d3a">
      <div style="height:6px;background:#01a982"></div>
      <h2 style="margin:24px 0 8px">${c.titulo}</h2>
      <p>${escapar(saludo)}</p>
      <p>${c.cuerpo}</p>
      <p style="margin:28px 0"><a href="${url}" style="background:#01a982;color:#fff;padding:12px 22px;border-radius:24px;text-decoration:none;font-weight:bold">${c.boton}</a></p>
      <p style="font-size:12px;color:#666">${url}</p></div>`;
   return { subject: c.subject, html, text: `${c.titulo}\n${saludo}\n${c.cuerpo}\n${url}`, url };
};

// Se envía si alguien se registra con el correo de una cuenta ya activada. La pantalla responde igual que siempre.
export const correoCuentaExistente = ({ idioma = "es" } = {}) => {
   const lang = idioma === "en" ? "en" : "es";
   const c = CUENTA_EXISTENTE[lang];
   const url = `${process.env.FRONTEND_URL}/${lang}/login`;
   const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#292d3a">
      <div style="height:6px;background:#01a982"></div>
      <h2 style="margin:24px 0 8px">${c.titulo}</h2>
      <p>${c.cuerpo}</p>
      <p style="margin:28px 0"><a href="${url}" style="background:#01a982;color:#fff;padding:12px 22px;border-radius:24px;text-decoration:none;font-weight:bold">${c.boton}</a></p>
      <p style="font-size:12px;color:#666">${url}</p>
      <p style="font-size:12px;color:#666">${c.nota}</p></div>`;
   return { subject: c.subject, html, text: `${c.titulo}\n${c.cuerpo}\n${url}\n${c.nota}`, url };
};

// Se envía al registrarse. Sin enlaces: en esta fase el participante no crea contraseña ni inicia sesión.
const correoSinEnlaces = (copy, idioma) => {
   const c = copy[idioma === "en" ? "en" : "es"];
   const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#292d3a;line-height:1.5">
      <div style="height:6px;background:#01a982"></div>
      <h2 style="margin:24px 0 8px">${c.titulo}</h2>
      ${c.parrafos.map((p) => `<p>${p}</p>`).join("\n      ")}
      <p style="font-weight:bold">${c.firma}</p></div>`;
   return { subject: c.subject, html, text: [c.titulo, ...c.parrafos, c.firma].join("\n\n") };
};

export const correoConfirmacion = ({ idioma = "es" } = {}) => correoSinEnlaces(CONFIRMACION, idioma);
export const correoYaRegistrado = ({ idioma = "es" } = {}) => correoSinEnlaces(YA_REGISTRADO, idioma);
