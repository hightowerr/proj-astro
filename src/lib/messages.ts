import { createHash } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { buildManageUrl } from "@/lib/booking-url";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { redactManageTokens } from "@/lib/manage-tokens";
import { checkReminderAlreadySent } from "@/lib/queries/messages";
import {
  messageDedup,
  messageLog,
  messageTemplates,
  messageChannelEnum,
} from "@/lib/schema";
import { escapeHtml, htmlToText } from "@/lib/html";
import { sendTwilioSms } from "@/lib/twilio";

const BOOKING_TEMPLATE_KEY = "booking_confirmation";
const DEFAULT_TEMPLATE_VERSION = 2;
const DEFAULT_TEMPLATE_BODY =
  "Booked with {{shop_name}}: {{date}} at {{time}} ({{timezone}}). {{paid_line}}Policy: see booking link. {{manage_link}}Reply STOP to opt out.";
const REMINDER_TEMPLATE_KEY = "appointment_reminder_24h";
const DEFAULT_REMINDER_TEMPLATE_VERSION = 1;
const DEFAULT_REMINDER_TEMPLATE_BODY =
  "Reminder: Your appointment tomorrow at {{time}} at {{shop_name}}. {{manage_link}}Reply STOP to opt out.";
const DEFAULT_EMAIL_REMINDER_SUBJECT_TEMPLATE =
  "Reminder: Your appointment tomorrow at {{shopName}}";
const DEFAULT_EMAIL_REMINDER_BODY_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
  <body>
    <p>Hi {{customerName}},</p>
    <p>This is a reminder about your appointment tomorrow at {{shopName}}.</p>
    <p>Date: {{appointmentDate}}</p>
    <p>Time: {{appointmentTime}}</p>
    <p><a href="{{bookingUrl}}">Manage your booking</a></p>
  </body>
</html>
`.trim();

const hashBody = (body: string) =>
  createHash("sha256").update(body).digest("hex");

const formatCurrency = (amountCents: number, currency: string) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amountCents / 100);

type MessageChannel = (typeof messageChannelEnum.enumValues)[number];
type MessagePurpose = typeof messageLog.$inferInsert.purpose;
type MessageStatus = typeof messageLog.$inferInsert.status;

type TemplateSeed = {
  subjectTemplate?: string | null;
  bodyTemplate: string;
};

export const renderTemplate = (
  template: string,
  data: Record<string, string>,
  options?: {
    collapseWhitespace?: boolean;
    missingValue?: "" | "preserve";
  }
) => {
  const rendered = template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const value = data[key];
    if (value != null) {
      return value;
    }

    return options?.missingValue === "" ? "" : `{{${key}}}`;
  });

  return options?.collapseWhitespace
    ? rendered.replace(/\s+/g, " ").trim()
    : rendered;
};

export const getOrCreateTemplate = async (
  key: string,
  channel: MessageChannel,
  version: number,
  defaults?: TemplateSeed
) => {
  const existing = await db
    .select()
    .from(messageTemplates)
    .where(
      and(
        eq(messageTemplates.key, key),
        eq(messageTemplates.channel, channel),
        eq(messageTemplates.version, version)
      )
    )
    .limit(1);

  const existingTemplate = existing[0];
  if (existingTemplate) {
    return existingTemplate;
  }

  if (!defaults) {
    throw new Error(`Message template missing: ${key}/${channel}/v${version}`);
  }

  const [created] = await db
    .insert(messageTemplates)
    .values({
      key,
      version,
      channel,
      subjectTemplate: defaults.subjectTemplate ?? null,
      bodyTemplate: defaults.bodyTemplate,
    })
    .onConflictDoNothing()
    .returning();

  if (created) {
    return created;
  }

  const retry = await db
    .select()
    .from(messageTemplates)
    .where(
      and(
        eq(messageTemplates.key, key),
        eq(messageTemplates.channel, channel),
        eq(messageTemplates.version, version)
      )
    )
    .limit(1);

  const retryTemplate = retry[0];
  if (!retryTemplate) {
    throw new Error(`Message template missing: ${key}/${channel}/v${version}`);
  }

  return retryTemplate;
};

/**
 * Release a dedup key after a failed send so the next attempt can retry.
 * The key guards against duplicate *successful* sends, not against ever
 * retrying a failure (#92). The `failed` message_log row is kept for audit.
 */
export const releaseDedupKey = async (dedupKey: string) => {
  await db.delete(messageDedup).where(eq(messageDedup.dedupKey, dedupKey));
};

export const shouldSendMessage = async (
  _customerId: string,
  _purpose: MessagePurpose,
  _channel: MessageChannel,
  dedupKey: string
) => {
  const inserted = await db
    .insert(messageDedup)
    .values({ dedupKey })
    .onConflictDoNothing()
    .returning({ dedupKey: messageDedup.dedupKey });

  return inserted.length > 0;
};

export const logMessage = async (input: {
  shopId: string;
  appointmentId: string;
  customerId: string;
  purpose: MessagePurpose;
  channel: MessageChannel;
  recipient: string;
  provider: string;
  status: MessageStatus;
  renderedBody: string;
  templateId?: string | null;
  templateKey: string;
  templateVersion: number;
  externalMessageId?: string | null;
  retryCount?: number;
  errorCode?: string | null;
  errorMessage?: string | null;
  sentAt?: Date | null;
}) => {
  await db.insert(messageLog).values({
    shopId: input.shopId,
    appointmentId: input.appointmentId,
    customerId: input.customerId,
    channel: input.channel,
    purpose: input.purpose,
    toPhone: input.recipient,
    provider: input.provider,
    providerMessageId: input.externalMessageId ?? null,
    status: input.status,
    bodyHash: hashBody(input.renderedBody),
    templateId: input.templateId ?? null,
    templateKey: input.templateKey,
    templateVersion: input.templateVersion,
    // UC-9: the sent body carries the manage link, the stored copy does not.
    renderedBody: redactManageTokens(input.renderedBody),
    retryCount: input.retryCount ?? 0,
    errorCode: input.errorCode ?? null,
    errorMessage: input.errorMessage ?? null,
    sentAt: input.sentAt ?? null,
  });
};

const getLatestTemplate = async (
  key: string,
  channel: MessageChannel,
  defaults: TemplateSeed,
  version = DEFAULT_TEMPLATE_VERSION
) => {
  const existing = await db
    .select()
    .from(messageTemplates)
    .where(
      and(eq(messageTemplates.key, key), eq(messageTemplates.channel, channel))
    )
    .orderBy(desc(messageTemplates.version))
    .limit(1);

  const existingTemplate = existing[0];
  if (existingTemplate && existingTemplate.version >= version) {
    return existingTemplate;
  }

  return await getOrCreateTemplate(key, channel, version, defaults);
};

const ensureBookingTemplate = async () => {
  return await getLatestTemplate(
    BOOKING_TEMPLATE_KEY,
    "sms",
    { bodyTemplate: DEFAULT_TEMPLATE_BODY },
    DEFAULT_TEMPLATE_VERSION
  );
};

const ensureReminderTemplate = async () => {
  return await getLatestTemplate(
    REMINDER_TEMPLATE_KEY,
    "sms",
    { bodyTemplate: DEFAULT_REMINDER_TEMPLATE_BODY },
    DEFAULT_REMINDER_TEMPLATE_VERSION
  );
};

export const sendBookingConfirmationSMS = async (appointmentId: string) => {
  const appointment = await db.query.appointments.findFirst({
    where: (table, { eq }) => eq(table.id, appointmentId),
  });

  if (!appointment) return;

  const [customer, prefs, payment, shop, settings, eventType] =
    await Promise.all([
      db.query.customers.findFirst({
        where: (table, { eq }) => eq(table.id, appointment.customerId),
      }),
      db.query.customerContactPrefs.findFirst({
        where: (table, { eq }) =>
          eq(table.customerId, appointment.customerId),
      }),
      db.query.payments.findFirst({
        where: (table, { eq }) => eq(table.appointmentId, appointment.id),
      }),
      db.query.shops.findFirst({
        where: (table, { eq }) => eq(table.id, appointment.shopId),
      }),
      db.query.bookingSettings.findFirst({
        where: (table, { eq }) => eq(table.shopId, appointment.shopId),
      }),
      appointment.eventTypeId
        ? db.query.eventTypes.findFirst({
            where: (table, { eq }) =>
              eq(table.id, appointment.eventTypeId!),
            columns: { isVirtual: true, name: true },
          })
        : undefined,
    ]);

  if (!customer) return;

  // UC-9 BR-1: cancel lives on the manage page, and the booking page carries
  // no cancel control (#164). BR-9: build the link before the dedup key is
  // claimed, so a failure leaves no claim and the next attempt retries.
  const manageLink = `Manage: ${await buildManageUrl(appointment.id)} `;

  const dedupKey = `${BOOKING_TEMPLATE_KEY}:${appointment.id}`;
  const inserted = await db
    .insert(messageDedup)
    .values({ dedupKey })
    .onConflictDoNothing()
    .returning();

  if (inserted.length === 0) {
    return;
  }

  const timezone = settings?.timezone ?? "UTC";
  const dateFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    dateStyle: "medium",
  });
  const timeFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    timeStyle: "short",
  });

  const isVirtual = eventType?.isVirtual ?? false;

  let renderedBody: string;
  let templateId: string | null;
  let templateKey: string;
  let templateVersion: number;

  if (isVirtual) {
    const serviceName = eventType?.name ?? "your appointment";

    renderedBody = appointment.meetLink
      ? renderTemplate(
          "Booked: {{service_name}} on {{date}} at {{time}}. Video call: {{meet_link}} Reply STOP to opt out.",
          {
            service_name: serviceName,
            date: dateFormatter.format(appointment.startsAt),
            time: timeFormatter.format(appointment.startsAt),
            meet_link: appointment.meetLink,
          },
          { collapseWhitespace: true, missingValue: "" }
        )
      : renderTemplate(
          "Booked: {{service_name}} on {{date}} at {{time}}. Video call. {{manage_link}}Reply STOP to opt out.",
          {
            service_name: serviceName,
            date: dateFormatter.format(appointment.startsAt),
            time: timeFormatter.format(appointment.startsAt),
            manage_link: manageLink,
          },
          { collapseWhitespace: true, missingValue: "" }
        );

    templateId = null;
    templateKey = BOOKING_TEMPLATE_KEY;
    templateVersion = DEFAULT_TEMPLATE_VERSION;
  } else {
    const template = await ensureBookingTemplate();
    if (!template) {
      throw new Error("Failed to load or create message template");
    }

    const paidLine = payment
      ? `Paid ${formatCurrency(payment.amountCents, payment.currency)}. `
      : "";
    renderedBody = renderTemplate(
      template.bodyTemplate,
      {
        shop_name: shop?.name ?? "your shop",
        date: dateFormatter.format(appointment.startsAt),
        time: timeFormatter.format(appointment.startsAt),
        timezone,
        paid_line: paidLine,
        manage_link: manageLink,
      },
      { collapseWhitespace: true, missingValue: "" }
    );

    templateId = template.id;
    templateKey = template.key;
    templateVersion = template.version;
  }

  const bodyHash = hashBody(renderedBody);

  const baseLog = {
    shopId: appointment.shopId,
    appointmentId: appointment.id,
    customerId: appointment.customerId,
    channel: "sms" as const,
    purpose: "booking_confirmation" as const,
    toPhone: customer.phone,
    provider: "twilio",
    bodyHash,
    templateId,
    templateKey,
    templateVersion,
    // UC-9: the sent body carries the manage link, the stored copy does not.
    renderedBody: redactManageTokens(renderedBody),
    retryCount: 0,
  };

  if (!prefs?.smsOptIn) {
    console.warn("[booking-sms] consent_missing", {
      customerId: appointment.customerId,
      appointmentId: appointment.id,
      message: "Customer has not opted in to SMS. Set smsOptIn=true when creating bookings to enable SMS.",
    });

    await db.insert(messageLog).values({
      ...baseLog,
      status: "failed",
      errorCode: "consent_missing",
      errorMessage: "SMS opt-in not found",
    });
    return;
  }

  try {
    const { sid } = await sendTwilioSms({
      to: customer.phone,
      body: renderedBody,
    });

    await db.insert(messageLog).values({
      ...baseLog,
      status: "sent",
      providerMessageId: sid,
      sentAt: new Date(),
    });
  } catch (error) {
    const errorCode =
      error && typeof error === "object" && "code" in error
        ? String((error as { code?: string | number }).code)
        : undefined;

    await db.insert(messageLog).values({
      ...baseLog,
      status: "failed",
      retryCount: 1,
      errorCode,
      errorMessage: (error as Error).message ?? "SMS send failed",
    });
    await releaseDedupKey(dedupKey);
  }
};

export const sendBookingConfirmationEmail = async (
  appointmentId: string
) => {
  const appointment = await db.query.appointments.findFirst({
    where: (table, { eq }) => eq(table.id, appointmentId),
  });

  if (!appointment) return;

  const [customer, payment, settings, eventType] = await Promise.all([
    db.query.customers.findFirst({
      where: (table, { eq }) => eq(table.id, appointment.customerId),
    }),
    db.query.payments.findFirst({
      where: (table, { eq }) => eq(table.appointmentId, appointment.id),
    }),
    db.query.bookingSettings.findFirst({
      where: (table, { eq }) => eq(table.shopId, appointment.shopId),
    }),
    appointment.eventTypeId
      ? db.query.eventTypes.findFirst({
          where: (table, { eq }) =>
            eq(table.id, appointment.eventTypeId!),
          columns: { isVirtual: true, name: true, durationMinutes: true },
        })
      : undefined,
  ]);

  if (!customer) return;

  // UC-9 BR-1 and BR-9, as in the SMS sender above.
  const manageHref = await buildManageUrl(appointment.id);

  const dedupKey = `${BOOKING_TEMPLATE_KEY}:email:${appointment.id}`;
  const inserted = await db
    .insert(messageDedup)
    .values({ dedupKey })
    .onConflictDoNothing()
    .returning();

  if (inserted.length === 0) {
    return;
  }

  const timezone = settings?.timezone ?? "UTC";
  const dateFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    dateStyle: "medium",
  });
  const timeFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    timeStyle: "short",
  });

  const isVirtual = eventType?.isVirtual ?? false;
  const serviceName = eventType?.name ?? "your appointment";
  const date = dateFormatter.format(appointment.startsAt);
  const startTime = timeFormatter.format(appointment.startsAt);
  const endTime = timeFormatter.format(appointment.endsAt);
  const durationMinutes =
    eventType?.durationMinutes ??
    Math.round(
      (appointment.endsAt.getTime() - appointment.startsAt.getTime()) /
        (1000 * 60)
    );

  const subject = `Confirmed: ${serviceName} on ${date} at ${startTime}`;

  const paidLine = payment
    ? `<p>${escapeHtml(formatCurrency(payment.amountCents, payment.currency))} paid.</p>`
    : "";

  const manageLink = `<p><a href="${escapeHtml(manageHref)}">Manage your booking</a></p>`;

  const meetSection =
    isVirtual && appointment.meetLink
      ? `<p><a href="${escapeHtml(appointment.meetLink)}">Join your video call</a></p>`
      : "";

  const renderedBody = `<!DOCTYPE html>
<html lang="en">
  <body>
    <p>Hi ${escapeHtml(customer.fullName)},</p>
    <p>Your booking for ${escapeHtml(serviceName)} is confirmed.</p>
    <p>Date: ${escapeHtml(date)}</p>
    <p>Time: ${escapeHtml(startTime)} - ${escapeHtml(endTime)} (${escapeHtml(timezone)})</p>
    <p>Duration: ${durationMinutes} minutes</p>
    ${paidLine}
    ${meetSection}
    ${manageLink}
    <p>Need to change or cancel? Use the link above.</p>
  </body>
</html>`;

  const paidText = payment
    ? `${formatCurrency(payment.amountCents, payment.currency)} paid.`
    : null;
  const meetText =
    isVirtual && appointment.meetLink
      ? `Join your video call: ${appointment.meetLink}`
      : null;
  const manageText = `Manage your booking: ${manageHref}`;

  const renderedText = [
    `Hi ${customer.fullName},`,
    `Your booking for ${serviceName} is confirmed.`,
    [
      `Date: ${date}`,
      `Time: ${startTime} - ${endTime} (${timezone})`,
      `Duration: ${durationMinutes} minutes`,
    ].join("\n"),
    paidText,
    meetText,
    manageText,
    "Need to change or cancel? Use the link above.",
  ]
    .filter((line): line is string => line !== null)
    .join("\n\n");

  try {
    const emailResult = await sendEmail({
      to: customer.email,
      subject,
      html: renderedBody,
      text: renderedText,
    });

    if (!emailResult.success) {
      await logMessage({
        shopId: appointment.shopId,
        appointmentId: appointment.id,
        customerId: appointment.customerId,
        purpose: "booking_confirmation",
        channel: "email",
        recipient: customer.email,
        provider: "resend",
        status: "failed",
        templateId: null,
        templateKey: BOOKING_TEMPLATE_KEY,
        templateVersion: DEFAULT_TEMPLATE_VERSION,
        renderedBody,
        retryCount: 1,
        errorMessage: emailResult.error ?? "Email send failed",
      });
      await releaseDedupKey(dedupKey);
      return;
    }

    await logMessage({
      shopId: appointment.shopId,
      appointmentId: appointment.id,
      customerId: appointment.customerId,
      purpose: "booking_confirmation",
      channel: "email",
      recipient: customer.email,
      provider: "resend",
      status: "sent",
      templateId: null,
      templateKey: BOOKING_TEMPLATE_KEY,
      templateVersion: DEFAULT_TEMPLATE_VERSION,
      renderedBody,
      externalMessageId: emailResult.messageId ?? null,
      sentAt: new Date(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[booking-email] Exception:", error);

    await logMessage({
      shopId: appointment.shopId,
      appointmentId: appointment.id,
      customerId: appointment.customerId,
      purpose: "booking_confirmation",
      channel: "email",
      recipient: customer.email,
      provider: "resend",
      status: "failed",
      templateId: null,
      templateKey: BOOKING_TEMPLATE_KEY,
      templateVersion: DEFAULT_TEMPLATE_VERSION,
      renderedBody,
      retryCount: 1,
      errorMessage: message,
    });
    await releaseDedupKey(dedupKey);
  }
};

export type ReminderSendResult =
  | "sent"
  | "already_sent"
  | "consent_missing";

export type EmailReminderSendResult = "sent" | "already_sent";

export const sendAppointmentReminderEmail = async (params: {
  appointmentId: string;
  shopId: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  startsAt: Date;
  endsAt: Date;
  /** Kept for callers. The manage link derives from appointmentId (#164). */
  bookingUrl: string | null;
  shopName: string;
  shopTimezone: string;
  reminderInterval: string;
  isVirtual?: boolean;
  meetLink?: string | null;
}): Promise<EmailReminderSendResult> => {
  const {
    appointmentId,
    shopId,
    customerId,
    customerName,
    customerEmail,
    startsAt,
    endsAt,
    shopName,
    shopTimezone,
    reminderInterval,
    isVirtual,
    meetLink,
  } = params;

  // UC-9 BR-1 and BR-9: the manage link, built before the dedup claim.
  const manageHref = await buildManageUrl(appointmentId);

  const purpose = `appointment_reminder_${reminderInterval}` as MessagePurpose;
  const dedupKey = `${purpose}:email:${appointmentId}`;
  const sendAllowed = await shouldSendMessage(
    customerId,
    purpose,
    "email",
    dedupKey
  );

  if (!sendAllowed) {
    return "already_sent";
  }

  const appointmentDate = new Intl.DateTimeFormat("en-US", {
    timeZone: shopTimezone,
    dateStyle: "full",
  }).format(startsAt);
  const startTime = new Intl.DateTimeFormat("en-US", {
    timeZone: shopTimezone,
    timeStyle: "short",
  }).format(startsAt);
  const endTime = new Intl.DateTimeFormat("en-US", {
    timeZone: shopTimezone,
    timeStyle: "short",
  }).format(endsAt);

  let subject: string;
  let renderedBody: string;
  let renderedText: string;
  let templateId: string | null;
  let templateKey: string;
  let templateVersion: number;

  if (isVirtual) {
    subject = `Reminder: your video call tomorrow with ${shopName}`;

    const safeMeetLink = meetLink ? escapeHtml(meetLink) : "";
    const meetLinkHtml = safeMeetLink
      ? `<p><a href="${safeMeetLink}">Join call</a></p>\n<p style="font-size:12px;color:#666;">${safeMeetLink}</p>`
      : "";
    const safeBookingUrl = escapeHtml(manageHref);

    renderedBody = `<!DOCTYPE html>
<html lang="en">
  <body>
    <p>Hi ${escapeHtml(customerName)},</p>
    <p>Your video call is tomorrow. Nothing to travel to — join from wherever you are. The link below opens the call and works on phone or laptop.</p>
    <p>Date: ${escapeHtml(appointmentDate)}</p>
    <p>Time: ${escapeHtml(startTime)} - ${escapeHtml(endTime)}</p>
    <p>Where: Video call · Google Meet</p>
    ${meetLinkHtml}
    <p><a href="${safeBookingUrl}">Move or cancel this booking</a></p>
  </body>
</html>`.trim();

    renderedText = [
      `Hi ${customerName},`,
      "Your video call is tomorrow. Nothing to travel to — join from wherever you are. The link below opens the call and works on phone or laptop.",
      [
        `Date: ${appointmentDate}`,
        `Time: ${startTime} - ${endTime}`,
        "Where: Video call · Google Meet",
      ].join("\n"),
      meetLink ? `Join call: ${meetLink}` : null,
      `Move or cancel this booking: ${manageHref}`,
    ]
      .filter((line): line is string => line !== null)
      .join("\n\n");

    templateId = null;
    templateKey = REMINDER_TEMPLATE_KEY;
    templateVersion = 1;
  } else {
    const template = await getOrCreateTemplate(
      REMINDER_TEMPLATE_KEY,
      "email",
      1,
      {
        subjectTemplate: DEFAULT_EMAIL_REMINDER_SUBJECT_TEMPLATE,
        bodyTemplate: DEFAULT_EMAIL_REMINDER_BODY_TEMPLATE,
      }
    );

    const templateData = {
      customerName,
      shopName,
      appointmentDate,
      appointmentTime: `${startTime} - ${endTime}`,
      // D9: the placeholder name stays, because merchants edit this row. The
      // value is now the manage link (#164).
      bookingUrl: manageHref,
    };

    subject = renderTemplate(
      template.subjectTemplate ?? DEFAULT_EMAIL_REMINDER_SUBJECT_TEMPLATE,
      templateData,
      { missingValue: "" }
    );
    renderedBody = renderTemplate(template.bodyTemplate, templateData, {
      missingValue: "",
    });

    // Merchant-editable body, so there is no hand-written plain text to use.
    renderedText = htmlToText(renderedBody);

    templateId = template.id;
    templateKey = template.key;
    templateVersion = template.version;
  }

  const emailResult = await sendEmail({
    to: customerEmail,
    subject,
    html: renderedBody,
    text: renderedText,
  });

  if (!emailResult.success) {
    await logMessage({
      shopId,
      appointmentId,
      customerId,
      purpose,
      channel: "email",
      recipient: customerEmail,
      provider: "resend",
      status: "failed",
      templateId,
      templateKey,
      templateVersion,
      renderedBody,
      retryCount: 1,
      errorMessage: emailResult.error ?? "Email send failed",
    });
    await releaseDedupKey(dedupKey);
    throw new Error(emailResult.error ?? "Email send failed");
  }

  await logMessage({
    shopId,
    appointmentId,
    customerId,
    purpose,
    channel: "email",
    recipient: customerEmail,
    provider: "resend",
    status: "sent",
    templateId,
    templateKey,
    templateVersion,
    renderedBody,
    externalMessageId: emailResult.messageId ?? null,
    sentAt: new Date(),
  });

  return "sent";
};

export const sendAppointmentReminderSMS = async (params: {
  appointmentId: string;
  shopId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  startsAt: Date;
  /** Kept for callers. The manage link derives from appointmentId (#164). */
  bookingUrl: string | null;
  shopName: string;
  shopTimezone: string;
  reminderInterval: string;
  isVirtual?: boolean;
  meetLink?: string | null;
  serviceName?: string;
}): Promise<ReminderSendResult> => {
  const {
    appointmentId,
    shopId,
    customerId,
    customerName,
    customerPhone,
    startsAt,
    shopName,
    shopTimezone,
    reminderInterval,
    isVirtual,
    meetLink,
    serviceName,
  } = params;

  const alreadySent = await checkReminderAlreadySent(
    appointmentId,
    reminderInterval,
    "sms"
  );
  if (alreadySent) {
    return "already_sent";
  }

  const purpose = `appointment_reminder_${reminderInterval}` as MessagePurpose;

  const prefs = await db.query.customerContactPrefs.findFirst({
    where: (table, { eq }) => eq(table.customerId, customerId),
  });

  const timeFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: shopTimezone,
    dateStyle: "short",
    timeStyle: "short",
  });

  let renderedBody: string;
  let templateId: string | null;
  let templateKey: string;
  let templateVersion: number;

  if (isVirtual) {
    const manageLink = `Manage: ${await buildManageUrl(appointmentId)} `;
    const service = serviceName ?? "your appointment";

    renderedBody = meetLink
      ? renderTemplate(
          "Reminder: {{service_name}} video call tomorrow at {{time}}. Join: {{meet_link}} Reply STOP to opt out.",
          {
            service_name: service,
            time: timeFormatter.format(startsAt),
            meet_link: meetLink,
          },
          { collapseWhitespace: true, missingValue: "" }
        )
      : renderTemplate(
          "Reminder: your {{service_name}} video call is tomorrow at {{time}}. {{manage_link}}Reply STOP to opt out.",
          {
            service_name: service,
            time: timeFormatter.format(startsAt),
            manage_link: manageLink,
          },
          { collapseWhitespace: true, missingValue: "" }
        );

    templateId = null;
    templateKey = REMINDER_TEMPLATE_KEY;
    templateVersion = DEFAULT_REMINDER_TEMPLATE_VERSION;
  } else {
    const template = await ensureReminderTemplate();
    if (!template) {
      throw new Error("Failed to load or create reminder template");
    }

    renderedBody = renderTemplate(
      template.bodyTemplate,
      {
        customer_name: customerName,
        shop_name: shopName,
        time: timeFormatter.format(startsAt),
        manage_link: `Manage: ${await buildManageUrl(appointmentId)} `,
      },
      { collapseWhitespace: true, missingValue: "" }
    );

    templateId = template.id;
    templateKey = template.key;
    templateVersion = template.version;
  }

  const bodyHash = hashBody(renderedBody);

  const baseLog = {
    shopId,
    appointmentId,
    customerId,
    channel: "sms" as const,
    purpose,
    toPhone: customerPhone,
    provider: "twilio",
    bodyHash,
    templateId,
    templateKey,
    templateVersion,
    // UC-9: the sent body carries the manage link, the stored copy does not.
    renderedBody: redactManageTokens(renderedBody),
    retryCount: 0,
  };

  if (!prefs?.smsOptIn) {
    console.warn("[reminder-sms] consent_missing", {
      customerId,
      appointmentId,
      message: "Customer has not opted in to SMS. Set smsOptIn=true when creating bookings to enable SMS.",
    });

    await db.insert(messageLog).values({
      ...baseLog,
      status: "failed",
      errorCode: "consent_missing",
      errorMessage: "SMS opt-in not found",
    });
    return "consent_missing";
  }

  try {
    const { sid } = await sendTwilioSms({
      to: customerPhone,
      body: renderedBody,
    });

    await db.insert(messageLog).values({
      ...baseLog,
      status: "sent",
      providerMessageId: sid,
      sentAt: new Date(),
    });

    return "sent";
  } catch (error) {
    const errorCode =
      error && typeof error === "object" && "code" in error
        ? String((error as { code?: string | number }).code)
        : undefined;

    await db.insert(messageLog).values({
      ...baseLog,
      status: "failed",
      retryCount: 1,
      errorCode,
      errorMessage: (error as Error).message ?? "SMS send failed",
    });

    throw error;
  }
};

// ─── Sooner Alert SMS templates (pure, no DB) ─────────────────────────────

const SMS_SEGMENT_LIMIT = 160;

/**
 * Build the priority offer SMS for a matched Sooner Alert.
 * Falls back to a shorter template when the service name pushes past 160 chars.
 */
export function buildSoonerAlertOfferSms(params: {
  firstName: string;
  openingTime: string;
  openingDate: string;
  serviceName: string;
  daysBefore: number;
  originalDate: string;
  isVirtual: boolean;
}): string {
  const slotType = params.isVirtual ? "video call" : "slot";
  const full = `${params.firstName}, a ${params.openingTime} ${params.serviceName} ${slotType} just opened on ${params.openingDate} \u2014 ${params.daysBefore} days earlier than your ${params.originalDate} booking. Reply YES within 30 min to swap. Reply STOP to opt out.`;

  if (full.length <= SMS_SEGMENT_LIMIT) return full;

  // Short template: drop service name
  const short = `${params.firstName}, a ${params.openingTime} ${slotType} just opened on ${params.openingDate} \u2014 ${params.daysBefore} days earlier than your ${params.originalDate} booking. Reply YES within 30 min to swap. Reply STOP to opt out.`;
  return short;
}

/**
 * Build the confirmation SMS after a Sooner Swap is accepted.
 */
export function buildSoonerSwapConfirmationSms(params: {
  newDate: string;
  newTime: string;
  originalDate: string | null;
}): string {
  if (params.originalDate) {
    return `Swapped! You're now booked for ${params.newDate} at ${params.newTime}. Your ${params.originalDate} booking has been cancelled. Reply STOP to opt out.`;
  }
  return `Swapped! You're now booked for ${params.newDate} at ${params.newTime}. Reply STOP to opt out.`;
}
