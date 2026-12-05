/**
 * The one support inbox (#175). The contact page, the processing page and the
 * legal pages' `{{support_email}}` and `{{support_reply_time}}` tokens all read
 * these, so the address and the promise cannot drift apart.
 */
export const SUPPORT_EMAIL = "support@showup.dev";
export const SUPPORT_REPLY_TIME = "within two working days";
