import { createHmac, timingSafeEqual } from "node:crypto";

import { SITE_URL } from "@/lib/siteConfig";
import {
  AISSEE_EXAM_LABEL,
  FREE_PAPER_1,
  SAINIK_PACK_PRICE,
  SAINIK_PACK_PRODUCT_ID,
  SAINIK_PAGE_PATH,
  daysUntilAissee,
  sainikShareMessage,
} from "@/lib/marketing/sainikCampaign";

const GRAPH_API_VERSION = process.env.WHATSAPP_API_VERSION || "v20.0";

/**
 * True only when Meta signed this webhook call with the app secret
 * (X-Hub-Signature-256). Auto-replies run only on signed calls, so nobody
 * can make the site send WhatsApp messages by posting a fake payload.
 */
export function isSignedByMeta(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !signatureHeader?.startsWith("sha256=")) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(rawBody, "utf8").digest("hex"), "utf8");
  const given = Buffer.from(signatureHeader.slice("sha256=".length), "utf8");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Auto-replies can be switched off without a deploy: set WHATSAPP_SAINIK_AUTOREPLY=off. */
export function sainikAutoReplyEnabled(): boolean {
  return process.env.WHATSAPP_SAINIK_AUTOREPLY !== "off";
}

/**
 * The three messages sent back: the free Paper 1 PDF, one text with the next
 * steps and a request to share, then the share message on its own so the
 * parent can forward it as is.
 */
export function buildSainikReplies(toDigits: string, cls: "6" | "9") {
  const paperUrl = `${SITE_URL}${cls === "9" ? FREE_PAPER_1.class9 : FREE_PAPER_1.class6}`;
  const pageUrl = `${SITE_URL}${SAINIK_PAGE_PATH}?utm_source=whatsapp&utm_medium=autoreply`;
  const packUrl = `${SITE_URL}/buy/${SAINIK_PACK_PRODUCT_ID}`;
  const days = daysUntilAissee();

  const document = {
    messaging_product: "whatsapp",
    to: toDigits,
    type: "document",
    document: {
      link: paperUrl,
      filename: `Sainik School Class ${cls} Free Mock Paper 1.pdf`,
      caption: `Sainik School (AISSEE 2027) Class ${cls}: free full mock Paper 1 with answer key.`,
    },
  };

  const nextStep =
    cls === "6"
      ? `पेपर 1 के बाद: पेपर 2 से 5, सिर्फ़ ₹${SAINIK_PACK_PRICE}\n${packUrl}`
      : `कक्षा 9 की बुकलेट और मुफ़्त ऑनलाइन मॉक:\n${pageUrl}`;

  const text = {
    messaging_product: "whatsapp",
    to: toDigits,
    type: "text",
    text: {
      preview_url: true,
      body: [
        `🎯 लक्ष्य: सैनिक स्कूल परीक्षा (AISSEE) ${AISSEE_EXAM_LABEL}${days > 0 ? `, सिर्फ़ ${days} दिन बाकी` : ""}।`,
        "समय कम है, इसलिए VedicMindAI और Vedic Neev आपके लिए लाए हैं:",
        "",
        `पेपर 1 ऊपर है। आज 2 बजे बैठकर पूरा पेपर ${cls === "9" ? 180 : 150} मिनट में करें, फिर उत्तर कुंजी से जाँचें।`,
        "",
        nextStep,
        "",
        `आख़िरी महीने की 7 ज़रूरी बातें और पूरा प्लान: ${pageUrl}`,
        "",
        "🙏 क्या आप और सैनिक स्कूल अभिभावकों को जानते हैं? अगला संदेश अपने WhatsApp ग्रुप या स्टेटस पर फ़ॉरवर्ड करें, ताकि उनके बच्चे भी पेपर 1 कर सकें।",
        "Know other Sainik parents? Please forward the next message to your WhatsApp groups or status.",
      ].join("\n"),
    },
  };

  const share = {
    messaging_product: "whatsapp",
    to: toDigits,
    type: "text",
    text: { preview_url: true, body: sainikShareMessage(SITE_URL) },
  };

  return [document, text, share];
}

/** Sends a free-form message. Allowed without a template because the parent wrote first (Meta's 24-hour window). */
export async function sendWhatsAppMessage(payload: object): Promise<{ success: boolean; error?: string }> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!accessToken || !phoneNumberId) return { success: false, error: "WhatsApp keys not configured." };

  try {
    const response = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      return { success: false, error: data?.error?.message ?? `WhatsApp API error ${response.status}.` };
    }
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to send." };
  }
}
