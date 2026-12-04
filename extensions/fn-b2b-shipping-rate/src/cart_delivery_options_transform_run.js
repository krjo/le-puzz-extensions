// @ts-check

/**
 * @typedef {import("../generated/api").CartDeliveryOptionsTransformRunInput} CartDeliveryOptionsTransformRunInput
 * @typedef {import("../generated/api").CartDeliveryOptionsTransformRunResult} CartDeliveryOptionsTransformRunResult
 * @typedef {import("../generated/api").Operation} Operation
 */

/**
 * Static (non-carrier) shipping rate titles, matched case-insensitively.
 * Any rate whose title is not in this list is treated as a carrier-calculated
 * rate, since carrier rate names vary and can't be listed reliably.
 */
const REGULAR_RATE_NAMES = ["Economy", "Free Shipping"];

const REGULAR_RATE_NAME_SET = new Set(REGULAR_RATE_NAMES.map(normalize));

/**
 * @param {string | null | undefined} value
 */
function normalize(value) {
  return (value ?? "").trim().toLowerCase();
}

/**
 * @param {{ title?: string | null }} option
 */
function isCarrierRate(option) {
  return !REGULAR_RATE_NAME_SET.has(normalize(option.title));
}

/**
 * @param {string} handle
 * @returns {Operation}
 */
function hide(handle) {
  return { deliveryOptionHide: { deliveryOptionHandle: handle } };
}

/**
 * For delivery groups shipping to the US: B2B buyers only see carrier rates;
 * everyone else only sees regular rates. Groups shipping anywhere else (or
 * without an address yet) are left untouched.
 *
 * Country code "US" covers all 62 of Shopify's US zones: the 50 states, DC,
 * the territories (PR, GU, VI, AS, MP, FM, MH, PW) and Armed Forces (AA, AE,
 * AP). Shopify stores those territories as US provinces, not separate
 * countries, so no other country codes are needed.
 *
 * @param {CartDeliveryOptionsTransformRunInput} input
 * @returns {CartDeliveryOptionsTransformRunResult}
 */
export function cartDeliveryOptionsTransformRun(input) {
  const isB2BBuyer = Boolean(input.cart.buyerIdentity?.purchasingCompany);

  const shouldHide = isB2BBuyer
    ? (/** @type {{ title?: string | null }} */ option) => !isCarrierRate(option)
    : isCarrierRate;

  const operations = input.cart.deliveryGroups
    .filter((group) => group.deliveryAddress?.countryCode === "US")
    .flatMap((group) =>
      group.deliveryOptions
        .filter(shouldHide)
        .map((option) => hide(option.handle))
    );

  return { operations };
};
