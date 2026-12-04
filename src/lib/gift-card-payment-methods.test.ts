import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { giftCardPaymentMethods } from "./gift-card-payment-methods";

const expect = (actual: string[]) => ({
  toEqual: (expected: string[]) => assert.deepEqual(actual, expected),
});

describe("gift card payment options", () => {
  test("enabled Clearpay is passed to Stripe alongside card", () => {
    expect(giftCardPaymentMethods(10000, { payment_klarna_enabled: false, payment_clearpay_enabled: true }))
      .toEqual(["card", "afterpay_clearpay"]);
  });
  test("both enabled options are retained", () => {
    expect(giftCardPaymentMethods(10000, { payment_klarna_enabled: true, payment_clearpay_enabled: true }))
      .toEqual(["card", "klarna", "afterpay_clearpay"]);
  });
  test("disabled clinic options are not added", () => {
    expect(giftCardPaymentMethods(10000, { payment_klarna_enabled: false, payment_clearpay_enabled: false }))
      .toEqual(["card"]);
  });
  test("existing supported amount boundaries are inclusive", () => {
    const settings = { payment_klarna_enabled: true, payment_clearpay_enabled: true };
    expect(giftCardPaymentMethods(100, settings)).toEqual(["card", "klarna", "afterpay_clearpay"]);
    expect(giftCardPaymentMethods(100000, settings)).toEqual(["card", "klarna", "afterpay_clearpay"]);
    expect(giftCardPaymentMethods(99, settings)).toEqual(["card"]);
    expect(giftCardPaymentMethods(100001, settings)).toEqual(["card"]);
  });
});